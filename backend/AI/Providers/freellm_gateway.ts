import { instructions } from "../instructions/main.Instructions.js";
import { ChatMessageType } from "../Types.js";
import { FREELLM_URL, FREELLM_APIKEY, initializeKeys } from "../../EnvVariables.js";
import { extractJSON } from "../Parsers.js";

await initializeKeys();

export const freeLLMGatewayCall = async ({
  chatMessages,
  instructionString = instructions,
  isJson = true,
  model = "auto",
}: {
  chatMessages: ChatMessageType[];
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
  statusCode?: number;
}> => {
  if (!FREELLM_URL || !FREELLM_APIKEY) {
    console.warn("[FREELLM GATEWAY] FREELLM_URL or FREELLM_APIKEY is not set.");
    return {
      success: false,
      content: { cmd: "", msg: "Gateway configuration missing", workingon: "" },
    };
  }

  const messages = [
    {
      role: "system",
      content: instructionString,
    },
    ...chatMessages,
  ];

  try {
    const response = await fetch(FREELLM_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FREELLM_APIKEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.5,
        ...(isJson && {
          response_format: {
            type: "json_object",
          },
        }),
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[FREELLM GATEWAY] HTTP ${response.status} Error:`, errText);
      return {
        success: false,
        content: { cmd: "", msg: `Gateway HTTP Error: ${response.status}`, workingon: "" },
        statusCode: response.status,
      };
    }

    const data: any = await response.json();
    const messageContent = data.choices?.[0]?.message?.content || "";

    let parsedContent: any;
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
      parsedContent = {
        cmd: "",
        msg: messageContent,
        workingon: "",
      };
    }

    return {
      success: true,
      content: parsedContent,
      statusCode: response.status,
    };
  } catch (error: any) {
    console.error("[FREELLM GATEWAY] Request Error:", error?.message || error);
    return {
      success: false,
      content: { cmd: "", msg: error?.message || "Gateway request failed", workingon: "" },
    };
  }
};
