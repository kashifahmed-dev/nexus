"use client";

import AIMsgBox from "@/components/chat/AIMsgBox";
import ChatUI from "@/components/chat/ChatUI";

const TEST_MARKDOWN = `# Hello! I am **Nexus**
How can I help you today? Here is a quick test of all Markdown elements:

## 1. Text Formatting & Links
You can write **bold text**, *italic text*, ~~strikethrough~~, and \`inline code\`. Here is a [sample link](https://nextjs.org).

## 2. Lists & Tasks
* **Unordered item 1:** Fast responses
* **Unordered item 2:** Clean formatting
  * Nested bullet point

1. First ordered step
2. Second ordered step

- [x] Connect WebSocket
- [ ] Test database query

## 3. Code Block
\`\`\`typescript
export async function getDeviceStatus(id: string) {
  const active = true;
  return { id, status: active ? "online" : "offline" };
}
\`\`\`

## 4. Table & Blockquote

| Feature | Status | Notes |
| :--- | :---: | ---: |
| Markdown | Ready | Supports GFM |
| Tailwind | Active | Custom \`brand\` theme |

> **Note:** Make sure \`remark-gfm\` is enabled in \`AIMsgBox\` so the table and task list render properly!
`;
const NORMAL_RESPONSE = "Hello i am Nexus Your personal AI Desktop Assistant";
export default function ChatPage() {
  return (
    <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
      <AIMsgBox textMsg={TEST_MARKDOWN} />
    </main>
  );
}
