import { Response } from "express";
import { ReturnPayload } from "../../Types/Types.js";
/**
 * Helper To Response Back
 * @param res
 * @param code
 * @param jsonObject
 * @returns
 */
export const normalResponse = (
  res: Response,
  code: number,
  jsonObject: ReturnPayload,
) => {
  return res.status(code).json(jsonObject);
};
