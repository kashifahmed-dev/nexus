import { FREELLM_URL, initializeKeys, FREELLM_APIKEY } from "./EnvVariables.js";
await initializeKeys();

const API_KEY = FREELLM_APIKEY;
const GATEWAY_URL = FREELLM_URL || "";

interface Result {
  call: number;
  durationMs: number;
  modelUsed: string;
  success: boolean;
  content: string;
  error?: string;
}

async function runSingleTest() {
  console.log("=========================================");
  console.log("🧪 1. SINGLE VERIFICATION TEST");
  console.log("=========================================");
  const start = Date.now();
  try {
    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "auto",
        messages: [
          {
            role: "user",
            content: "Hello! Reply with exactly: 'Gateway Active'.",
          },
        ],
      }),
    });

    const data: any = await res.json();
    const duration = Date.now() - start;

    if (!res.ok) {
      console.error(`❌ HTTP ${res.status}:`, data);
      return false;
    }

    console.log(`✅ Success in ${duration}ms!`);
    console.log("Model Routed To:", data.model);
    console.log("Response:", data.choices?.[0]?.message?.content);
    console.log("Usage:", data.usage);
    return true;
  } catch (err: any) {
    console.error(`❌ Network Error:`, err.message);
    return false;
  }
}

async function runStressTest(totalRequests = 10) {
  console.log("\n=========================================");
  console.log(
    `🔥 2. STRESS TEST (${totalRequests} CONSECUTIVE BURST REQUESTS)`,
  );
  console.log("=========================================");

  const results: Result[] = [];
  const prompts = [
    "Check CPU temperature.",
    "List directory files.",
    "Tell a 1-sentence joke.",
    "What is 25 * 4?",
    "Echo 'ping'",
    "What is the capital of France?",
    "Generate 3 random letters.",
    "Say hello in Spanish.",
    "What day comes after Thursday?",
    "Say 'OK'",
  ];

  for (let i = 0; i < totalRequests; i++) {
    const prompt = prompts[i % prompts.length];
    const start = Date.now();
    try {
      const res = await fetch(GATEWAY_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "auto",
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const data: any = await res.json();
      const duration = Date.now() - start;

      if (!res.ok) {
        const errMsg = data?.error?.message || `HTTP ${res.status}`;
        console.error(
          `[#${i + 1}/${totalRequests}] ❌ ${duration}ms | Error: ${errMsg}`,
        );
        results.push({
          call: i + 1,
          durationMs: duration,
          modelUsed: "none",
          success: false,
          content: "",
          error: errMsg,
        });
      } else {
        const content =
          data.choices?.[0]?.message?.content
            ?.trim()
            .replace(/\n/g, " ")
            .slice(0, 45) || "";
        const model = data.model || "unknown";
        console.log(
          `[#${i + 1}/${totalRequests}] ✅ ${duration}ms | Model: ${model} | Reply: "${content}"`,
        );
        results.push({
          call: i + 1,
          durationMs: duration,
          modelUsed: model,
          success: true,
          content,
        });
      }
    } catch (err: any) {
      const duration = Date.now() - start;
      console.error(
        `[#${i + 1}/${totalRequests}] ❌ ${duration}ms | Error: ${err.message}`,
      );
      results.push({
        call: i + 1,
        durationMs: duration,
        modelUsed: "none",
        success: false,
        content: "",
        error: err.message,
      });
    }
  }

  // Print Summary Table Metrics
  console.log("\n=========================================");
  console.log("📊 STRESS TEST REPORT SUMMARY");
  console.log("=========================================");
  const successful = results.filter((r) => r.success);
  const total = results.length;
  const successRate = ((successful.length / total) * 100).toFixed(1);
  const durations = successful.map((r) => r.durationMs);
  const minLatency = durations.length ? Math.min(...durations) : 0;
  const maxLatency = durations.length ? Math.max(...durations) : 0;
  const avgLatency = durations.length
    ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
    : 0;

  console.log(`Total Calls: ${total}`);
  console.log(`Successful: ${successful.length}/${total} (${successRate}%)`);
  console.log(`Min Latency: ${minLatency}ms`);
  console.log(`Max Latency: ${maxLatency}ms`);
  console.log(`Avg Latency: ${avgLatency}ms`);

  const modelCounts: Record<string, number> = {};
  successful.forEach((r) => {
    modelCounts[r.modelUsed] = (modelCounts[r.modelUsed] || 0) + 1;
  });
  console.log("Model Distribution:", modelCounts);

  console.log("\nRAW_RESULTS_JSON:" + JSON.stringify(results));
}

async function main() {
  const verified = await runSingleTest();
  if (verified) {
    await runStressTest(10);
  }
}

main();
