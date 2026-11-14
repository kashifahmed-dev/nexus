import { Agent } from "./index.js";
import { SummarizerAgentOptions } from "./type.js";

/**
 * Creates a lightweight Summarizer sub-agent.
 * Outputs clean Markdown without tool calling.
 */
export const SummarizerInit = (options: SummarizerAgentOptions = {}) => {
  return new Agent({
    systemPrompt:
      "You are a summarizer. Take the provided raw terminal or data output and convert it into a clean, concise, polite Markdown summary with bullet points.",
    tools: [], // No tools needed
    config: { json: false, fastResponse: false },
    models: options.models || [
      "gemini-3.8-live",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
    ],
    mainGoal: "Summarizes raw data into clean Markdown",
    name: "summarizer",
    permissions: [],
    params: "{ request: string }",
  });
};
export const imageSummarizerInit = (options: SummarizerAgentOptions = {}) => {
  return new Agent({
    name: "image_summarizer",
    systemPrompt:
      "You are a vision specialist. Analyze the user's desktop screenshot and describe or summarize what is visible on the screen based on the prompt.",
    tools: [],
    models: options.models || ["gemini-3.5-flash-lite", "auto:balance"],
    mainGoal: "Analyze desktop screenshot and summarize visual contents",
    permissions: [],
    params: "{ request: string }",
  });
};
