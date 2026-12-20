import { Request, Response } from "express";
import { normalResponse } from "../helpers/response.helper.js";
import { SendOTPEmail } from "../../services/auth/email.service.js";
import { isValidGmail } from "../helpers/email.helper.js";

export const sendOptHandler = async (req: Request, res: Response) => {
  const { email, type = "register" } = req.body;

  if (!isValidGmail(email)) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Invalid Gmail address! Only letters, numbers, and periods (6–30 characters) are allowed. Plus signs (+) and special symbols are not allowed.",
      data: null,
    });
  }

  const result = await SendOTPEmail(email.trim().toLowerCase(), type);
  return normalResponse(res, result.success ? 200 : 400, result);
};
