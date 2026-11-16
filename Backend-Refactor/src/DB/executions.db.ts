import { WorkingOnStore } from "../AI/stores/workingonStore.store.js";
import { decryptUrl, encryptUrl } from "../utils/crypto.js";
import { prisma } from "./connect.db.js";

/**
 *
 * Store the Execution Step from workingonstore
 */
export const saveExecutions = async (messageId: string, runId: string) => {
  const step_work = WorkingOnStore.getSteps(runId);
  if (!step_work || step_work.length === 0) {
    WorkingOnStore.deleteRun(runId);
    return { success: true, count: 0 };
  }
  const records = step_work.map((step, index) => {
    let encryptedMedia: string | null = null;
    let display = step.display;

    //  Media URL Encryption:
    if (step.display?.kind === "media" && step.display.imageUrl) {
      encryptedMedia = encryptUrl(step.display.imageUrl);
      display = {
        ...step.display,
        imageUrl: "[ENCRYPTED]", // Plain URL hide kar diya
      };
    }

    return {
      messageId,
      steps: index + 1, // Step 1, 2, 3...
      toolName: step.toolName,
      status: step.status === "success" ? "completed" : "failed",
      summary: step.label,
      durationMs: step.durationMs ?? 0,
      display: display,
      encryptedMedia,
    };
  });
  await prisma.execution.createMany({
    data: records,
  });
  WorkingOnStore.deleteRun(runId);
  return { success: true, count: records.length };
};
export const getExecutionsByMessage = async (messageId: string) => {
  const executions = await prisma.execution.findMany({
    where: { messageId },
    orderBy: { steps: "asc" },
  });

  // 🔓 Frontend ko bhejne se pehle Decrypt karo:
  return executions.map((exec) => {
    if (
      exec.encryptedMedia &&
      exec.display &&
      typeof exec.display === "object"
    ) {
      const display = exec.display as any;
      if (display.kind === "media") {
        display.imageUrl = decryptUrl(exec.encryptedMedia);
      }
    }
    return exec;
  });
};
