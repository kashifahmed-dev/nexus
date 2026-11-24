import { env, EnvVarCheck } from "../configs/env.config.js";
import {
  logAbsoluteFail,
  logAbsoluteSuccess,
  logCase,
  logFail,
  logSuccess,
} from "./helper.logs.js";
import { ZeroTrustTest } from "./zerotrust.test.js";
import { RunStrictAuthTest } from "./auth_strict.test.js";

// ANSI Color Helpers for Clean Terminal Output

const MainTestRun = async () => {
  try {
    logCase("Testing Keys In ENV Variables Test");
    await EnvVarCheck(env);

    logCase("Testing Strict Auth & Email Validation Test");
    await RunStrictAuthTest();

    logCase("Testing Zero Trust Test");
    await ZeroTrustTest();
    logAbsoluteSuccess("All Test Finished!");
    // throw new Error("Test Error log");
    logCase("The Server is starting now...");
  } catch (error: any) {
    logAbsoluteFail("Main Test Failed");
    logAbsoluteFail("The Server Could not be started yet");
    logFail(error.message);
    process.exitCode = 1;
  }
};
MainTestRun();
