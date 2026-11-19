import fs from "fs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.resolve(__dirname, ".env"))
  ? path.resolve(__dirname, ".env")
  : path.resolve(__dirname, "../.env");
dotenv.config({ path: envPath });

const API_FOR_AUTHENTICATION = process.env.API_FOR_AUTHENTICATION;
const MONGO_URI = process.env.MONGO_URI;
const GROQ_API_KEY =
  process.env.GROQ_API_KEY || process.env.GROQ_KEY_COLLEGE_WISE;
const OPEN_CODE = process.env.OPEN_CODE;

const GEMINI_API_KEY =
  process.env.GEMINI_API_KEY || process.env.GEMINI_API_Main_Acc;
const APINEX_API_KEY =
  process.env.APINEX_API_KEY ||
  process.env.APINEX_BOND_ACC1 ||
  process.env.APINEX_BOND_MAIN;

const JWT_SECRET = process.env.JWT_SECRET;
const TOKEN_ROUTER_API = process.env.TOKEN_ROUTER_API;
const CLOUDINARY_API = process.env.CLOUDINARY_API;
const CLOUDINARY_NAME = process.env.CLOUDINARY_NAME;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

const FREELLM_URL = process.env.FREELLM_URL;
const FREELLM_APIKEY = process.env.FREELLM_APIKEY;

const GNANI_API_KEY = process.env.GNANI_PRISMA_API || process.env.GNANI_API_KEY;

// Single-key aliases for backward compatibility
const GROQ_KEY_COLLEGE_WISE = GROQ_API_KEY;
const GROQ_KEY_BGMI_15 = undefined;
const GEMINI_API_Main_Acc = GEMINI_API_KEY;
const GEMINI_API_Don_Acc = undefined;
const GEMINI_API_BGMI15 = undefined;
const GEMINI_API_MYLIFE = undefined;
const GEMINI_API_K69 = undefined;
const GEMINI_API_COLLGEWISE = undefined;
const GEMINI_API_DIALYUI = undefined;

const APINEX_BOND_MAIN = APINEX_API_KEY;
const APINEX_BOND_ACC1 = APINEX_API_KEY;
const APINEX_BOND_ACC2 = undefined;
const APINEX_BOND_ACC3 = undefined;
const APINEX_BOND_ACC4 = undefined;
const APINEX_BOND_ACC5 = undefined;

export {
  API_FOR_AUTHENTICATION,
  MONGO_URI,
  GROQ_API_KEY,
  GROQ_KEY_COLLEGE_WISE,
  GROQ_KEY_BGMI_15,
  OPEN_CODE,
  GEMINI_API_KEY,
  GEMINI_API_Main_Acc,
  GEMINI_API_Don_Acc,
  GEMINI_API_BGMI15,
  GEMINI_API_MYLIFE,
  GEMINI_API_K69,
  GEMINI_API_COLLGEWISE,
  GEMINI_API_DIALYUI,
  APINEX_API_KEY,
  APINEX_BOND_MAIN,
  APINEX_BOND_ACC1,
  APINEX_BOND_ACC2,
  APINEX_BOND_ACC3,
  APINEX_BOND_ACC4,
  APINEX_BOND_ACC5,
  JWT_SECRET,
  TOKEN_ROUTER_API,
  CLOUDINARY_API,
  CLOUDINARY_NAME,
  CLOUDINARY_API_SECRET,
  FREELLM_URL,
  FREELLM_APIKEY,
  GNANI_API_KEY,
};

export const initializeKeys = async () => {
  dotenv.config({ path: path.resolve(__dirname, ".env") });
};
