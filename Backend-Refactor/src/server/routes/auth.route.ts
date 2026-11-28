import { Router } from "express";
import { userAuth } from "../middlewares/auth/user.auth.js";
import { CreateUser, GetUserById, LoginUser } from "../../DB/User.db.js";
import { normalResponse } from "../helpers/response.helper.js";
import {
  SendOTPEmail,
  ValidateOTP,
  VerifyEmail,
} from "../../services/auth/email.service.js";
import { sendOptHandler } from "../handlers/otp.handler.js";
import {
  loginHandler,
  registerUserHandler,
  resetPasswordHandler,
} from "../handlers/user.handler.js";
import { rateLimiter } from "../middlewares/rate_limiter.middleware.js";

const router = Router();

router.post("/login", rateLimiter(10), loginHandler);
router.post("/send-otp", rateLimiter(10), sendOptHandler);
router.post("/register", rateLimiter(5), registerUserHandler);
router.post("/reset-password", rateLimiter(5), resetPasswordHandler);

router.get("/me", userAuth, async (req: any, res) => {
  const fetchResponse = await GetUserById(req.userId);
  return normalResponse(res, fetchResponse.success ? 200 : 404, fetchResponse);
});

export default router;
