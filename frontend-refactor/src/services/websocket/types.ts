import { WorkingOnDisplay } from "@/components/Types/AIMsgBoxTypes";

export type PipelineStage =
  | "received"
  | "device_check"
  | "thinking"
  | "executing"
  | "persisting"
  | "completed"
  | "aborted";

export type WSWorkingOnStep = {
  stepId: string;
  toolName: string;
  label: string;
  status: "running" | "success" | "error" | "denied";
  display?: WorkingOnDisplay;
  durationMs?: number;
};

export type WSInboundEvent =
  | { type: "device_paired"; deviceId: string; deviceName: string }
  | {
      type: "device_list";
      devices: Array<{
        id: string;
        deviceName: string;
        online: boolean;
        service: boolean;
        ipAddress?: string;
      }>;
    }
  | {
      type: "device_status";
      device: {
        id: string;
        deviceName: string;
        ipAddress?: string;
        userId?: string;
        isService?: boolean;
      };
      online: boolean;
      service?: boolean;
      status?: "online" | "offline" | "reconnecting";
    }
  | { type: "device_removed"; deviceId: string }
  | {
      type: "ai_data";
      sessionId: string;
      stage: PipelineStage;
      stageMessage?: string;
      data?: {
        workingon?: string;
        executions?: WSWorkingOnStep[];
      };
    }
  | {
      type: "ai_done";
      sessionId: string;
      stage: "completed" | "aborted";
      reply: string;
      workSeconds: number;
      isAborted?: boolean;
      executions?: WSWorkingOnStep[];
    }
  | {
      type: "session_state";
      sessionId: string;
      isRunning: boolean;
      stage?: PipelineStage;
      data?: {
        workingon?: string;
        executions?: WSWorkingOnStep[];
        userMessage?: string;
      };
    }
  | { type: "stoped_response"; sessionId: string }
  | {
      type: "new_user_message";
      sessionId: string;
      message: {
        role: "user";
        content: string;
        timestamp: string;
      };
    }
  | { type: "cmd_chunk"; taskId: string; chunk: string }
  | {
      type: "task_finished" | "daemon_stopped";
      taskId: string;
      exitCode: number;
      terminalOutput: string;
    }
  | { type: "task_promoted"; taskId: string; pid: number; cmd: string }
  | { type: "pong" };

export type WSOutboundPayload =
  | { type: "auth"; token: string }
  | { type: "ping" }
  | { type: "get_devices" }
  | {
      type: "chat_send";
      content: string;
      deviceId?: string;
      sessionId?: string;
      model?: {
        provider?: string;
        name?: string;
        isLiveModel?: boolean;
      };
    }
  | { type: "stop_ai"; sessionId: string }
  | { type: "sync_session"; sessionId: string };

export type EventCallback<T = unknown> = (data: T) => void;
