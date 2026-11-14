import { WorkingOnStore } from "../AI/stores/workingonStore.store.js";
import { encryptUrl } from "../utils/crypto.js";

/**
 *
 * Store the Execution Step from workingonstore
 */
const saveExecutions = async (
  messageId: string,
  mediaUrl: string,
  runId: string,
) => {
  const step_work = WorkingOnStore.getSteps(runId);
  if (!step_work || step_work.length === 0) {
    WorkingOnStore.deleteRun(runId);
    return { success: true, count: 0 };
  }
  const encryptedUrl: string = encryptUrl(mediaUrl);
};
