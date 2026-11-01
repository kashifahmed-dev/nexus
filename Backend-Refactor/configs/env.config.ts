import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Smart .env resolution (checks local Backend-Refactor, parent backend, or root)
const possibleEnvPaths = [
  path.resolve(__dirname, "../.env"),
  path.resolve(__dirname, "../../backend/.env"),
  path.resolve(__dirname, "../../.env"),
];

const resolvedEnvPath = possibleEnvPaths.find((p) => fs.existsSync(p));

if (resolvedEnvPath) {
  dotenv.config({ path: resolvedEnvPath, quiet: true });
}

//  Server Variables
export const PORT = Number(process.env.PORT) || 8000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const isDev = (process.env.NODE_ENV || "development") === "development";

//  Database & Auth
export const MONGO_URI = process.env.MONGO_URI || "";
export const JWT_SECRET = process.env.JWT_SECRET;

//  AI Keys & Gateways
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
export const FREELLM_URL = process.env.FREELLM_URL || "";
export const FREELLM_APIKEY = process.env.FREELLM_APIKEY || "";
export const TOKEN_ROUTER_API = process.env.TOKEN_ROUTER_API || "";
export const APINEX_API_KEY = process.env.APINEX_API_KEY || "";
export const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

//  Media / Cloudinary
export const CLOUDINARY_NAME = process.env.CLOUDINARY_NAME || "";
export const CLOUDINARY_API = process.env.CLOUDINARY_API || "";
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "";
export const CLOUDINARY_URL = process.env.CLOUDINARY_URL || "";
export const env = {
  PORT,
  NODE_ENV,
  isDev,
  MONGO_URI,
  JWT_SECRET,
  GEMINI_API_KEY,
  FREELLM_URL,
  FREELLM_APIKEY,
  TOKEN_ROUTER_API,
  APINEX_API_KEY,
  GROQ_API_KEY,
  CLOUDINARY_NAME,
  CLOUDINARY_API,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_URL,
};

export const EnvVarCheck = async (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const notPresentKeys: string[] = [];
    for (const [key, val] of Object.entries(env)) {
      if (!val || val === undefined) {
        notPresentKeys.push(`${key}`);
      }
    }
    if (notPresentKeys.length > 0) {
      reject(new Error(`Keys Not Present: ${notPresentKeys}`));
    }
    resolve();
  });
};
