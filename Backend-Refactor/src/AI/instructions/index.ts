import { buildSystemPrompt } from "./system.prompt.js";

export * from "./system.prompt.js";

const userContextBuilder = async (userId: string, sessionId: string) => {
    
};


const systemPrompt = buildSystemPrompt({ maxSteps: 15 });
