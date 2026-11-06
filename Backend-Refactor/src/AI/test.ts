import { runAgentLoop } from "./agent_loop.js";
import { agentsInit } from "./agents/index.js";
import { ChatMessageType } from "./Types/chat.types.js";

const fetchUserContext = (userID: string): string => {
  return `
  Name: "Kashif",
  Hobby: "Coding",
  ----- END OF DETAILS ----
  `;
};

const test = async () => {
  const userContext = fetchUserContext("");
  const agent = agentsInit({
    deviceName: "Kashif-PC",
    maxSteps: 15,
    userContext,
  });

  const temp_messages: ChatMessageType[] = [
    { role: "user", content: "See files on the desktop now!" },
  ];

  console.log("=== Starting Agent Loop Test ===");

  const result = await runAgentLoop({
    agent: agent.executor,
    messages: temp_messages,
    maxTurns: 5,
    onStepProgress: (step, status) => {
      console.log(`[Turn ${step}] ${status}`);
    },
    onToolCall: async (toolCall) => {
      console.log(`\n⚡ Tool Request: [${toolCall.name}]`);
      console.log(`   Args:`, JSON.stringify(toolCall.args));

      // Simulated tool result (like PowerShell output)
      return "notes.txt (1 KB)\nresume.pdf (45 KB)\nproject.zip (10 MB)";
    },
  });

  console.log("\n=== Loop Finished ===");
  console.log("Total Turns:", result.turns);
  console.log("Is Complete:", result.isComplete);
  console.log("Final Message:", result.finalMessage);
  console.log("History Length:", result.history.length);
};

test();
