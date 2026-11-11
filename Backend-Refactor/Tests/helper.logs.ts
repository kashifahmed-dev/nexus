export const logCase = (title: string) =>
  console.log(`\n\x1b[1m\x1b[35m=== ${title} ===\x1b[0m`);

export const logSuccess = (msg: string) =>
  console.log(`\x1b[32m  ✔ ${msg}\x1b[0m`);

export const logInfo = (label: string, data: any) =>
  console.log(`\x1b[36m    [${label}]:\x1b[0m`, data);

export const logFail = (failMessage: string) => {
  console.error(`\x1b[31m ❌ ${failMessage} \x1b[0m`);
};
export const logAbsoluteSuccess = (msg: string) => {
  console.log(`\n\x1b[1m\x1b[32m=== ${msg} ===\x1b[0m`);
};
export const logAbsoluteFail = (msg: string) => {
  console.log(`\n\x1b[1m\x1b[31m=== ${msg} ===\x1b[0m`);
};
export const assert = (
  condition: unknown,
  successMsg: string,
  failMsg: string,
) => {
  if (!condition) throw new Error(failMsg);
  logSuccess(successMsg);
};
