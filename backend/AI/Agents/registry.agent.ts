import { FREELLM_APIKEY } from "../../EnvVariables.js";
import { modelsNames } from "../Types/AIProviders.js";

interface Base_Agent_Schema {
  tasks: string[];
  context?: string; // about task
}
interface agentToConnectId {
  id: string;
  urlToFetch?: never;
}
interface agentToConnectUrl {
  id?: never;
  urlToFetch: {
    url: string;
    apiKey: string;
  };
}
type Connected_Agents = agentToConnectId | agentToConnectUrl;

const demo_agents: Connected_Agents[] = [];
const demo_agent1: Connected_Agents = {
  id: "web_search",
};
const demo_agent2: Connected_Agents = {
  urlToFetch: {
    url: "https://customapihub.com/v1/chat/completions",
    apiKey: "ex-exampleapikey",
  },
};
demo_agents.push(demo_agent1);
demo_agents.push(demo_agent2);
interface AGENTS {
  id: string;
  name: string;
  models: modelsNames[];
  work: string;
  system_prompt: string;
  urlToFetch?: {
    url: string;
    apiKey: string;
    type: "openAI" | "anthropic" | "default";
  };
  agenttoconnect?: Connected_Agents[];
}

export const Templates: Record<string, AGENTS> = {
  web_researcher: {
    id: "web_search",
    name: "Web_Researcher",
    models: ["gemini-3.5-flash-lite", "free/deepseek-v4-pro-0813"],
    work: "web search",
    system_prompt: `You are an autonomous Web Researcher. 
        Your job is to take a research task, extract the most critical facts, and return a clean, structured bullet-point summary.
        Be concise. No conversational filler.`,
    urlToFetch: {
      // for user : Define models independantaly on the provider of the url.
      url: "https://customapihub.onrender.com/v1/search",
      apiKey: FREELLM_APIKEY || "",
      type: "default",
    },
  },
  terminal_expert: {
    id: "terminal_expert",
    name: "Terminal_Expert",
    models: ["free/deepseek-v4.1-flash", "gemini-3.5-flash-lite"],
    work: "diagnose CLI errors and suggest safe commands",
    system_prompt: `You are a Senior Windows PowerShell and CLI Diagnostician.
        Your job is to inspect errors, identify blocked ports/processes, and provide the exact commands to fix the issue.
        Return only safe, actionable commands with a 1-line explanation.`,
    agenttoconnect: [{ id: "web_search" }],
  },
};

const AGENTS_REGISTARY = new Map(); // upgradable to mongo db.

export const get_agent = (id: string): AGENTS | undefined => {
  return Templates[id] || AGENTS_REGISTARY.get(id);
};
