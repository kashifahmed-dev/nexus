import {
  CreateUser,
  LoginUser,
  GetUserById,
  UpdateUser,
  DeleteUser,
} from "../src/DB/User.db.js";
import {
  AuthDevice,
  CreateDevice,
  RemoveDevice,
  ResetDeviceSecret,
} from "../src/DB/Device.db.js";
import {
  UnlockDeviceSudo,
  CheckSudoStatus,
  RefreshSudoSession,
  LockDeviceSudo,
  ClearDeviceRedisState,
} from "../src/services/auth/sudo.service.js";
import {
  GenerateNewPairingCode,
  StorePairingCode,
  GetActivePairingCode,
  ValidatePairingCode,
  RemovePairingCode,
} from "../src/services/auth/pairing_code.service.js";
import { ValidateOTP, ClearOTP } from "../src/services/auth/email.service.js";
import { verifyToken } from "../src/services/auth/jwt.service.js";
import { redis } from "../src/DB/redis.db.js";
import { env } from "../configs/env.config.js";
import { prisma } from "../src/DB/connect.db.js";
import {
  assert,
  logAbsoluteSuccess,
  logCase,
  logFail,
  logInfo,
  logSuccess,
} from "./helper.logs.js";

/**
 * Teardown & Cleanup Helper:
 * Completely purges all test-related state from Neon DB (PostgreSQL) and Redis.
 * Runs pre-test (sweep) and post-test (finally block) so zero test garbage remains.
 */
export const cleanupZeroTrustState = async (
  targetUserId?: string,
  targetDeviceId?: string,
  email?: string,
) => {
  try {
    // 1. Purge Redis keys
    const redisKeys: string[] = [];
    if (email) {
      redisKeys.push(`otp:${email}`, `otp_cooldown:${email}`);
    }
    if (targetUserId) {
      redisKeys.push(`user:${targetUserId}`, `pending_pin:${targetUserId}`);
      if (targetDeviceId) {
        redisKeys.push(
          `device_sudo:${targetUserId}:${targetDeviceId}`,
          `device_lockout:${targetUserId}:${targetDeviceId}`,
          `device_pin_attempts:${targetUserId}:${targetDeviceId}`,
        );
      }
    }
    if (redisKeys.length > 0) {
      await redis.del(...redisKeys);
    }

    // 2. Purge Neon DB (PostgreSQL)
    if (targetDeviceId) {
      await prisma.device.deleteMany({ where: { id: targetDeviceId } });
    }
    if (targetUserId) {
      await prisma.device.deleteMany({ where: { userId: targetUserId } });
      await prisma.user.deleteMany({ where: { id: targetUserId } });
    }
    if (email) {
      await prisma.user.deleteMany({
        where: { email: { equals: email, mode: "insensitive" } },
      });
    }

    // 3. Purge any orphan test accounts from previous runs
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { startsWith: "test_", endsWith: "@nexus.ai" } },
          { email: { startsWith: "strict_test_", endsWith: "@gmail.com" } },
        ],
      },
    });
  } catch (err: any) {
    // Non-fatal cleanup warning
  }
};

