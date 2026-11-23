import { Request, Response } from "express";
import { normalResponse } from "../helpers/response.helper.js";
import { SendOTPEmail } from "../../services/auth/email.service.js";

export const sendOptHandler = async (req: Request, res: Response) => {
  const { email, type = "register" } = req.body;
  if (!email.includes("@gmail.com"))
    return normalResponse(res, 400, {
      success: false,
      msg: "Unrecognizable Email! (did you forget the symbols and domain ?), only Gmail are allowed",
      data: null,
    });
  const result = await SendOTPEmail(email, type);
  return normalResponse(res, result.success ? 200 : 400, result);
};
