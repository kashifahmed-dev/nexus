export type WorkingOnStepStatus = "running" | "success" | "error" | "denied";

// Discriminated Union: Zero `any`, full TypeScript autocomplete!
export type WorkingOnDisplay =
  | {
      kind: "terminal";
      command: string;
      output?: string;
      exitCode?: number;
      truncated?: boolean;
    }
  | {
      kind: "sources";
      query?: string;
      items: Array<{ title: string; url: string; snippet?: string }>;
    }
  | {
      kind: "media";
      imageId?: string;
      deviceId?: string;
      caption?: string;
      summary?: string;
    }
  | {
      kind: "tool"; // Universal fallback for 80% tools (launch_app, search, etc.)
      toolName: string;
      summary: string;
      details?: Record<string, string | number | boolean>;
    };

export interface WorkingOnStep {
  stepId: string;
  toolName: string; // Logging/analytics ke liye
  label: string; // Spinner text, e.g. "Running command", "Launching Notepad"
  status: WorkingOnStepStatus;
  display?: WorkingOnDisplay; // Sanitized & strict-typed UI/DB payload
  durationMs?: number;
}

export interface WorkingOnLiveEvent {
  type: "step_start" | "step_end";
  runId: string;
  step: WorkingOnStep;
}

export interface RunSession {
  runId: string;
  userMessage: string;
  userId?: string;
  deviceId?: string;
  startedAt: number;
  steps: WorkingOnStep[];
}

type LivePushFn = (event: WorkingOnLiveEvent) => void;

/**
 * ### In-memory repository tracking live execution steps per runId.
 * Used for live WebSocket broadcasting and post-run DB persistence.
 */
export class WorkingOnStore {
  private static runs = new Map<string, RunSession>();
  private static listeners = new Map<string, LivePushFn>();

  /**
   * Initializes a new run session. Optiona\lly attaches a live listener (e.g. WebSocket emitter).
   */
  static initRun(
    runId: string,
    configOrMessage:
      | string
      | { userMessage: string; userId?: string; deviceId?: string },
    onLivePush?: LivePushFn,
  ): void {
    const config =
      typeof configOrMessage === "string"
        ? { userMessage: configOrMessage }
        : configOrMessage;

    this.runs.set(runId, {
      runId,
      userMessage: config.userMessage,
      userId: config.userId,
      deviceId: config.deviceId,
      startedAt: Date.now(),
      steps: [],
    });
    if (onLivePush) {
      this.listeners.set(runId, onLivePush);
    }
  }

  /**
   * Retrieves an active run session by its runId (including userId & deviceId context).
   */
  static getRun(runId: string): RunSession | undefined {
    return this.runs.get(runId);
  }

  /**
   * Records a step in "running" state before tool execution starts.
   */
  static startStep(runId: string, step: Omit<WorkingOnStep, "status">): void {
    const entry: WorkingOnStep = { ...step, status: "running" };
    let session = this.runs.get(runId);

    if (!session) {
      session = { runId, userMessage: "", startedAt: Date.now(), steps: [] };
      this.runs.set(runId, session);
    }

    const list = session?.steps ?? [];
    list.push(entry);
    this.runs.set(runId, session);

    this.listeners.get(runId)?.({
      type: "step_start",
      runId,
      step: entry,
    });
  }

  /**
   * Updates an existing step when tool execution completes or fails.
   */
  static finishStep(
    runId: string,
    stepId: string,
    patch: Partial<Omit<WorkingOnStep, "stepId" | "toolName">>,
  ): void {
    const list = this.runs.get(runId)?.steps;
    const target = list?.find((s) => s.stepId === stepId);
    if (!target) return;

    Object.assign(target, patch);

    this.listeners.get(runId)?.({
      type: "step_end",
      runId,
      step: target,
    });
  }

  /**
   * Returns all recorded steps for the runId to save in the database.
   */
  static getSteps(runId: string): WorkingOnStep[] {
    return this.runs.get(runId)?.steps ?? [];
  }

  /**
   * Cleans up memory when the run finishes. Always call this inside a **finally block** .
   */
  static deleteRun(runId: string): void {
    this.runs.delete(runId);
    this.listeners.delete(runId);
  }
}
