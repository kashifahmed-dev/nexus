import { buildJsonFixerPrompt } from "../instructions/agents/jsonfixer.agent.instructions.js";
import { callAI } from "../main.ai.call.js";
import { AllModelsNames } from "../Types/aiproviders.types.js";

export const fixMalformedJson = async (
  jsonString: string,
  models: AllModelsNames[] = [
    "qwen/qwen3.8-27b",
    "gemini-flash-lite-latest",
    "auto:fast",
    "auto:smart",
  ],
): Promise<string> => {
  const res = await callAI({
    systemPrompt: buildJsonFixerPrompt(),
    messages: [{ role: "user", content: jsonString }],
    models,
    isJson: false,
  });
  return res.text || jsonString;
};
