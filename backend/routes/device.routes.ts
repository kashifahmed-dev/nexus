import express from "express";
import {
  renameDeviceHandler,
  getDevicesHandler,
} from "../controllers/device.controller.js";
import {
  generateNewCode,
  getActivePairingCode,
  storePairingCode,
} from "../services/pairingcode.service.js";
import { userAuthentication } from "../middlewares/auth/authUserLogin.js";
const router = express.Router();

router.post("/rename", renameDeviceHandler);
router.get("/get", getDevicesHandler);
router.get("/active-code", async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { code, expiresIn } = await getActivePairingCode(userId);
    if (code && expiresIn > 0) {
      return res.status(200).json({
        success: true,
        hasCode: true,
        code,
        expiresIn,
      });
    }
    return res.status(200).json({
      success: true,
      hasCode: false,
      code: null,
      expiresIn: 0,
    });
  } catch (error) {
    console.error("Error fetching active pairing code:", error);
    res.status(500).json({ error: "Failed to fetch active code" });
  }
});
router.get("/generate-code", async (req, res) => {
  try {
    //Already applied the userAuthentication middleware
    const userId = (req as any).userId;
    const code = generateNewCode();
    await storePairingCode(userId, code);
    return res
      .status(200)
      .json({ success: true, msg: "Code Generated Successfully", code });
  } catch (error) {
    console.error("Error generating pairing code:", error);
    res.status(500).json({ error: "Failed to generate pairing code" });
  }
});
export default router;
