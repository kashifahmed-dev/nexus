import { Router } from "express";
import { userAuth } from "../middlewares/auth/user.auth.js";
import {
  changeDeviceSettingsHandler,
  checkPairingStatusHandler,
  deleteDeviceImagesHandler,
  getDeviceImagesHandler,
  getPairingCodeHandler,
  listDeviceImagesHandler,
  listDevicesHandler,
  lockDeviceHandler,
  resetForgotPinHandler,
  revokeDeviceHandler,
  sendForgotPinOtpHandler,
  setDevicePinHandler,
  unlockDeviceHandler,
} from "../handlers/device.handler.js";
import { rateLimiter } from "../middlewares/rate_limiter.middleware.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const router = Router();

router.get("/pairing-code", userAuth, getPairingCodeHandler);
router.post(
  "/pairing-code",
  userAuth,
  rateLimiter(4, 60),
  getPairingCodeHandler,
);
router.get("/pairing-status", userAuth, checkPairingStatusHandler);
router.post("/pin", userAuth, setDevicePinHandler);
router.post("/unlock-device", userAuth, unlockDeviceHandler);
router.post("/forgot-pin/send-otp", userAuth, rateLimiter(3, 60), sendForgotPinOtpHandler);
router.post("/forgot-pin/reset", userAuth, rateLimiter(5, 60), resetForgotPinHandler);
router.post("/lock-device", userAuth, lockDeviceHandler);
router.post("/settings", userAuth, changeDeviceSettingsHandler);
router.get("/images", userAuth, listDeviceImagesHandler);
router.delete("/images", userAuth, deleteDeviceImagesHandler);
router.post("/get-images", userAuth, getDeviceImagesHandler);
router.post("/revoke", userAuth, revokeDeviceHandler);
router.post("/revoke-self", WebSocketService.RevokeSelfHandler);
router.get("/", userAuth, listDevicesHandler);

export default router;
