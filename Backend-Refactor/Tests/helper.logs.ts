import { env } from "../configs/env.config.js";

const isDevMode = env.NODE_ENV !== "production";

export const ANSI_COLORS = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  gray: "\x1b[90m",
} as const;

export type LogColor = keyof typeof ANSI_COLORS;

const resolveColor = (color: LogColor) => ANSI_COLORS[color];

export const logCase = (title: string, color: LogColor = "magenta") => {
  if (!isDevMode) return;
  console.log(
    `\n${ANSI_COLORS.bold}${resolveColor(color)}=== ${title} ===${ANSI_COLORS.reset}`,
  );
};

export const logSuccess = (msg: string, color: LogColor = "green") => {
  if (!isDevMode) return;
  console.log(`${resolveColor(color)}  ✔ ${msg}${ANSI_COLORS.reset}`);
};

export const logInfo = (
  label: string,
  data: unknown,
  color: LogColor = "cyan",
) => {
  if (!isDevMode) return;
  console.log(`${resolveColor(color)}[${label}]:${ANSI_COLORS.reset}`, data);
};

export const logFail = (failMessage: string, color: LogColor = "red") => {
  if (!isDevMode) return;
  console.error(
    `${resolveColor(color)} ❌ ${failMessage} ${ANSI_COLORS.reset}`,
  );
};

export const logAbsoluteSuccess = (msg: string, color: LogColor = "green") => {
  if (!isDevMode) return;
  console.log(
    `\n${ANSI_COLORS.bold}${resolveColor(color)}=== ${msg} ===${ANSI_COLORS.reset}`,
  );
};

export const logAbsoluteFail = (msg: string, color: LogColor = "red") => {
  if (!isDevMode) return;
  console.log(
    `\n${ANSI_COLORS.bold}${resolveColor(color)}=== ${msg} ===${ANSI_COLORS.reset}`,
  );
};

export const assert = (
  condition: unknown,
  successMsg: string,
  failMsg: string,
  successColor: LogColor = "green",
) => {
  if (!isDevMode) return;
  if (!condition) throw new Error(failMsg);
  logSuccess(successMsg, successColor);
};
