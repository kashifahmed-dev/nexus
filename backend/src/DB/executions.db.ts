import { WorkingOnStore } from "../stores/workingonStore.store.js";
import { prisma } from "./connect.db.js";

/**
 * Store the Execution Step from WorkingOnStore into Postgres.
 */
export const saveExecutions = async (messageId: string, runId: string) => {
  const step_work = WorkingOnStore.getSteps(runId);
  if (!step_work || step_work.length === 0) {
    WorkingOnStore.deleteRun(runId);
    return { success: true, count: 0 };
  }

  const records = step_work.map((step, index) => {
    const isMedia = step.display?.kind === "media";
    return {
      messageId,
      steps: index + 1,
      toolName: step.toolName,
      status: step.status === "success" ? "completed" : "failed",
      summary: step.label,
      durationMs: step.durationMs ?? 0,
      display: step.display,
      imageId: isMedia ? (step.display as any).imageId ?? null : null,
      imageSummary: isMedia ? (step.display as any).summary ?? null : null,
    };
  });

  await prisma.execution.createMany({
    data: records,
  });
  WorkingOnStore.deleteRun(runId);
  return { success: true, count: records.length };
};

export const getExecutionsByMessage = async (messageId: string) => {
  return prisma.execution.findMany({
    where: { messageId },
    orderBy: { steps: "asc" },
    include: {
      image: {
        select: {
          isDeleted: true,
        },
      },
    },
  });
};
