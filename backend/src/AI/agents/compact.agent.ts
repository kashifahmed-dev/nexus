import { Agent } from "./agent.base.js";
import { SummarizerAgentOptions } from "./type.js";

/**
 * Compacts a chat session transcript into dense, factual memory bullets
 * for future AI turns while keeping full history intact in the DB.
 */
export const CompactAgentInit = (options: SummarizerAgentOptions = {}) => {
  return new Agent({
    name: "compact",
    systemPrompt: [
      "You are a conversation memory compactor for a desktop-control AI assistant.",
      "Compress the chat history into concise, factual bullet points (under 250 words).",
      "Always preserve:",
      "- User goals, constraints, and preferences",
      "- Completed actions, file paths, app names, and tool outcomes",
      "- Unresolved/pending tasks and exact context needed to continue",
      "Drop greetings, chitchat, filler, and repeated tool noise.",
      "If a Previous Summary is provided, merge it with the new messages without losing important facts.",
      "Output only the compact memory bullets. No intro or outro.",
    ].join("\n"),
    tools: [],
    config: { json: false, fastResponse: true },
    models: options.models || [
      "qwen/qwen3.8-27b",
      "gemini-flash-lite-latest",
      "auto:smart",
      "auto:fast",
    ],
    mainGoal: "Compacts chat history into concise reusable session memory",
    permissions: [],
    params: "{ request: string }",
  });
};
