import { instructions } from "../instructions/main.Instructions.js";
import { ChatMessageType } from "../Types.js";

import axios from "axios";
import { extractJSON } from "../Parsers.js";
import { Rotator } from "../Helper/keyRotator.js";
import {
  APINEX_BOND_ACC2,
  APINEX_BOND_ACC3,
  APINEX_BOND_ACC4,
  APINEX_BOND_ACC5,
} from "../../EnvVariables.js";

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(() => resolve(0), ms));
const API_KEYS = [
  APINEX_BOND_ACC2,
  APINEX_BOND_ACC3,
  APINEX_BOND_ACC4,
  APINEX_BOND_ACC5,
].filter(Boolean) as string[];
const modelsList = [
  "free/deepseek-v4-pro-0813", // 2.0s - Best overall & perfect Nexus persona
  "free/deepseek-v4.1-flash", // 2.2s - Top coding & JSON adherence
  "free/gpt-6-luna", // 2.3s - Clean Nexus persona
  "free/glm-5.3", // 2.3s - High quality reasoning
  "free/gemini-3.8-flash", // 2.2s - Fast & reliable
  "free/minimax-m3.1-flash", // 4.0s - Solid persona
  "free/glm-5.3-flashx", // 4.5s - Good fallback
  "free/muse-spark-1.3", // 2.8s - Good fallback
];
const apinexRotator = new Rotator(API_KEYS, modelsList, "APINEX");
export const ApiNexBond = async ({
  chatMessages,
  retry = 0,
  instructionString = instructions,
  isJson = true,
  model,
}: {
  chatMessages: ChatMessageType[];
  retry?: number;
  instructionString?: string;
  isJson?: boolean;
  model?: string;
}): Promise<{
  success: boolean;
  content: {
    cmd: string;
    msg: string;
    workingon: string;
  };
  statusCode: number;
}> => {
  const currentKey = apinexRotator.getNextKey();
  const currentModel = model || apinexRotator.getModel();
  console.log("Callind model: ", model, currentModel);
  const MessageToAI = [
    {
      role: "system",
      content: instructionString,
    },
    ...chatMessages,
  ];
  const url = "https://api.apinex.bond/v1/chat/completions";
  try {
    const response = await axios.post(
      url,
      {
        model: currentModel,
        messages: MessageToAI,
        temperature: 0.5,
        ...(isJson && {
          response_format: {
            type: "json_object",
          },
        }),
      },
      {
        headers: {
          Authorization: `Bearer ${currentKey}`,
          "Content-Type": "application/json",
        },
      },
    );

    const messageContent = response.data.choices[0].message.content;
    let parsedContent;
    if (isJson) {
      try {
        parsedContent = extractJSON(messageContent);
      } catch {
        parsedContent = null;
      }
      if (!parsedContent || typeof parsedContent !== "object") {
        parsedContent = {
          cmd: "",
          msg: messageContent,
          workingon: "",
        };
      }
    } else {
      parsedContent = messageContent;
    }
    return {
      content: parsedContent,
      success: true,
      statusCode: response.status,
    };
  } catch (error: any) {
    if (retry >= apinexRotator.totalKeys || error.response?.status === 503) {
      const nextModel = apinexRotator.shiftModelNext();
      console.warn(
        `[APINEX] All keys rate-limited or 503. Shifting model to: ${nextModel}`,
      );
      return ApiNexBond({ chatMessages, instructionString, isJson, retry: 0 });
    }

    if (error.response?.status === 429) {
      console.warn("[APINEX] Key hit 429, trying next key...");
      return ApiNexBond({
        chatMessages,
        instructionString,
        isJson,
        retry: retry + 1,
      });
    }

    console.error("[API-NEX BOND] API CALL FAILED");
    console.error("[API-NEX BOND] ERROR: ", error.message);
    return {
      success: false,
      content: {
        cmd: "",
        msg: error.message,
        workingon: "",
      },
      statusCode: error.response?.status || 500,
    };
  }
};

const run = async () => {
  const tempChat: ChatMessageType[] = [
    { role: "user", content: "What are you doing for living?" },
  ];
  const testList: {
    model: string;
    keyUsed: string;
    success: boolean;
    status: number;
    timeMs: number;
    responseMsg: string;
  }[] = [];

  console.log(`\n======================================================`);
  console.log(
    ` Starting Apinex Multi-Key Test (${modelsList.length} Models, 2 Keys Rotating)`,
  );
  console.log(`======================================================\n`);

  for (let i = 0; i < modelsList.length; i++) {
    const model = modelsList[i];
    const keyIndex = i % 2; // Alternates between 0 and 1
    const keyLabel = `Key #${keyIndex + 1}`;

    console.log(
      `[${i + 1}/${modelsList.length}] Testing: "${model}" with ${keyLabel}...`,
    );
    const startTime = Date.now();

    const res = await ApiNexBond({
      chatMessages: tempChat,
    });
    const elapsed = Date.now() - startTime;

    testList.push({
      model,
      keyUsed: keyLabel,
      success: res.success,
      status: res.statusCode,
      timeMs: elapsed,
      responseMsg: res.content.msg
        ? res.content.msg.slice(0, 50) + "..."
        : "No msg",
    });

    console.log(
      res.success
        ? `  -> SUCCESS (${res.statusCode}) in ${elapsed}ms`
        : `  -> FAILED (${res.statusCode}): ${res.content.msg?.slice(0, 60)}`,
    );

    // Reduced to 3.0s delay between requests to stress test speed with 2 keys
    if (i < modelsList.length - 1) {
      console.log(`  Waiting 3.0s between requests...\n`);
      await sleep(3000);
    }
  }

  console.log(`\n================ FINAL RESULTS SUMMARY ================`);
  console.table(testList);
};
// run();
