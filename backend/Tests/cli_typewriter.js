import readline from "node:readline";
import { exec } from "node:child_process";
import os from "node:os";

// 🎨 NEXUS Purple + Antigravity TUI Palette
const P_DARK = "\x1b[38;2;92;45;145m";
const P_MAIN = "\x1b[38;2;157;78;221m";
const P_GLOW = "\x1b[38;2;199;125;255m";
const CYAN = "\x1b[38;2;0;229;255m";
const GREEN = "\x1b[38;2;57;255;20m";
const AMBER = "\x1b[38;2;255;193;7m";
const DIM = "\x1b[38;2;130;130;150m";
const WHITE = "\x1b[1;38;2;255;255;255m";
const BG_BAR = "\x1b[48;2;32;18;54m";
const RESET = "\x1b[0m";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

// ⚡ Flicker-Free Line Renderer
function renderLine(text) {
  process.stdout.cursorTo(0);
  process.stdout.clearLine(1);
  process.stdout.write(text);
}

// 📏 Dynamic Width Divider (Never wraps in Windows Terminal!)
function getDivider(char = "─", max = 76) {
  const cols = process.stdout.columns || 80;
  const width = Math.min(cols - 4, max);
  return char.repeat(Math.max(20, width));
}

// 🖥️ Antigravity-Style Header with NEXUS PC AI Branding
function printHeader() {
  console.clear();
  const cwd = process.cwd();
  const host = `${os.userInfo().username}@${os.hostname()}`;

  console.log("");
  console.log(
    `  ${P_GLOW}●${P_MAIN}╗  ${P_GLOW}●${RESET}   ${WHITE}NEXUS PC AI${RESET} ${DIM}v2.6.0${RESET}  ${P_MAIN}│${RESET}  ${DIM}The new ERA PC Assistant${RESET}`,
  );
  console.log(
    `  ${P_MAIN}║ ╲ ║${RESET}   ${DIM}Host:${RESET} ${CYAN}${host}${RESET}  ${P_MAIN}│${RESET}  ${DIM}Dir:${RESET} ${WHITE}${cwd}${RESET}`,
  );
  console.log(
    `  ${P_GLOW}●${P_MAIN}  ╲${P_GLOW}●${RESET}   ${DIM}Tools:${RESET} ${GREEN}shell, sys_monitor, process_ctrl, fs_agent${RESET}`,
  );
  console.log(`  ${P_DARK}${getDivider("─")}${RESET}`);
  console.log(
    `  ${DIM}Tips: Type a natural command (e.g. "check my pc specs", "list files")${RESET}`,
  );
  console.log(
    `  ${DIM}      or use slash commands: ${P_GLOW}/sys${DIM}, ${P_GLOW}/agents${DIM}, ${P_GLOW}/clear${DIM}, ${P_GLOW}/exit${RESET}\n`,
  );
}

// 🛠️ Animated Agent Thinking & Tool Call Card (Zero Line-Wrap)
async function runAgentTask(
  thought,
  toolName,
  commandToRun,
  customOutput = null,
) {
  process.stdout.write("\x1b[?25l");

  // 1. Orchestrator Thinking Spinner
  for (let i = 0; i < 12; i++) {
    const frame = SPINNER[i % SPINNER.length];
    renderLine(`  ${P_GLOW}${frame}${RESET}  ${DIM}${thought}...${RESET}`);
    await sleep(55);
  }
  renderLine(`  ${GREEN}✔${RESET}  ${WHITE}${thought}${RESET}\n`);

  // 2. Clean Antigravity-Style Tool Call Card (Responsive width)
  const lineLen = getDivider("─", 72);
  console.log(
    `  ${P_DARK}╭─ 🔧 Tool: ${CYAN}${toolName}${P_DARK} ${lineLen.slice(toolName.length + 12)}${RESET}`,
  );
  console.log(
    `  ${P_DARK}│${RESET}  ${AMBER}$${RESET} ${WHITE}${commandToRun}${RESET}`,
  );
  console.log(`  ${P_DARK}╰${lineLen}${RESET}`);

  // 3. Print Custom Telemetry or Execute Real PC Command
  if (customOutput) {
    customOutput.forEach((line) =>
      console.log(`    ${P_MAIN}│${RESET} ${line}`),
    );
    console.log("");
    process.stdout.write("\x1b[?25h");
    return;
  }

  return new Promise((resolve) => {
    exec(commandToRun, { maxBuffer: 1024 * 500 }, (error, stdout, stderr) => {
      const output = (stdout || stderr || error?.message || "Done.").trim();
      const allLines = output.split("\n");
      const lines = allLines.slice(0, 12);

      lines.forEach((line) => {
        console.log(`    ${P_MAIN}│${RESET} ${line.trimEnd().slice(0, 74)}`);
      });
      if (allLines.length > 12) {
        console.log(
          `    ${DIM}│ ... (${allLines.length - 12} more lines)${RESET}`,
        );
      }
      console.log("");
      process.stdout.write("\x1b[?25h");
      resolve();
    });
  });
}

