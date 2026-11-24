import { isValidGmail } from "../src/server/helpers/email.helper.js";
import {
  CreateUser,
  LoginUser,
  GetUserById,
  DeleteUser,
} from "../src/DB/User.db.js";
import { ValidateOTP } from "../src/services/auth/email.service.js";
import { redis } from "../src/DB/redis.db.js";
import { prisma } from "../src/DB/connect.db.js";
import bcrypt from "bcrypt";
import {
  assert,
  logAbsoluteSuccess,
  logCase,
  logFail,
  logInfo,
  logSuccess,
} from "./helper.logs.js";

export const RunStrictAuthTest = async () => {
  console.log(
    "\x1b[1m\x1b[35m\n🛡️  STARTING STRICT AUTHENTICATION & EMAIL SECURITY TEST\x1b[0m\n"
  );

  await prisma.$connect();

  // ==========================================
  // SECTION 1: STRICT GMAIL SPEC & SYMBOL TESTS
  // ==========================================
  logCase("1. Strict Gmail Spec & Anti-Abuse Validation");

  // 1.1 Valid Gmail accounts
  assert(
    isValidGmail("kashifahmed8755@gmail.com"),
    "Valid standard Gmail accepted (kashifahmed8755@gmail.com)",
    "Valid Gmail was unexpectedly rejected!"
  );

  assert(
    isValidGmail("kashif.ahmed8755@googlemail.com"),
    "Valid googlemail domain accepted with period",
    "Valid googlemail was unexpectedly rejected!"
  );

  // 1.2 Dollar sign attack ($ symbol)
  assert(
    !isValidGmail("donkshif8755$kashif@gmail.com"),
    "Dollar sign ($) blocked: donkshif8755$kashif@gmail.com",
    "Dollar sign ($) unexpectedly bypassed validation!"
  );

  // 1.3 Plus sign alias trick (+)
  assert(
    !isValidGmail("kashifahmed8755+trick@gmail.com"),
    "Plus-sign (+) multi-accounting alias blocked: kashifahmed8755+trick@gmail.com",
    "Plus sign (+) unexpectedly bypassed validation!"
  );

  // 1.4 Special symbols (% & * # ! ^ spaces)
  const illegalEmails = [
    "user#name@gmail.com",
    "user%name@gmail.com",
    "user*name@gmail.com",
    "user name@gmail.com",
    "user!name@gmail.com",
    "user&name@gmail.com",
  ];
  for (const bad of illegalEmails) {
    assert(
      !isValidGmail(bad),
      `Illegal symbol rejected: ${bad}`,
      `Illegal symbol failed to reject: ${bad}`
    );
  }

  // 1.5 Username length boundaries (Must be 6 to 30 characters)
  assert(
    !isValidGmail("abc@gmail.com"),
    "Too short username (< 6 chars) rejected: abc@gmail.com",
    "Short username bypassed length limit!"
  );

  assert(
    !isValidGmail("a".repeat(31) + "@gmail.com"),
    "Too long username (> 30 chars) rejected",
    "Long username bypassed length limit!"
  );

  // 1.6 Consecutive dots & leading/trailing dots
  assert(
    !isValidGmail("kashif..ahmed@gmail.com"),
    "Consecutive dots (..) rejected: kashif..ahmed@gmail.com",
    "Consecutive dots bypassed validation!"
  );

  // 1.7 Non-Gmail domains
  assert(
    !isValidGmail("attacker@yahoo.com"),
    "Non-Gmail domain (yahoo.com) rejected",
    "Non-Gmail domain bypassed validation!"
  );

  assert(
    !isValidGmail("attacker@outlook.com"),
    "Non-Gmail domain (outlook.com) rejected",
    "Non-Gmail domain bypassed validation!"
  );

  // ==========================================
  // SECTION 2: END-TO-END RESET PASSWORD FLOW
  // ==========================================
  logCase("2. Password Reset Lifecycle & Cryptographic Hash Update");

  const TEST_EMAIL = `strict_test_${Date.now()}@gmail.com`;
  const INITIAL_PASS = "InitialPassword123!";
  const NEW_RESET_PASS = "CompletelyNewSecret999!";
  const RESET_OTP = "654321";

  let testUserId = "";
  try {
    // 2.1 Register test user directly
    const createRes = await CreateUser("Strict Tester", TEST_EMAIL, INITIAL_PASS);
    assert(
      createRes.success && createRes.data?.user?.id,
      `Test user registered in DB [${TEST_EMAIL}]`,
      `Failed to register test user: ${createRes.msg}`
    );
    testUserId = createRes.data.user.id;

    // 2.2 Verify initial login works
    const initialLogin = await LoginUser(TEST_EMAIL, INITIAL_PASS);
    assert(
      initialLogin.success && initialLogin.data?.token,
      "Initial login succeeded with initial password",
      "Initial login failed!"
    );

    // 2.3 Seed OTP in Redis for Reset Password simulation
    await redis.set(`otp:${TEST_EMAIL}`, RESET_OTP, { ex: 300 });

    // 2.4 Verify OTP with wrong code
    const wrongOtpCheck = await ValidateOTP(TEST_EMAIL, "111111");
    assert(
      !wrongOtpCheck.success,
      "Wrong reset OTP rejected without consuming valid code",
      "Wrong reset OTP unexpectedly passed!"
    );

    // 2.5 Verify OTP with correct code
    const correctOtpCheck = await ValidateOTP(TEST_EMAIL, RESET_OTP);
    assert(
      correctOtpCheck.success,
      "Valid 6-digit reset OTP verified and consumed from Redis",
      "Valid reset OTP failed!"
    );

    // 2.6 Replay attack check: same OTP cannot be used again
    const replayOtpCheck = await ValidateOTP(TEST_EMAIL, RESET_OTP);
    assert(
      !replayOtpCheck.success,
      "Single-use OTP replay attack blocked (consumed code deleted from Redis)",
      "Consumed OTP was able to be used twice!"
    );

    // 2.7 Update password in database with bcrypt hash (12 salt rounds)
    const hashedNewPass = await bcrypt.hash(NEW_RESET_PASS, 12);
    await prisma.user.update({
      where: { email: TEST_EMAIL },
      data: { password: hashedNewPass },
    });
    logSuccess("Password reset in database with 12 bcrypt salt rounds!");

    // 2.8 Old password must be immediately rejected
    const oldPassLogin = await LoginUser(TEST_EMAIL, INITIAL_PASS);
    assert(
      !oldPassLogin.success,
      "Old password rejected after password reset!",
      "Security vulnerability: Old password still worked after reset!"
    );

    // 2.9 New password must succeed and issue valid token
    const newPassLogin = await LoginUser(TEST_EMAIL, NEW_RESET_PASS);
    assert(
      newPassLogin.success && newPassLogin.data?.token,
      "Login succeeded with new reset password!",
      "Login failed with new password!"
    );

    logAbsoluteSuccess("ALL STRICT AUTH & SECURITY TESTS PASSED 100%!");
  } finally {
    // Guaranteed Teardown: Purge test user and Redis state
    await redis.del(`otp:${TEST_EMAIL}`, `otp_cooldown:${TEST_EMAIL}`);
    if (testUserId) {
      await prisma.user.deleteMany({ where: { id: testUserId } });
    }
    await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });
    logSuccess("Teardown verified: Strict auth test data cleanly purged!");
  }
};

if (process.argv[1]?.includes("auth_strict.test.ts")) {
  RunStrictAuthTest()
    .then(() => process.exit(0))
    .catch((err) => {
      logFail(err.message);
      process.exit(1);
    });
}
