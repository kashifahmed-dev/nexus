import { generateToken } from "../services/jwt.service.js";

const genMcpToken = (userId: string) => {
  return generateToken({ userId }, "1h");
};
console.log(genMcpToken("6ad1b5dd794761c0ce9913c9"));