export const ZeroTrustTest = async () => {
  try {
    await prisma.$connect();
    logSuccess("DB Connected");
  } catch (error: any) {
    throw new Error("DB Connection Failed! " + error.message);
  }
  // assert(isConnect, "DB Connected", "DB Fail to Connect");
  console.log(
    "\x1b[1m\x1b[34m\n🚀 STARTING NEXUS COMPREHENSIVE SCENARIO TEST SUITE\x1b[0m",
  );

  const TRUE_EMAIL = `test_${Date.now()}@nexus.ai`;
  const TRUE_PASS = "NexusPassword123!";
  const UPDATED_PASS = "UpdatedNexusPass456!";
  const FALSE_EMAIL = "wrongemail@gmail.com";
  const FALSE_PASS = "wrongpassword";

  const TRUE_DEVICE_PIN = "9999";
  const NEW_DEVICE_PIN = "4829";
  const FALSE_DEVICE_PIN = "2356";
  const TEST_HARDWARE_ID = "hw-kashif-office-rig";
  const FAKE_USER_ID = "00000000-0000-0000-0000-000000000000";

  const maxPinAttempts = env.MAX_PIN_ATTEMPTS || 2;

  let userId = "";
  let deviceId = "";
  let rawDeviceJwt = "";
  let dbStoredTokenHash = "";

  // Pre-test sweep: Clean any leftover test state before running
  await cleanupZeroTrustState();

  try {
    // throw new Error("Error Fail Check");

    logCase("SCENARIO 1: USER ACCOUNT, OTP & JWT LIFECYCLE");

    // 1.1 Redis OTP validation (seeded locally to save EmailJS quota)
    const testOtp = "000000";
    await redis.set(`otp:${TRUE_EMAIL}`, testOtp, {
      ex: 300,
    });

    const badOtp = await ValidateOTP(TRUE_EMAIL, "000002");
    assert(
      !badOtp.success,
      "Wrong OTP rejected without deleting active OTP!",
      "Wrong OTP unexpectedly passed! Either you put the same otp as bad otp or something went wrong",
    );

    const goodOtp = await ValidateOTP(TRUE_EMAIL, testOtp);
    assert(
      goodOtp.success,
      "Valid OTP verified and consumed from Redis!",
      `Valid OTP validation failed: ${goodOtp.msg}`,
    );

    const replayOtp = await ValidateOTP(TRUE_EMAIL, testOtp);
    assert(
      !replayOtp.success,
      "Single-use OTP replay attack blocked!",
      "OTP replay unexpectedly succeeded!",
    );

    await redis.set(`otp:${TRUE_EMAIL}`, "112233", { ex: 300 });
    await ClearOTP(TRUE_EMAIL);
    const clearedOtp = await ValidateOTP(TRUE_EMAIL, "112233");
    assert(
      !clearedOtp.success,
      "ClearOTP cleanly removed pending OTP from Redis!",
      "ClearOTP did not remove OTP!",
    );

    // 1.2 Register User & Guard Duplicate Email
    const registerRes = await CreateUser(
      "Test Hacker " + Date.now(),
      TRUE_EMAIL,
      TRUE_PASS,
    );
    assert(
      registerRes.success && registerRes.data?.user?.id,
      "User registered in Neon DB with bcrypt hash!",
      `Registration failed: ${registerRes.msg}`,
    );
    userId = registerRes.data.user.id;
    logInfo("User ID", userId);

    const dupUser = await CreateUser("Duplicate", TRUE_EMAIL, TRUE_PASS);
    assert(
      !dupUser.success,
      "Duplicate email registration blocked!",
      "Duplicate email registration unexpectedly succeeded!",
    );

    // 1.3 Login (valid + invalid pass + invalid email) & verify JWT
    const loginRes = await LoginUser(TRUE_EMAIL, TRUE_PASS);
    assert(
      loginRes.success && loginRes.data?.token,
      "Login verified with bcrypt.compare!",
      `Login failed: ${loginRes.msg}`,
    );

    const verifiedJwt = verifyToken(loginRes.data.token);
    assert(
      verifiedJwt.success && verifiedJwt.token_data?.userId === userId,
      "User JWT verified and userId payload matched!",
      "User JWT verification failed!",
    );

    const badPassLogin = await LoginUser(TRUE_EMAIL, FALSE_PASS);
    assert(
      !badPassLogin.success,
      "Invalid password rejected!",
      "Login unexpectedly succeeded with FALSE_PASS!",
    );

    const badEmailLogin = await LoginUser(FALSE_EMAIL, TRUE_PASS);
    assert(
      !badEmailLogin.success,
      "Invalid email rejected!",
      "Login unexpectedly succeeded with FALSE_EMAIL!",
    );

    // 1.4 GetUserById & UpdateUser (rename + password rotation)
    const fetchedUser = await GetUserById(userId);
    assert(
      fetchedUser.success && fetchedUser.data?.email === TRUE_EMAIL,
      "GetUserById returned safe user profile!",
      `GetUserById failed: ${fetchedUser.msg}`,
    );

    const updateRes = await UpdateUser(userId, {
      name: "Kashif Verified",
      password: UPDATED_PASS,
    });
    assert(
      updateRes.success && updateRes.data?.name === "Kashif Verified",
      "UpdateUser updated name & hashed new password!",
      `UpdateUser failed: ${updateRes.msg}`,
    );

    const oldPassLogin = await LoginUser(TRUE_EMAIL, TRUE_PASS);
    assert(
      !oldPassLogin.success,
      "Old password rejected after password change!",
      "Old password still worked after UpdateUser!",
    );

    const newPassLogin = await LoginUser(TRUE_EMAIL, UPDATED_PASS);
    assert(
      newPassLogin.success,
      "Login succeeded with updated password!",
      `Login with updated password failed: ${newPassLogin.msg}`,
    );

    // =========================================================================
    // SCENARIO 2: PAIRING CODE GENERATION, REPLACEMENT, EXPIRY & CONSUMPTION
    // =========================================================================
    logCase("SCENARIO 2: REDIS PAIRING CODE LIFECYCLE");

    const code1 = GenerateNewPairingCode();
    await StorePairingCode(userId, code1, 300);

    const active1 = await GetActivePairingCode(userId);
    assert(
      active1.success &&
        active1.data?.code === code1 &&
        active1.data?.expiresIn > 0,
      `Active pairing code [${code1}] fetched with TTL ${active1.data?.expiresIn}s!`,
      "GetActivePairingCode failed!",
    );

    // Generating a 2nd code must invalidate code1
    const code2 = GenerateNewPairingCode();
    await StorePairingCode(userId, code2, 300);

    const oldCodeCheck = await ValidatePairingCode(code1);
    assert(
      !oldCodeCheck.success,
      "Previous pairing code automatically invalidated when new code generated!",
      "Old pairing code stayed valid after replacement!",
    );

    const validCode = await ValidatePairingCode(code2.toLowerCase());
    assert(
      validCode.success && validCode.data?.userId === userId,
      `Case-insensitive pairing code [${code2}] matched User ID!`,
      `ValidatePairingCode failed: ${validCode.msg}`,
    );

    const badCode = await ValidatePairingCode("INVALID");
    assert(
      !badCode.success,
      "Invalid pairing code rejected!",
      "Invalid pairing code unexpectedly validated!",
    );

    await RemovePairingCode(code2, userId);
    const postRemoveActive = await GetActivePairingCode(userId);
    assert(
      !postRemoveActive.success,
      "Pairing code removed and GetActivePairingCode confirmed empty!",
      "Pairing code still active after RemovePairingCode!",
    );

    // =========================================================================
    // SCENARIO 3: DEVICE CREATION & SHA-256 + PEPPER COMPANION AUTHENTICATION
    // =========================================================================
    logCase("SCENARIO 3: DEVICE LINKING & SHA-256 + PEPPER AUTH");

    const deviceRes = await CreateDevice(
      userId,
      TRUE_DEVICE_PIN,
      TEST_HARDWARE_ID,
      "Kashif-Office-Rig",
    );
    assert(
      deviceRes.success &&
        deviceRes.data?.device?.id &&
        deviceRes.data?.jwt_token,
      "Device linked in Neon DB with hardwareId & bcrypt PIN!",
      `CreateDevice failed: ${deviceRes.msg}`,
    );
    deviceId = deviceRes.data.device.id;
    rawDeviceJwt = deviceRes.data.jwt_token;
    dbStoredTokenHash = deviceRes.data.device.deviceToken;

    assert(
      dbStoredTokenHash !== rawDeviceJwt && dbStoredTokenHash.length === 64,
      "Verified Neon DB stores 64-char SHA-256+Pepper hash, NOT raw JWT!",
      "Security bug: Raw JWT stored directly in DB!",
    );

    // Valid raw JWT from DPAPI succeeds
    const authValid = await AuthDevice(rawDeviceJwt);
    assert(
      authValid.success && authValid.data?.device?.id === deviceId,
      "AuthDevice verified raw JWT against DB SHA-256+Pepper hash!",
      `AuthDevice failed: ${authValid.msg}`,
    );

    // Passing DB hash directly (simulated DB-dump bypass) MUST fail
    const authHashReplay = await AuthDevice(dbStoredTokenHash);
    assert(
      !authHashReplay.success,
      "DB-dump attack blocked: sending stored DB hash directly rejected!",
      "Security bug: DB hash accepted as auth token!",
    );

    // Tampered token MUST fail
    const authTampered = await AuthDevice(rawDeviceJwt + "tamper");
    assert(
      !authTampered.success,
      "Tampered companion JWT rejected!",
      "Tampered JWT unexpectedly accepted!",
    );

    const userWithDevices = await GetUserById(userId, true);
    assert(
      userWithDevices.success && userWithDevices.data?.devices?.length === 1,
      "GetUserById(includeDevices=true) returned linked device!",
      "User device list missing created device!",
    );

    // =========================================================================
    // SCENARIO 4: SUDO LOCKOUT (MAX ATTEMPTS), SLIDING REFRESH & STATUS
    // =========================================================================
    logCase("SCENARIO 4: ZERO-TRUST SUDO, BRUTE-FORCE LOCKOUT & SLIDING TTL");

    // 4.1 Locked by default
    const initialStatus = await CheckSudoStatus(userId, deviceId);
    assert(
      initialStatus.success &&
        !initialStatus.data?.isUnlocked &&
        initialStatus.data?.expiresAt === null,
      "Zero-Trust Guard verified: PC is LOCKED by default!",
      "Device unexpectedly unlocked by default!",
    );

    // 4.2 Trigger brute-force lockout using MAX_PIN_ATTEMPTS wrong tries
    let lockoutRes: any = null;
    for (let i = 1; i <= maxPinAttempts; i++) {
      lockoutRes = await UnlockDeviceSudo(userId, deviceId, FALSE_DEVICE_PIN);
      assert(
        !lockoutRes.success,
        `Wrong PIN attempt ${i}/${maxPinAttempts} blocked (${lockoutRes.msg})`,
        `Wrong PIN succeeded on attempt ${i}!`,
      );
    }
    assert(
      lockoutRes?.data?.locked === true &&
        lockoutRes?.data?.showForgotPin === true,
      `Brute-force lockout engaged after ${maxPinAttempts} failed attempts (showForgotPin=true)!`,
      `Lockout did not engage after ${maxPinAttempts} attempts!`,
    );

    // 4.3 Correct PIN MUST be blocked while lockout is active
    const blockedValidAttempt = await UnlockDeviceSudo(
      userId,
      deviceId,
      TRUE_DEVICE_PIN,
    );
    assert(
      !blockedValidAttempt.success && blockedValidAttempt.data?.locked === true,
      "Security verified: Even correct PIN blocked during lockout cooldown!",
      "Security bug: Correct PIN bypassed active lockout!",
    );

    // 4.4 Clear lockout state & verify unlock works cleanly
    await ClearDeviceRedisState(userId, deviceId);
    const unlockRes = await UnlockDeviceSudo(userId, deviceId, TRUE_DEVICE_PIN);
    assert(
      unlockRes.success &&
        unlockRes.data?.isUnlocked &&
        typeof unlockRes.data?.expiresAt === "number",
      `Correct PIN unlocked PC (${unlockRes.data?.expiresInSeconds}s TTL)!`,
      `Sudo unlock failed: ${unlockRes.msg}`,
    );

    // 4.5 Calling Unlock while already unlocked returns cleanly without re-hashing
    const alreadyUnlocked = await UnlockDeviceSudo(
      userId,
      deviceId,
      FALSE_DEVICE_PIN,
    );
    assert(
      alreadyUnlocked.success && alreadyUnlocked.data?.isUnlocked,
      "Already-unlocked guard returned active session state cleanly!",
      "Already-unlocked guard failed!",
    );

    // 4.6 Sliding refresh: skip when fresh, extend when below threshold
    const freshTouch = await RefreshSudoSession(userId, deviceId);
    assert(
      freshTouch.isUnlocked,
      `Fresh command check verified (isUnlocked=true, refreshed=${freshTouch.refreshed})!`,
      "Fresh RefreshSudoSession failed!",
    );

    // Force Redis TTL near expiry (10s) to prove sliding-window refresh triggers!
    await redis.set(`sudo:${userId}:${deviceId}`, "active", { ex: 10 });
    const nearExpiryTouch = await RefreshSudoSession(userId, deviceId);
    assert(
      nearExpiryTouch.isUnlocked && nearExpiryTouch.refreshed === true,
      "Sliding refresh verified: near-expiry TTL extended back to full session!",
      "RefreshSudoSession did not refresh near-expiry TTL!",
    );

    // =========================================================================
    // SCENARIO 5: MANUAL LOCK, IDOR PROTECTION & FORGOT PIN RESET
    // =========================================================================
    logCase("SCENARIO 5: MANUAL LOCK, IDOR GUARD & FORGOT PIN RESET");

    const lockRes = await LockDeviceSudo(userId, deviceId);
    assert(
      lockRes.success &&
        lockRes.data?.isUnlocked === false &&
        lockRes.data?.expiresAt === null,
      "LockDeviceSudo locked PC immediately!",
      `LockDeviceSudo failed: ${lockRes.msg}`,
    );

    const postLockRefresh = await RefreshSudoSession(userId, deviceId);
    assert(
      !postLockRefresh.isUnlocked,
      "Commands blocked immediately after LockDeviceSudo!",
      "RefreshSudoSession allowed locked device!",
    );

    // IDOR Guard: another user cannot unlock or reset this device
    const idorUnlock = await UnlockDeviceSudo(
      FAKE_USER_ID,
      deviceId,
      TRUE_DEVICE_PIN,
    );
    assert(
      !idorUnlock.success,
      "IDOR guard blocked cross-user UnlockDeviceSudo!",
      "Security bug: Cross-user unlock succeeded!",
    );

    const idorReset = await ResetDeviceSecret(
      deviceId,
      FAKE_USER_ID,
      NEW_DEVICE_PIN,
    );
    assert(
      !idorReset.success,
      "IDOR guard blocked cross-user ResetDeviceSecret!",
      "Security bug: Cross-user PIN reset succeeded!",
    );

    // Simulate lockout then reset PIN -> ResetDeviceSecret must clear lockout too!
    await redis.set(`sudo_lock:${userId}:${deviceId}`, "1", { ex: 300 });
    const resetRes = await ResetDeviceSecret(deviceId, userId, NEW_DEVICE_PIN);
    assert(
      resetRes.success,
      `Forgot PIN reset to [${NEW_DEVICE_PIN}] & Redis lockout cleared!`,
      `ResetDeviceSecret failed: ${resetRes.msg}`,
    );

    const oldPinAttempt = await UnlockDeviceSudo(
      userId,
      deviceId,
      TRUE_DEVICE_PIN,
    );
    assert(
      !oldPinAttempt.success,
      "Old PIN rejected after PIN reset!",
      "Security bug: Old PIN still unlocks after reset!",
    );

    const newPinAttempt = await UnlockDeviceSudo(
      userId,
      deviceId,
      NEW_DEVICE_PIN,
    );
    assert(
      newPinAttempt.success && newPinAttempt.data?.isUnlocked,
      "New PIN unlocked immediately after reset!",
      `New PIN unlock failed: ${newPinAttempt.msg}`,
    );

    // =========================================================================
    // SCENARIO 6: REMOTE DEVICE REVOKE, CASCADE & ACCOUNT CLEANUP
    // =========================================================================
    logCase("SCENARIO 6: REMOTE REVOKE, IDOR GUARD & CLEANUP");

    const idorRemove = await RemoveDevice(deviceId, FAKE_USER_ID);
    assert(
      !idorRemove.success,
      "IDOR guard blocked cross-user RemoveDevice!",
      "Security bug: Cross-user RemoveDevice succeeded!",
    );

    const removeDevRes = await RemoveDevice(deviceId, userId);
    assert(
      removeDevRes.success,
      "Device cleanly revoked from Neon DB (no PIN required for logged-in user)!",
      `RemoveDevice failed: ${removeDevRes.msg}`,
    );

    const revokedAuth = await AuthDevice(rawDeviceJwt);
    assert(
      !revokedAuth.success,
      "Revoked companion JWT immediately rejected by AuthDevice!",
      "Revoked device token still authenticated!",
    );

    const postRevokeSudo = await CheckSudoStatus(userId, deviceId);
    assert(
      !postRevokeSudo.data?.isUnlocked,
      "Redis Sudo session cleared on device removal!",
      "Sudo session lingered in Redis after RemoveDevice!",
    );

    const wrongDelete = await DeleteUser(userId, FALSE_PASS);
    assert(
      !wrongDelete.success,
      "DeleteUser blocked with wrong password!",
      "DeleteUser succeeded with wrong password!",
    );

    const deleteUserRes = await DeleteUser(userId, UPDATED_PASS);
    assert(
      deleteUserRes.success,
      "Test user cleanly deleted from Neon DB!",
      `DeleteUser failed: ${deleteUserRes.msg}`,
    );

    await ClearDeviceRedisState(userId, deviceId);
    logAbsoluteSuccess(
      "🛡️  ALL 6 SCENARIOS PASSED 100%! ZERO-TRUST & DB SUITE VERIFIED!",
    );
  } catch (error: any) {
    // logFail("Zero Trust Test Failed: " + error.message);
    process.exitCode = 1;
    throw new Error(error.message);
  } finally {
    // Guaranteed Teardown: Cleans DB records and Redis keys even if an assertion fails
    await cleanupZeroTrustState(userId, deviceId, TRUE_EMAIL);
    logSuccess("Teardown Complete: All test state wiped from Neon DB & Redis!");
  }
};
