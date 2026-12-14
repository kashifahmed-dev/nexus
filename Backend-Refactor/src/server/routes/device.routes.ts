import { Router } from "express";
import { userAuth } from "../middlewares/auth/user.auth.js";
import {
  checkPairingStatusHandler,
  getPairingCodeHandler,
  listDevicesHandler,
  lockDeviceHandler,
  revokeDeviceHandler,
  setDevicePinHandler,
  unlockDeviceHandler,
} from "../handlers/device.handler.js";
import { rateLimiter } from "../middlewares/rate_limiter.middleware.js";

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
router.post("/lock-device", userAuth, lockDeviceHandler);
router.post("/revoke", userAuth, revokeDeviceHandler);
router.delete("/:id", userAuth, revokeDeviceHandler);
router.get("/", userAuth, listDevicesHandler);

export default router;
