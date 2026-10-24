import axios from "axios";
import { GEMINI_API_Main_Acc, initializeKeys } from "../EnvVariables.js";

async function inspectRateLimits() {
  await initializeKeys();
  const apiKey = GEMINI_API_Main_Acc;

  const testModels = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.7-flash",
    "gemini-3.8-flash",
  ];

  console.log("==================================================");
  console.log("🔍 TESTING GEMINI MODELS & INSPECTING HEADERS");
  console.log("==================================================\n");

  for (const model of testModels) {
    try {
      const start = Date.now();
      const res = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          contents: [{ role: "user", parts: [{ text: "hi" }] }],
        },
        {
          headers: { "Content-Type": "application/json" },
        }
      );
      const duration = Date.now() - start;
      console.log(`\n--- [${model}] ✅ Success in ${duration}ms ---`);

      // Filter relevant headers
      const relevantHeaders: Record<string, any> = {};
      for (const [k, v] of Object.entries(res.headers)) {
        if (
          k.toLowerCase().includes("ratelimit") ||
          k.toLowerCase().includes("quota") ||
          k.toLowerCase().includes("limit") ||
          k.toLowerCase().includes("goog") ||
          k.toLowerCase().includes("retry")
        ) {
          relevantHeaders[k] = v;
        }
      }
      console.log("Headers:", Object.keys(relevantHeaders).length ? relevantHeaders : "(No rate-limit headers returned)");
    } catch (err: any) {
      console.error(`\n--- [${model}] ❌ Failed ---`);
      if (err.response) {
        console.error("Status:", err.response.status);
        console.error("Error data:", JSON.stringify(err.response.data, null, 2));
        console.error("Response headers:", err.response.headers);
      } else {
        console.error("Message:", err.message);
      }
    }
  }
}

inspectRateLimits();
