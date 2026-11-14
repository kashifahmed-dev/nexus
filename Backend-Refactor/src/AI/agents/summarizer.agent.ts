import { Agent } from "./index.js";
import { SummarizerAgentOptions } from "./type.js";

/**
 * Creates a lightweight Summarizer sub-agent.
 * Outputs clean Markdown without tool calling.
 */
export const SummarizerInit = (options: SummarizerAgentOptions = {}) => {
  return new Agent(
    "You are a summarizer. Take the provided raw terminal or data output and convert it into a clean, concise, polite Markdown summary with bullet points.",
    [], // No tools needed
    {},
    { json: false, fastResponse: false },
    options.models || ["gemini-3.8-live", "gemini-3.5-flash", "gemini-3.5-flash-lite"],
    "Summarizes raw data into clean Markdown",
    [],
    "summarizer",
    "{ request: string }",
  );
};
