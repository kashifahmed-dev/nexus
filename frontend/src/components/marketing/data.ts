import {
  Cable,
  FileSearch,
  LockKeyhole,
  Monitor,
  ScanEye,
  Terminal,
  WandSparkles,
} from "lucide-react";

export const SUPPORTED_CLIENTS = ["Claude", "Cursor", "Antigravity"] as const;

export const capabilities = [
  {
    icon: Terminal,
    eyebrow: "01 / EXECUTE",
    title: "Get things done from chat.",
    description:
      "Ask Nexus to run a PowerShell command or open a desktop app on your paired Windows PC. Follow the execution as it happens.",
  },
  {
    icon: FileSearch,
    eyebrow: "02 / FIND",
    title: "Find what you need.",
    description:
      "Search for files, folders, or installed apps by name, then move straight from a result to the next step.",
  },
  {
    icon: ScanEye,
    eyebrow: "03 / UNDERSTAND",
    title: "Bring your screen into context.",
    description:
      "Capture a screenshot or ask for system details, so your assistant can work with what is actually on your PC.",
  },
];

export const setupSteps = [
  {
    number: "01",
    title: "Install the companion",
    description: "Run the Nexus companion on the Windows PC you want to reach.",
    icon: Monitor,
  },
  {
    number: "02",
    title: "Pair your device",
    description:
      "Sign in, pair the companion to your account, and choose a device PIN.",
    icon: LockKeyhole,
  },
  {
    number: "03",
    title: "Connect your AI",
    description: "Add Nexus MCP to the AI client you already use.",
    icon: Cable,
  },
  {
    number: "04",
    title: "Ask. Watch. Done.",
    description:
      "Give your AI a task and follow its actions and results in the same conversation.",
    icon: WandSparkles,
  },
];
