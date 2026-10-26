import { callAI } from "./AI/CallAI.js";
import { ChatMessageType } from "./AI/Types.js";
import { modelsNames } from "./AI/Types/AIProviders.js";

const runTest = async (model?: string) => {
  const tempChat: ChatMessageType = {
    role: "user",
    content: "who are you ?",
  };
  const response = await callAI("freellm", {
    chatMessages: [tempChat],
    instructions: "",
    session: "",
  });
  console.log(response);
};
console.log(runTest());
