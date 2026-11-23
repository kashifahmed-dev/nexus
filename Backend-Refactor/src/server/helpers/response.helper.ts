import { Response } from "express";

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
  jsonObject: object,
) => {
  return res.status(code).json(jsonObject);
};
