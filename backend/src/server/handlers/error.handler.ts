import { NextFunction, Request, Response } from "express";
import { normalResponse } from "../helpers/response.helper.js";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const status = err.status || 500;
  const time = new Date().toLocaleTimeString();
  // 4xx User Error (Wrong password, bad input, invalid email)
  // Keep it to ONE quiet line! No ugly stack traces!
  if (status < 500) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `\x1b[33m[CLIENT WARN]\x1b[0m \x1b[2m[${time}]\x1b[0m ${req.method} ${req.originalUrl} | Status: ${status} | ${err.message}`,
      );
    }
    return normalResponse(res, status, {
      success: false,
      msg: err.message || "Invalid request.",
      data: null,
    });
  }
  // 5xx Real Server Crash (Bug in your code or DB failure!)
  // Print the full emergency report so you can fix it immediately!
  if (process.env.NODE_ENV !== "production") {
    console.clear();
  }
  console.error(
    `\n\x1b[41m\x1b[37m[500 SERVER CRASH]\x1b[0m \x1b[2m[${time}]\x1b[0m ${req.method} ${req.originalUrl}`,
    `\n  \x1b[1mMessage:\x1b[0m ${err.message}`,
    `\n  \x1b[1mFile:\x1b[0m    ${err.stack?.split("\n")[1]?.trim() || "Unknown"}`,
    `\n  \x1b[2mStack:\n${err.stack || "No stack"}\x1b[0m\n`,
  );
  return normalResponse(res, 500, {
    success: false,
    msg: "An internal server error occurred. Our team has been notified.",
    data: null,
  });
};
export default globalErrorHandler;
