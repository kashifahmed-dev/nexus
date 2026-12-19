import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logAbsoluteSuccess } from "../Tests/helper.logs.js";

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
const NODE_ENV = process.env.NODE_ENV || "development";
const isDev = (process.env.NODE_ENV || "development") === "development";
// URLs for Cors
const FE_URL = process.env.FE_URL;
const LOCAL_IP = process.env.LOCAL_IP;
const TUNNEL_FE_URL = process.env.TUNNEL_FE_URL;
//  Database & Auth
const MONGO_URI = process.env.MONGO_URI || "";
const JWT_SECRET = process.env.JWT_SECRET;
const MCP_JWT_SECRET = process.env.MCP_JWT_SECRET;
//Redis
const UPSTASH_REDIS_REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const UPSTASH_REDIS_REST_URL = process.env.UPSTASH_REDIS_REST_URL;
//NeonDB (Postgresql)
const DATABASE_URL = process.env.DATABASE_URL || "";

//  AI Keys & Gateways
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const FREELLM_URL = process.env.FREELLM_URL || "";
const FREELLM_APIKEY = process.env.FREELLM_APIKEY || "";
const TOKEN_ROUTER_API = process.env.TOKEN_ROUTER_API || "";
const APINEX_API_KEY = process.env.APINEX_API_KEY || "";
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

//  Media / Cloudinary
const CLOUDINARY_NAME = process.env.CLOUDINARY_NAME || "";
const CLOUDINARY_API = process.env.CLOUDINARY_API || "";
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "";
const CLOUDINARY_URL = process.env.CLOUDINARY_URL || "";

//EmailJS
const EMAILJS_SERVICE_ID = process.env.EMAILJS_SERVICE_ID;
const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY;
const EMAILJS_PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY;
const EMAILJS_OTP_TEMPLATE_ID = process.env.EMAILJS_OTP_TEMPLATE_ID;
//Brevo
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const BREVO_MCP_API_KEY = process.env.BREVO_MCP_API_KEY;
const BREVO_OTP_TEMPLATE_ID = Number(process.env.BREVO_OTP_TEMPLATE_ID) || 1;
const BREVO_SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL;

const PEPPER_SECRET = process.env.PEPPER_SECRET;

const SUDO_TTL_SECONDS = Number(process.env.SUDO_TTL_SECONDS);
const PIN_LOCK_SECONDS = Number(process.env.PIN_LOCK_SECONDS);
const MAX_PIN_ATTEMPTS = Number(process.env.MAX_PIN_ATTEMPTS);
const SUDO_REFRESH_THRESHOLD = Number(process.env.SUDO_REFRESH_THRESHOLD);

export const env = {
  PORT,
  NODE_ENV,
  isDev,
  MONGO_URI,
  JWT_SECRET,
  MCP_JWT_SECRET,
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
  DATABASE_URL,
  UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN,
  EMAILJS_SERVICE_ID,
  EMAILJS_PUBLIC_KEY,
  EMAILJS_PRIVATE_KEY,
  EMAILJS_OTP_TEMPLATE_ID,
  BREVO_API_KEY,
  BREVO_MCP_API_KEY,
  BREVO_OTP_TEMPLATE_ID,
  BREVO_SENDER_EMAIL,
  PEPPER_SECRET,
  SUDO_TTL_SECONDS,
  PIN_LOCK_SECONDS,
  MAX_PIN_ATTEMPTS,
  SUDO_REFRESH_THRESHOLD,
  FE_URL,
  LOCAL_IP,
  TUNNEL_FE_URL,
};

// Line 6 wala `import ... from "../Tests/main.test.js"` DELETE kar do!

const OPTIONAL_ENV_KEYS = new Set(["TUNNEL_FE_URL"]);

export const EnvVarCheck = async (
  testKeys: Record<string, any> = env,
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const notPresentKeys: string[] = [];
    for (const [key, val] of Object.entries(testKeys)) {
      if (OPTIONAL_ENV_KEYS.has(key)) continue;
      if (
        val === "" ||
        val === undefined ||
        val === null ||
        Number.isNaN(val)
      ) {
        console.error(`\x1b[31m ❌ \x1b[1m${key} not Present\x1b[0m`);
        notPresentKeys.push(`${key}`);
        continue;
      }
      console.log(`\x1b[32m  ✔ \x1b[33m${key}\x1b[32m Present\x1b[0m`);
    }

    if (notPresentKeys.length > 0) {
      reject(
        new Error(
          `\x1b[1mNot Present Keys are:\x1b[0m\n${notPresentKeys.join("\n")}`,
        ),
      );
      return;
    }
    logAbsoluteSuccess("🗝️  All KEY TEST PASSED");
    resolve();
  });
};
