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
      imageUrl: string;
      caption?: string;
    }
  | {
      kind: "info"; // Universal fallback for 80% tools (launch_app, search, etc.)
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
type LivePushFn = (event: WorkingOnLiveEvent) => void;

/**
 * ### In-memory repository tracking live execution steps per runId.
 * Used for live WebSocket broadcasting and post-run DB persistence.
 */
export class WorkingOnStore {
  private static runs = new Map<string, WorkingOnStep[]>();
  private static listeners = new Map<string, LivePushFn>();

  /**
   * Initializes a new run session. Optionally attaches a live listener (e.g. WebSocket emitter).
   */
  static initRun(runId: string, onLivePush?: LivePushFn): void {
    this.runs.set(runId, []);
    if (onLivePush) {
      this.listeners.set(runId, onLivePush);
    }
  }

  /**
   * Records a step in "running" state before tool execution starts.
   */
  static startStep(runId: string, step: Omit<WorkingOnStep, "status">): void {
    const entry: WorkingOnStep = { ...step, status: "running" };
    const list = this.runs.get(runId) ?? [];
    list.push(entry);
    this.runs.set(runId, list);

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
    const list = this.runs.get(runId);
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
    return this.runs.get(runId) ?? [];
  }

  /**
   * Cleans up memory when the run finishes. Always call this inside a **finally block** .
   */
  static deleteRun(runId: string): void {
    this.runs.delete(runId);
    this.listeners.delete(runId);
  }
}
