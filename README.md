# Nexus v4.0.0

**Nexus v4.0.0** is an autonomous desktop agent that connects cloud AI models and MCP clients with your local Windows PC over a secure, low-latency WebSocket bridge. Control files, terminals, processes, screenshots, and apps from a web dashboard or directly from your favorite MCP client — while keeping device access locked behind pairing codes, hashed device tokens, and a sudo PIN.

> ### ⚡ Quick Start — No Manual Setup Required
>
> Want to start using Nexus right away without deploying your own servers?
>
> Visit **[https://nexuspcai.vercel.app](https://nexuspcai.vercel.app)** and follow:
>
> **`Login`** → **`MCP`** → **`Copy URL / Config`** → **`Add to your MCP Client`**
>
> \*Note: Currently supports MCP clients using standard URL / Bearer token authentication (no OAuth). **OAuth support is currently in active development.\***

> Looking for deep architectural notes and milestone tracking? See **[`backend/ARCHITECTURE_ROADMAP.md`](./backend/ARCHITECTURE_ROADMAP.md)**.

---

## MCP Integration (ChatGPT, Claude, Cursor, Antigravity & More)

Nexus v4.0.0 exposes a built-in **MCP (Model Context Protocol)** endpoint so you can connect directly from **ChatGPT** or any other MCP client that supports standard token/URL authentication (non-OAuth):

- **Simple setup:** Open the **MCP** tab in your Nexus dashboard, copy either the **MCP URL** (`/mcp?token=...`) or the **JSON Config** (URL or `Authorization: Bearer <token>`), and add it to your client.
- **Run commands from your client side:** Trigger Nexus desktop tools directly from your preferred AI assistant or IDE without switching windows.
- **Privacy-first & offline image storage:** Your data stays between your paired device and your client — no third-party cloud image hosting is required. Image and screenshot files are handled and stored **offline on your local machine**, minimizing data exposure and preventing leaks.
- **Authentication notice:** Only standard (non-OAuth) MCP clients are supported right now. **OAuth authentication is currently in development** and will arrive in a future release.

---

## Real-World Workflows & Case Studies

Because Nexus exposes full ConPTY terminal control, file operations, and process management over a single MCP endpoint, any MCP-compatible client can treat your local machine—or an isolated VM—as an autonomous workstation.

### 1. Voice-Driven Multi-Agent CLI Orchestration

Instead of manually managing multiple terminal windows, Nexus lets a conversational AI act as a **supervisor agent** over local CLI coding tools:

- **Voice Supervisor:** Connect ChatGPT (Live Mode) to Nexus via MCP to issue high-level engineering goals hands-free.
- **Parallel Worker Spawning:** The supervisor uses Nexus's ConPTY terminal tools to launch and prompt multiple autonomous CLI workers simultaneously (e.g., orchestrating `antigravity` alongside 4–5 parallel `opencode` worker sessions).
- **Automated Task Delegation:** Each terminal session runs independently on your machine while Nexus streams outputs back to the supervisor for review and follow-up commands.

### 2. Sandboxed AI Workstation (Isolated VM Control)

For complex, long-running, or experimental builds where full autonomy is needed without risking your host OS:

- **Dedicated VM Pairing:** Install the Nexus Windows Companion inside a virtual machine and pair it as a separate device.
- **Autonomous Execution:** Connect high-reasoning models (such as Gemini) to the VM's MCP endpoint so the AI can install dependencies, run test suites, debug builds, and manage files in a safe, isolated environment.

### 3. Cross-Client IDE & Web Continuity

- **Unified Tool Layer:** Because Nexus runs as a persistent background `.NET` service, your local environment isn't locked to a single editor. You can start scaffolding a project from a web client, inspect running processes from an IDE (such as VS Code / Codex or Cursor), and pick up the exact same terminal state across tools.
- **Zero-Clipboard Prototyping:** Web interfaces and full-stack apps (including [kashifis.a.dev](https://a.dev)) can be scaffolded, built, and verified directly on disk without copying and pasting commands or code snippets between browser tabs and terminals.

## How It Works

```mermaid
flowchart LR
    UI["Web Frontend\n(Next.js 16 / Vercel)"]
    BE["Cloud Backend\n(Node.js + Express + WS / Render)"]
    DB[("PostgreSQL (Neon)\n+ Redis (Upstash)")]
    AI["AI Providers\n(Groq / Gemini / FreeLLM)"]
    PC["Windows Companion\n(.NET 10 + Electron)"]

    UI <-->|"HTTPS / WSS"| BE
    BE <--> DB
    BE <--> AI
    BE <-->|"WSS (Paired Device)"| PC
```

## Project Structure

| Folder                            | What's inside                                                                                               |
| :-------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| `backend/`                        | Active cloud API, WebSocket relay, Prisma 7 schema, MCP & AI tool orchestration                             |
| `frontend/`                       | Active Next.js 16 web app (dashboard, chat UI, device pairing & PIN flows)                                  |
| `LocalBE/Desktop/`                | Windows desktop app (`companion/` = .NET 10 agent, `nexus/` = Electron shell, `installer.iss` = Inno Setup) |
| `LocalBE/CLI/`                    | Standalone CLI companion scripts \| Still under development                                                 |
| `backend/ARCHITECTURE_ROADMAP.md` | Full architecture roadmap & verified milestones                                                             |
| `backend/NEXT_TASKS.md`           | Current engineering checklist                                                                               |
| `backend/STYLE_GUIDE.md`          | Backend coding conventions                                                                                  |

---

## Prerequisites

Install these before you start:

- **Node.js** `20+` and `npm`
- **Git**
- **.NET 10 SDK** _(only needed if you compile the Windows Companion yourself)_
- **Inno Setup 6 or 7** _(only needed if you want to build the `nexus-setup.exe` installer)_
- Free accounts for the cloud services below

---

## Step 1: Set Up External Services (All Have Free Tiers)

Create these first and keep their keys handy — you'll paste them into Render and your local `.env`.

| Service              | What it's used for                                                                                   | Where to get it                                                                                       |
| :------------------- | :--------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- |
| **Neon**             | PostgreSQL database (`DATABASE_URL`)                                                                 | [neon.tech](https://neon.tech) — create a project and copy the connection string                      |
| **Upstash**          | Redis for pairing codes, OTPs & sudo lockouts (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) | [upstash.com](https://upstash.com) — create a Redis DB and copy the REST URL & token                  |
| **Brevo**            | Sends OTP verification emails (`BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_OTP_TEMPLATE_ID`)       | [brevo.com](https://www.brevo.com) — verify a sender email, create an OTP template, grab your API key |
| **Groq**             | Fast LLM inference (`GROQ_API_KEY`)                                                                  | [console.groq.com](https://console.groq.com)                                                          |
| **Google AI Studio** | Gemini models (`GEMINI_API_KEY`)                                                                     | [aistudio.google.com](https://aistudio.google.com)                                                    |
| **FreeLLM**          | Optional/extra LLM gateway (`FREELLM_URL`, `FREELLM_APIKEY`)                                         | [freellmapi.co](https://freellmapi.co)                                                                |
| **EmailJS**          | Optional secondary email provider (`EMAILJS_*`)                                                      | [emailjs.com](https://www.emailjs.com)                                                                |

> **Heads up:** `backend/configs/env.config.ts` runs `EnvVarCheck()` on startup. Every key listed in the table below (except `TUNNEL_FE_URL`) must be present and non-empty, or the server will intentionally refuse to boot. Note: image files are stored **offline/locally** — no external image-hosting service is needed.

### Generate Your Secrets

Run this three times in a terminal (or PowerShell) to generate strong random values for `JWT_SECRET`, `MCP_JWT_SECRET`, and `PEPPER_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Step 2: Deploy Your Own Backend on Render

1. **Fork or push** this repo to your own GitHub account.
2. Go to [render.com](https://render.com) → **New +** → **Web Service** → connect your repo.
3. Configure the service settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:**
     ```bash
     npm install && npx prisma generate
     ```
   - **Start Command:**
     ```bash
     npm run server
     ```
     _(If you also want type-checking and tests to run before boot, use `npm run production-server` instead — note that tests hit your configured DB/Redis.)_
4. Go to **Environment** in Render and add every variable below:

| Variable                   | Example / Value               | Notes                                              |
| :------------------------- | :---------------------------- | :------------------------------------------------- |
| `PORT`                     | `3100`                        | Render also injects its own `PORT` automatically   |
| `NODE_ENV`                 | `production`                  |                                                    |
| `FE_URL`                   | `https://your-app.vercel.app` | Your deployed frontend URL (CORS)                  |
| `LOCAL_IP`                 | `http://localhost:3000`       | Local frontend origin for dev CORS                 |
| `TUNNEL_FE_URL`            | _(optional)_                  | Only key skipped by `EnvVarCheck()`                |
| `DATABASE_URL`             | `postgresql://...`            | From Neon                                          |
| `UPSTASH_REDIS_REST_URL`   | `https://...upstash.io`       | From Upstash                                       |
| `UPSTASH_REDIS_REST_TOKEN` | `...`                         | From Upstash                                       |
| `JWT_SECRET`               | `<random hex>`                | User session JWT secret                            |
| `MCP_JWT_SECRET`           | `<random hex>`                | MCP auth JWT secret                                |
| `PEPPER_SECRET`            | `<random hex>`                | Extra server-side secret for hashing device tokens |
| `SUDO_TTL_SECONDS`         | `300`                         | How long an unlocked sudo PIN stays valid          |
| `PIN_LOCK_SECONDS`         | `300`                         | Lockout duration after too many wrong PINs         |
| `MAX_PIN_ATTEMPTS`         | `4`                           | Max wrong PIN attempts before lockout              |
| `SUDO_REFRESH_THRESHOLD`   | `60`                          | Sliding refresh window (seconds)                   |
| `GROQ_API_KEY`             | `gsk_...`                     | From Groq                                          |
| `GEMINI_API_KEY`           | `AIza...`                     | From Google AI Studio                              |
| `FREELLM_URL`              | `https://...`                 | From FreeLLM                                       |
| `FREELLM_APIKEY`           | `...`                         | From FreeLLM                                       |
| `BREVO_API_KEY`            | `xkeysib-...`                 | From Brevo                                         |
| `BREVO_SENDER_EMAIL`       | `you@domain.com`              | Verified sender in Brevo                           |
| `BREVO_OTP_TEMPLATE_ID`    | `1`                           | Numeric template ID in Brevo                       |
| `EMAILJS_SERVICE_ID`       | `...`                         | Checked by `EnvVarCheck()`                         |
| `EMAILJS_PUBLIC_KEY`       | `...`                         | Checked by `EnvVarCheck()`                         |
| `EMAILJS_PRIVATE_KEY`      | `...`                         | Checked by `EnvVarCheck()`                         |
| `EMAILJS_OTP_TEMPLATE_ID`  | `...`                         | Checked by `EnvVarCheck()`                         |

5. Push the Prisma database schema to Neon from your machine (once):
   ```bash
   cd backend
   # Make sure DATABASE_URL is in backend/.env
   npx prisma db push
   ```
6. Click **Deploy** on Render and copy your live URL (e.g. `https://your-nexus-backend.onrender.com`).

> **Tip:** Render's free tier spins down after inactivity. The Windows Companion reconnects automatically, so wait ~30–50 seconds on the first request after idle.

---

## Step 3: Deploy Your Own Frontend (Vercel)

1. Go to [vercel.com](https://vercel.com) → **Add New…** → **Project** → import your repo.
2. Set:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Next.js` (auto-detected)
   - **Build Command:** `npm run build`
3. Add this environment variable:
   ```env
   NEXT_PUBLIC_BACKEND_URL=https://your-nexus-backend.onrender.com
   ```
   _(No trailing slash.)_
4. Click **Deploy**.
5. Copy your Vercel URL and update `FE_URL` in your Render backend environment variables, then redeploy Render so CORS allows your frontend.

---

## Step 4: Run Locally for Development

Open two terminals:

### Terminal 1 — Backend

```bash
cd backend
cp .env.example .env
# Fill in your real values in .env
npm install
npx prisma generate
npx prisma db push
npm run dev
```

The server starts with watch mode on `http://localhost:3100` (or the `PORT` in your `.env`).

Useful backend commands:

- `npm run type` — TypeScript check without emitting files
- `npm run test` — Run the test suite (`Tests/main.test.ts`)
- `npm run studio` — Open Prisma Studio to inspect your database

### Terminal 2 — Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:3100
```

Then run:

```bash
npm run dev
```

Open `http://localhost:3000`.

### One-Click Start in VS Code (`ran_all.json`)

Want to launch the **Backend**, **Frontend**, **Companion Service**, and **Electron App** all at once in VS Code?

1. Copy [`ran_all.json`](./ran_all.json) into `.vscode/tasks.json`:
   ```powershell
   New-Item -ItemType Directory -Force .vscode | Out-Null
   Copy-Item ran_all.json .vscode\tasks.json
   ```
2. Open the Command Palette with **`Ctrl + Shift + P`**
3. Run **`Tasks: Run Task`** → **`Run All`**

_(Individual tasks like `Backend`, `Frontend`, `Companion Service`, `Electron App`, and `Publish Nexus.Agent` are also available from the same menu.)_

---

## Step 5: Compile Your Own Nexus Windows Desktop App

The desktop app lives in `LocalBE/Desktop/`. It combines:

1. **Companion Agent** (`companion/`) — C# `.NET 10` (`net10.0-windows`) single-file executable (`nexus.exe`)
2. **Electron App** (`nexus/`) — Desktop UI wrapper
3. **Installer** (`installer.iss`) — Optional Inno Setup installer (`nexus-setup.exe`)

### 5.1 Point the Companion to Your Own Backend

By default, release builds connect to `wss://nexuspcai-backend.onrender.com` and debug/local builds connect to `ws://localhost:3100`.

You have two options:

- **Option A — Environment variable (no code changes):**  
  Set `NEXUS_BACKEND_URL` on Windows to your backend WebSocket URL (use `wss://` for Render, `ws://` for local):
  ```powershell
  setx NEXUS_BACKEND_URL "wss://your-nexus-backend.onrender.com"
  ```
- **Option B — Bake your URL into the compiled `.exe`:**  
  Open `LocalBE/Desktop/companion/services/WebSocket/WebSocketClientService.cs` and replace `wss://nexuspcai-backend.onrender.com` with your own `wss://...onrender.com` URL before building.

### 5.2 Install Dependencies for the Electron Wrapper

```powershell
cd LocalBE\Desktop\nexus
npm install
cd ..
```

### 5.3 Build the Production Desktop App & Installer (`LocalBE/Desktop/production/`)

_(Applies to the **Desktop app only** — `LocalBE/Desktop/`.)_

You can run the full production build either from PowerShell or directly as a VS Code task using [`compile.json`](./compile.json):

- **Option A — One-Click VS Code Task (`compile.json`):**
  1. Copy [`compile.json`](./compile.json) into `.vscode/tasks.json` (or merge its `tasks` array into your existing `.vscode/tasks.json` if you already copied `ran_all.json`):
     ```powershell
     New-Item -ItemType Directory -Force .vscode | Out-Null
     Copy-Item compile.json .vscode\tasks.json
     ```
  2. Open the Command Palette with **`Ctrl + Shift + P`**
  3. Run **`Tasks: Run Task`** → **`Compile Production Desktop App`**

- **Option B — PowerShell directly:**
  From `LocalBE/Desktop/`:
  ```powershell
  .\main.ps1
  ```

#### What the `main.ps1` pipeline produces

1. **`.\build_companion.ps1`** — compiles `companion/Nexus.Agent.csproj` (`net10.0-windows`, self-contained single-file `win-x64`) → **`LocalBE/Desktop/companion/dist/nexus.exe`** (packaged inside the installer as `resources\nexus-agent.exe`).
2. **`.\build_electron.ps1`** — cleans `nexus/build_output` & `nexus/.vite`, then runs `npm run package` → **`LocalBE/Desktop/nexus/build_output/nexus-win32-x64/`**.
3. **Inno Setup (`ISCC.exe .\installer.iss`)** — bundles the Electron app and `nexus-agent.exe` into your final production installer at **`LocalBE/Desktop/production/nexus-setup.exe`**.

> **Only want the compiled companion binary?** Run **`1. Build Companion (nexus.exe -> nexus-agent.exe)`** from `compile.json` (or `.\build_companion.ps1` in `LocalBE/Desktop/`).

> **Note:** If you haven't installed Inno Setup yet, install [Inno Setup 6](https://jrsoftware.org/isinfo.php) (all standard install paths are detected automatically by `main.ps1` and `compile.json`).

---

## Troubleshooting

- **Backend crashes immediately with `X not Present`:**  
  `EnvVarCheck()` in `backend/configs/env.config.ts` checks every key except `TUNNEL_FE_URL`. Make sure every variable in the Render table above is set and not empty.
- **CORS errors in the browser:**  
  Double-check `FE_URL` (exact origin, e.g. `https://your-app.vercel.app`, no trailing slash) and `NEXT_PUBLIC_BACKEND_URL` in Vercel.
- **Companion won't pair or shows offline:**  
  Confirm it uses `wss://` for Render (not `https://`), and `ws://localhost:3100` for local dev. If running a release build against a local backend, set `NEXUS_ENV=local` or `NEXUS_BACKEND_URL=ws://localhost:3100`.
- **`.exe` is locked while rebuilding:**  
  `build_companion.ps1` and `build_electron.ps1` automatically stop running `nexus`, `nexus-agent`, and `electron` processes before building, so just re-run the script.
- **`dotnet publish` fails with target framework error:**  
  Verify you have the **.NET 10 SDK** installed (`dotnet --version`). `Nexus.Agent.csproj` targets `net10.0-windows`.

---

## More Docs

- **[Architecture Roadmap (`backend/ARCHITECTURE_ROADMAP.md`)](./backend/ARCHITECTURE_ROADMAP.md)** — full system design & verified milestones
- **[Next Tasks (`backend/NEXT_TASKS.md`)](./backend/NEXT_TASKS.md)** — active engineering checklist
- **[Style Guide (`backend/STYLE_GUIDE.md`)](./backend/STYLE_GUIDE.md)** — backend conventions
- **[AI Command Rules (`LocalBE/Desktop/companion/AI_COMMAND_RULES.md`)](./LocalBE/Desktop/companion/AI_COMMAND_RULES.md)** — companion execution rules
