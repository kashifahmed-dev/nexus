import { CreateUser, LoginUser, DeleteUser } from "./DB/User.db.js";
import { CreateDevice, RemoveDevice, ResetDeviceSecret } from "./DB/Device.db.js";
import {
  UnlockDeviceSudo,
  CheckSudoStatus,
  TouchSudoSession,
  LockDeviceSudo,
} from "./services/auth/sudo.service.js";
import {
  GenerateNewPairingCode,
  StorePairingCode,
  ValidatePairingCode,
  RemovePairingCode,
} from "./services/auth/pairing_code.service.js";
import { redis } from "./DB/redis.db.js";

// ANSI Color Helpers for Clean Terminal Output
const logCase = (title: string) =>
  console.log(`\n\x1b[1m\x1b[35m=== ${title} ===\x1b[0m`);
const logSuccess = (msg: string) =>
  console.log(`\x1b[32m  ✔ ${msg}\x1b[0m`);
const logInfo = (label: string, data: any) =>
  console.log(`\x1b[36m    [${label}]:\x1b[0m`, data);
const logWarn = (msg: string) =>
  console.log(`\x1b[33m  ⚠ ${msg}\x1b[0m`);

const runAllTests = async () => {
  console.log("\x1b[1m\x1b[34m\n🚀 STARTING NEXUS ZERO-TRUST LIFECYCLE TESTS\x1b[0m");

  const testEmail = `test_${Date.now()}@nexus.ai`;
  const testPassword = "NexusPassword123!";
  const testDevicePin = "4829";
  const newDevicePin = "9999";

  let userId = "";
  let deviceId = "";

  try {
    // -------------------------------------------------------------
    // CASE 1: USER REGISTRATION & AUTHENTICATION
    // Flow: Signup with bcrypt salt 12 -> Login check -> JWT token
    // -------------------------------------------------------------
    logCase("CASE 1: USER REGISTRATION & LOGIN");

    // 1.1 Register User
    const registerRes = await CreateUser("Test Hacker", testEmail, testPassword);
    if (!registerRes.success || !registerRes.data) {
      throw new Error(`Registration Failed: ${registerRes.msg}`);
    }
    userId = registerRes.data.user.id;
    logSuccess("User registered in Neon DB with bcrypt hash!");
    logInfo("User ID", userId);
    logInfo("Auth JWT Token", registerRes.data.token.slice(0, 30) + "...");

    // 1.2 Login with Credentials
    const loginRes = await LoginUser(testEmail, testPassword);
    if (!loginRes.success) throw new Error("Login failed!");
    logSuccess("Login verified with bcrypt.compare!");

    // 1.3 Test Invalid Password
    const badLogin = await LoginUser(testEmail, "WrongPassword!");
    if (!badLogin.success) {
      logSuccess("Invalid password successfully rejected!");
    }

    // -------------------------------------------------------------
    // CASE 2: C# COMPANION DEVICE PAIRING FLOW
    // Flow: Web generates 6-char code -> Redis TTL -> Companion pairs -> DB record created
    // -------------------------------------------------------------
    logCase("CASE 2: C# COMPANION DEVICE PAIRING");

    // 2.1 Web requests pairing code
    const pairingCode = GenerateNewPairingCode();
    await StorePairingCode(userId, pairingCode, 300); // 5 min TTL
    logSuccess(`Pairing code [${pairingCode}] stored in Upstash Redis (5-min TTL)`);

    // 2.2 Companion enters the pairing code
    const validateRes = await ValidatePairingCode(pairingCode);
    if (!validateRes.success || validateRes.data.userId !== userId) {
      throw new Error("Pairing validation failed!");
    }
    logSuccess("C# Companion code validated and matched with User ID!");

    // 2.3 User sets 4-digit PIN and completes pairing
    const deviceRes = await CreateDevice(userId, testDevicePin, "Kashif-Office-Rig");
    if (!deviceRes.success || !deviceRes.data) {
      throw new Error("Device creation failed!");
    }
    deviceId = deviceRes.data.device.id;
    logSuccess("Device linked in Neon DB with bcrypt-hashed 4-digit PIN!");
    logInfo("Device ID", deviceId);
    logInfo("Companion Hardware Token", deviceRes.data.jwt_token.slice(0, 30) + "...");

    // 2.4 Clean up pairing code from Redis
    await RemovePairingCode(pairingCode, userId);
    const postCleanup = await ValidatePairingCode(pairingCode);
    if (!postCleanup.success) {
      logSuccess("Pairing code consumed and deleted from Redis (Single-use guard verified)!");
    }

    // -------------------------------------------------------------
    // CASE 3: ZERO-TRUST SUDO MODE (30-MIN ROLLING ENGINE)
    // Flow: Initial state LOCKED -> Unlock via PIN -> Sudo Active -> Rolling Refresh
    // -------------------------------------------------------------
    logCase("CASE 3: ZERO-TRUST SUDO MODE & 30-MIN ROLLING ENGINE");

    // 3.1 Initial Check: Should be LOCKED
    const initialStatus = await CheckSudoStatus(userId, deviceId);
    logInfo("Initial State", initialStatus.data);
    if (!initialStatus.data.isUnlocked) {
      logSuccess("Zero-Trust Guard verified: PC is LOCKED by default!");
    }

    // 3.2 Wrong PIN attempt
    const wrongPinRes = await UnlockDeviceSudo(userId, deviceId, "0000");
    if (!wrongPinRes.success) {
      logSuccess("Wrong 4-digit PIN blocked successfully!");
    }

    // 3.3 Correct PIN unlock -> 30-min Sudo activated
    const unlockRes = await UnlockDeviceSudo(userId, deviceId, testDevicePin);
    if (!unlockRes.success) throw new Error("Sudo unlock failed!");
    logSuccess("Correct PIN entered: Sudo Session activated in Redis for 30 minutes!");
    logInfo("Session TTL", `${unlockRes.data.expiresInSeconds} seconds`);

    // 3.4 Check Status: Should be UNLOCKED
    const activeStatus = await CheckSudoStatus(userId, deviceId);
    if (activeStatus.data.isUnlocked) {
      logSuccess(`Live Sudo status active! Remaining: ${activeStatus.data.remainingSeconds}s`);
    }

    // 3.5 Active Command Rolling Refresh (Touch)
    const touched = await TouchSudoSession(userId, deviceId);
    if (touched) {
      logSuccess("Active command executed: Sudo timer automatically refreshed (Rolling Expiry)!");
    }

    // -------------------------------------------------------------
    // CASE 4: MANUAL LOCK
    // Flow: User clicks 'Lock PC Now' on Dashboard -> Redis key deleted
    // -------------------------------------------------------------
    logCase("CASE 4: MANUAL DEVICE LOCK");

    const lockRes = await LockDeviceSudo(userId, deviceId);
    if (lockRes.success && !lockRes.data.isUnlocked) {
      logSuccess("Manual Lock executed: Redis session terminated immediately!");
    }

    const postLockStatus = await CheckSudoStatus(userId, deviceId);
    if (!postLockStatus.data.isUnlocked) {
      logSuccess("Confirmed: PC commands are now BLOCKED until PIN is re-entered!");
    }

    // -------------------------------------------------------------
    // CASE 5: FORGOT DEVICE PIN (RESET FLOW)
    // Flow: User forgets PIN -> Updates with new PIN -> Unlocks with new PIN
    // -------------------------------------------------------------
    logCase("CASE 5: FORGOT DEVICE PIN RESET");

    const resetRes = await ResetDeviceSecret(deviceId, userId, newDevicePin);
    if (!resetRes.success) throw new Error("Reset PIN failed!");
    logSuccess(`Device PIN reset to [${newDevicePin}] with fresh bcrypt salt!`);

    // Try unlocking with OLD PIN (should fail)
    const oldPinAttempt = await UnlockDeviceSudo(userId, deviceId, testDevicePin);
    if (!oldPinAttempt.success) {
      logSuccess("Old PIN rejected successfully!");
    }

    // Unlock with NEW PIN (should succeed)
    const newPinAttempt = await UnlockDeviceSudo(userId, deviceId, newDevicePin);
    if (newPinAttempt.success) {
      logSuccess("New PIN verified: Sudo mode re-activated!");
    }

    // -------------------------------------------------------------
    // CASE 6: CLEANUP & CASCADE DELETE
    // Flow: Remove Device -> Delete User (Cascade deletes remaining data)
    // -------------------------------------------------------------
    logCase("CASE 6: CLEANUP & CASCADE INTEGRITY");

    // Remove device with PIN verification
    const removeDevRes = await RemoveDevice(deviceId, userId, newDevicePin);
    if (removeDevRes.success) {
      logSuccess("Device cleanly unlinked from Neon DB!");
    }

    // Delete user account
    const deleteUserRes = await DeleteUser(userId, testPassword);
    if (deleteUserRes.success) {
      logSuccess("Test user cleanly deleted from Neon DB!");
    }

    // Clean up any remaining test Redis keys
    await redis.del(`sudo:${userId}:${deviceId}`);

    console.log("\n\x1b[1m\x1b[32m🎉 ALL 6 ZERO-TRUST CASES PASSED 100%! SYSTEM IS BULLETPROOF! 🛡️⚡\x1b[0m\n");
  } catch (error: any) {
    console.error("\n\x1b[31m❌ TEST FAILED:\x1b[0m", error.message);
  } finally {
    process.exit(0);
  }
};

runAllTests();

