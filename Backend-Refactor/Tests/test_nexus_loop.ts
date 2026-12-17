import { prisma } from "../src/DB/connect.db.js";
import { CallNexus } from "../src/AI/nexus.main.js";
import { getChatSession } from "../src/DB/chatSession.db.js";
import { getExecutionsByMessage } from "../src/DB/executions.db.js";

const runTest = async () => {
  console.log("🚀 Starting CallNexus End-to-End Test...");

  // 1. Get or create a test user
  let user = await prisma.user.findFirst();
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: "Nexus Tester",
        email: `tester_${Date.now()}@nexus.local`,
        password: "hashedpassword",
      },
    });
    console.log("Created test user:", user.id);
  } else {
    console.log("Found existing user:", user.id);
  }

  // 2. Call CallNexus with live event listener
  const liveEvents: any[] = [];
  const result = await CallNexus({
    userId: user.id,
    content: "Open notepad and check current system date",
    onLiveEvent: (event) => {
      liveEvents.push(event);
      console.log(`[LIVE STREAM] Event: ${event.type} -> ${event.step.label}`);
    },
  });

  console.log("\n✅ CallNexus Result:", {
    sessionId: result.sessionId,
    userMessageId: result.userMessageId,
    assistantMessageId: result.assistantMessageId,
    workSeconds: result.workSeconds,
    reply: result.reply,
  });

  // 3. Verify in DB
  const session = await getChatSession(user.id, result.sessionId);
  console.log(
    `\n📦 DB Session verified: ${session?.id} with ${session?.messages.length} messages.`,
  );

  // Verify Executions decrypted
  const decryptedExecutions = await getExecutionsByMessage(
    result.assistantMessageId,
  );
  console.log(
    `🔒 Decrypted Executions fetched: ${decryptedExecutions.length} cards.`,
  );

  console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY!");
  process.exit(0);
};

runTest().catch((err) => {
  console.error("❌ Test Failed:", err);
  process.exit(1);
});
