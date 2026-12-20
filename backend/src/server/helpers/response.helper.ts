import { Response } from "express";
type ReturnPayload = {
  success: boolean;
  msg: string;
  error?: string;
  data: any;
};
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