// 🤖 Intent Router
async function handleInput(rawInput) {
  const input = rawInput.trim();
  if (!input) return;

  const lower = input.toLowerCase();

  if (lower === "/exit" || lower === "exit" || lower === "quit") {
    console.log(
      `\n  ${P_GLOW}Shutting down NEXUS PC AI... Goodbye Kashif 👋${RESET}\n`,
    );
    process.exit(0);
  }

  if (lower === "/clear") {
    printHeader();
    return;
  }

  if (lower === "/agents") {
    console.log(`\n  ${P_MAIN}Active Subagents (Swarm Mode):${RESET}`);
    console.log(
      `   ${GREEN}●${RESET} ${WHITE}orchestrator-core${RESET}   ${DIM}[IDLE]   Ready for PC automation${RESET}`,
    );
    console.log(
      `   ${CYAN}●${RESET} ${WHITE}shell-executor${RESET}      ${DIM}[ACTIVE] Bound to ${os.platform()} terminal${RESET}`,
    );
    console.log(
      `   ${P_GLOW}●${RESET} ${WHITE}sys-telemetry${RESET}       ${DIM}[ACTIVE] Monitoring CPU & RAM${RESET}\n`,
    );
    return;
  }

  if (
    lower === "/sys" ||
    lower.includes("spec") ||
    lower.includes("system") ||
    lower.includes("ram") ||
    lower.includes("cpu")
  ) {
    const freeMem = (os.freemem() / 1024 ** 3).toFixed(2);
    const totalMem = (os.totalmem() / 1024 ** 3).toFixed(2);
    const usedMem = (totalMem - freeMem).toFixed(2);
    const cpus = os.cpus();
    const cpuModel = cpus[0]?.model?.trim() || "Unknown CPU";
    const coreCount = cpus.length;
    const uptimeHrs = (os.uptime() / 3600).toFixed(1);

    await runAgentTask(
      "Inspecting local PC hardware & memory telemetry",
      "sys_telemetry.read",
      "os.cpus() && os.totalmem() && os.freemem()",
      [
        `${DIM}OS:${RESET}      ${WHITE}${os.type()} ${os.release()} (${os.arch()})${RESET}`,
        `${DIM}CPU:${RESET}     ${CYAN}${cpuModel}${RESET} ${DIM}(${coreCount} Cores)${RESET}`,
        `${DIM}Memory:${RESET}  ${GREEN}${freeMem} GB free${RESET} ${DIM}/ ${totalMem} GB total (${usedMem} GB used)${RESET}`,
        `${DIM}Uptime:${RESET}  ${WHITE}${uptimeHrs} hours${RESET}`,
      ],
    );
    return;
  }

  if (
    lower.includes("file") ||
    lower.includes("dir") ||
    lower.includes("folder") ||
    lower === "ls"
  ) {
    const cmd = process.platform === "win32" ? "dir /b" : "ls -la";
    await runAgentTask(
      "Scanning current workspace directory",
      "fs_agent.list",
      cmd,
    );
    return;
  }

  if (
    lower.includes("ip") ||
    lower.includes("network") ||
    lower.includes("wifi")
  ) {
    const cmd =
      process.platform === "win32"
        ? "ipconfig | findstr IPv4"
        : "ifconfig || ip a";
    await runAgentTask(
      "Querying network interfaces & local IP",
      "net_diag",
      cmd,
    );
    return;
  }

  if (input.startsWith("!")) {
    const rawCmd = input.slice(1).trim();
    await runAgentTask(
      "Executing direct terminal command on host PC",
      "shell.exec",
      rawCmd,
    );
    return;
  }

  await runAgentTask(
    `Analyzing request: "${input}"`,
    "nexus_planner",
    `echo Tip: Try "/sys", "list files", "check ip", or run any real command with "!<command>"`,
  );
}

// 🚀 Start Interactive TUI Loop
async function startNexusCLI() {
  printHeader();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `  ${P_GLOW}❯${RESET} `,
  });

  console.log(
    `  ${BG_BAR} ${P_GLOW}NEXUS-AGENT${RESET}${BG_BAR}  Mode: ${GREEN}Auto-Approve${RESET}${BG_BAR}  │  Prefix ${AMBER}!${RESET}${BG_BAR} to run any raw PC command ${RESET}\n`,
  );
  rl.prompt();

  rl.on("line", async (line) => {
    rl.pause();
    await handleInput(line);
    rl.resume();
    rl.prompt();
  });

  rl.on("SIGINT", () => {
    process.stdout.write(
      `\x1b[?25h\n  ${P_GLOW}NEXUS session terminated.${RESET}\n`,
    );
    process.exit(0);
  });
}

await startNexusCLI();
