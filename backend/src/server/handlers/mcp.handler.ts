import { Response } from "express";
import { AuthRequest } from "../middlewares/auth/user.auth.js";
import { normalResponse } from "../helpers/response.helper.js";
import {
  generateOrRefreshMcpToken,
  getMcpToken,
} from "../../services/auth/mcp.service.js";

export const getMcpTokenHandler = async (req: AuthRequest, res: Response) => {
  try {
    const existing = await getMcpToken(req.userId!);
    const data = existing ?? (await generateOrRefreshMcpToken(req.userId!));

    return normalResponse(res, 200, {
      success: true,
      msg: "MCP token ready.",
      data,
    });
  } catch (error: any) {
    return normalResponse(res, 500, {
      success: false,
      msg: error.message || "Failed to fetch MCP token.",
      data: null,
    });
  }
};

export const refreshMcpTokenHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const data = await generateOrRefreshMcpToken(req.userId!);
    return normalResponse(res, 200, {
      success: true,
      msg: "MCP token refreshed. All previous MCP links are now invalid.",
      data,
    });
  } catch (error: any) {
    return normalResponse(res, 500, {
      success: false,
      msg: error.message || "Failed to refresh MCP token.",
      data: null,
    });
  }
};
