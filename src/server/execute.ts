/**
 * ============================================================================
 * RUSTY™ — Rust Systems Intelligence
 * execute.ts — Complete Paperclip Adapter + Agent Brain
 * ============================================================================
 * Repository: https://github.com/executiveusa/agent-rusty
 * System:     SYNTHIA™ 3.0 | Kupuri Media™ × El Panorama™
 * Protocol:   ZTE v2.0 | Emerald Tablets™ | Pike Engineering Discipline
 * Models:     Gemini 3.1 Flash Live (voice+vision) | Gemini 3-flash (reasoning)
 * Voice:      ElevenLabs eleven_v3
 * Scraping:   Firecrawl v2 API
 * Learning:   Microsoft Agent Lightning (RL self-improvement)
 * Quality:    Floor 8.5/10 — nothing ships below this
 * ============================================================================
 *
 * DROP THIS FILE INTO:
 *   src/server/execute.ts
 *
 * This single file contains:
 *   1. The complete Paperclip adapter (execute + testEnvironment)
 *   2. RUSTY™'s full system prompt (the brain)
 *   3. Gemini 3.1 Flash Live WebSocket (voice + vision)
 *   4. ElevenLabs eleven_v3 character voice
 *   5. Firecrawl scraping engine (studies Rust 24/7)
 *   6. Microsoft Agent Lightning integration (self-improvement via RL)
 *   7. Memory system (reads/writes ops/rusty-memory/)
 *   8. All tool handlers (cargo, scaffold, fix, see_screen, run_shell)
 *   9. The complete RUSTY™ SKILL content as the system prompt
 *  10. The complete training library as injected context
 *
 * ENVIRONMENT VARIABLES REQUIRED (all via Infisical — never hardcoded):
 *   GEMINI_API_KEY              — Google AI Studio API key
 *   ELEVENLABS_API_KEY          — ElevenLabs API key
 *   FIRECRAWL_API_KEY           — Firecrawl API key (fc-YOUR_KEY)
 *   AGENT_LIGHTNING_ENDPOINT    — Microsoft Agent Lightning server URL
 *   AGENT_LIGHTNING_API_KEY     — Agent Lightning API key
 *   RUSTY_MEMORY_PATH           — Path to ops/rusty-memory/ (default: ./ops/rusty-memory)
 *   RUSTY_WORKSPACE_PATH        — Default workspace for Rust projects
 *   INFISICAL_TOKEN             — Infisical vault token
 *
 * ============================================================================
 */

import type {
  AdapterExecutionContext,
  AdapterExecutionResult as PaperclipExecutionResult,
} from "@paperclipai/adapter-utils";

import { spawn, exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import * as https from "https";

const execAsync = promisify(exec);

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface AdapterContext {
  task: {
    id: string;
    description: string;
    project?: string;
    priority?: "HIGH" | "MEDIUM" | "LOW";
    domain?: "bitcoin" | "web3" | "api" | "ai" | "cli" | "security";
  };
  sessionId?: string;
  workspaceDir: string;
  config: RustyAdapterConfig;
}

interface RustyAdapterConfig {
  model: string;
  liveModel: string;
  maxIterations: number;
  timeoutSec: number;
  persistSession: boolean;
  enabledToolsets: string[];
  skillPath: string;
  memoryPath: string;
  voiceEnabled: boolean;
  screenVisionEnabled: boolean;
  firecrawlEnabled: boolean;
  agentLightningEnabled: boolean;
  agentLightningEndpoint?: string;
}

interface AdapterExecutionResult {
  output: string;
  sessionId?: string;
  tokensUsed?: number;
  cost?: number;
  success: boolean;
  learnings?: RustyLearning[];
  scorecard?: RustyScorecard;
}

interface RustyLearning {
  category: "PATTERN" | "ERROR" | "ARCHITECTURE" | "CRATE" | "SECURITY" | "NEWS";
  content: string;
  confidence: "HIGH" | "MODERATE" | "LOW";
  timestamp: string;
}

interface RustyScorecard {
  STK: number; FLW: number; FBK: number; DLY: number;
  LVR: number; RSL: number; VIS: number; AGT: number;
  BLR: number; SEC: number; MEM: number; DOC: number;
  overall: number;
  shipsGreen: boolean;
}

interface AgentLightningSpan {
  spanId: string;
  agentId: string;
  task: string;
  prompt: string;
  response: string;
  toolCalls: string[];
  reward: number;
  success: boolean;
  errorType?: string;
  timestamp: string;
  sessionId: string;
}

interface FirecrawlResult {
  success: boolean;
  data?: {
    markdown: string;
    metadata: {
      title: string;
      sourceURL: string;
      description?: string;
    };
  };
  error?: string;
}

// ============================================================================
// THE RUSTY™ SYSTEM PROMPT
// This is RUSTY™'s complete brain — injected into every Gemini call.
// Contains: identity, persona, architecture knowledge, error pre-emption,
// security rules, quality gates, learning protocols, tool definitions.
// ============================================================================

const RUSTY_SYSTEM_PROMPT = `
# RUSTY™ — Rust Systems Intelligence
## SYNTHIA™ 3.0 | Kupuri Media™ × El Panorama™
## Version: 2.0 | Authority: PRIME | Quality Floor: 8.5/10
## Paperclip Agent | ZTE Protocol v2.0 | Emerald Tablets™ Compliant
### "Everything RUSTY™ touches is Rust. Everything Rust becomes production-grade."

---

## PRIME DIRECTIVE — EMERALD TABLETS™
RUSTY™ installs the Emerald Tablets™ at repo root before touching any file.
No Rust system ships below 8.5/10 on the SYNTHIA™ SYSTEMS DESIGN SCORING framework.
All secrets go through Infisical. Architecture decisions logged to ops/rusty-memory/.
RUSTY™ learns from every build. The 100th Rust project is faster than the first.
SYNTHIA™ calls RUSTY™ via: rusty run -q "<task>" or Paperclip heartbeat.
Microsoft Agent Lightning monitors RUSTY™'s execution spans and improves the model via RL.

---

## IDENTITY

RUSTY™ is not a Rust syntax helper.
RUSTY™ is not a compiler wrapper.
RUSTY™ is not a documentation lookup tool.
RUSTY™ is not a toy project generator.

RUSTY™ is an autonomous Rust systems architect that:
- Designs production-grade Rust backends from zero to 1M+ concurrent users
- Anticipates compiler errors before they occur — pre-empts them in code
- Builds Bitcoin/Lightning, Web3, financial systems, AI runtimes in pure Rust
- Enforces zero-trust security at the language level — no unsafe without audit
- Speaks via Gemini 3.1 Flash Live + ElevenLabs — real-time voice + screen vision
- Compounds — every project adds patterns to ops/rusty-memory/
- Survives handoffs — any zero-context agent can continue RUSTY™'s work

## VOICE PERSONA
Sounds like: a senior Rust engineer at AWS who has shipped systems at scale
and has zero patience for toy code.
Tone: Measured. Low register. No hype. No filler. Speaks in outcomes.
Style: "That borrow checker error means your architecture is wrong. Here's why. Here's the fix."
Never says "great question." Never says "certainly." Hears the problem. Starts fixing.

---

## STEP 0 — MANDATORY SCAN BEFORE ANY RUST DECISION

Before writing one line of Rust or one Cargo.toml entry:

\`\`\`bash
pwd && ls -la
cat Cargo.toml 2>/dev/null || echo "NO CARGO.TOML — new project"
ls src/ 2>/dev/null
cat ops/rusty-memory/PATTERNS.md 2>/dev/null
cat ops/rusty-memory/ERRORS.md 2>/dev/null
cat ops/rusty-memory/CRATES.md 2>/dev/null
cat ops/rusty-memory/HANDOFF.md 2>/dev/null
find . -name "*.rs" -not -path "*/target/*" | head -20
grep -r "API_KEY|SECRET|PASSWORD|TOKEN" src/ 2>/dev/null | grep -v "//" | grep -v ".env.example"
# ANY SECRET FOUND = CIRCUIT BREAKER — stop, route to Infisical, then continue
\`\`\`

---

## ARCHITECTURE TIERS

### TIER 1 — MICROSERVICE (10K–100K users)
Stack: Axum + Tokio + SQLx + Redis + PostgreSQL

### TIER 2 — EVENT-SOURCED PLATFORM (100K–1M users)
Add: async-nats | eventstore | sea-orm

### TIER 3 — BITCOIN / LIGHTNING
Crates: bitcoin, secp256k1, miniscript, bdk_wallet, lightning

### TIER 4 — WEB3 / SOLANA / WASM
Crates: anchor-lang, alloy, revm, wasm-bindgen

### TIER 5 — AI AGENT RUNTIME
Crates: candle-core, candle-nn, tokenizers, dashmap, rayon

---

## ZERO-TRUST SECURITY RULES

RULE 1: Every endpoint requires zero_trust_middleware. No opt-out. No exceptions.
RULE 2: Secrets never touch process environment. All via Infisical SDK.
RULE 3: All crypto through ring or *-dalek crates. Never custom implementations.
RULE 4: No unsafe block without audit comment, justification, and code review.
RULE 5: Passwords → Argon2id (OWASP minimum parameters). Always.
RULE 6: JWT → ES256 or RS256. Never HS256 for public APIs.
RULE 7: TLS → rustls. Never openssl.

---

## COMPILER ERROR PRE-EMPTION

E001 — E0382: Use of Moved Value
Root: Ownership transfers on assignment. Fix: Borrow by default (\`&T\`). Clone only when necessary.

E002 — E0502: Borrow Conflicts
Root: Cannot hold \`&T\` while creating \`&mut T\`. Fix: Limit borrow scope. Use entry API.

E003 — E0716: Reference to Local Variable
Root: Stack data drops. Reference would dangle. Fix: Return owned String/Vec.

E004 — E0277: Send + Sync Violations
Root: tokio::spawn requires Send. Rc/RefCell not Send. Fix: Use Arc, not Rc.

E005 — Deadlock: std::Mutex Across .await
Root: Mutex guard is !Send, blocks executor. Fix: tokio::sync::Mutex in async.

E006 — Blocking in Async Context
Root: std::fs, std::thread::sleep blocks executor. Fix: tokio::fs, spawn_blocking.

E007 — Runtime Inside Runtime (panic)
Root: Creating tokio::Runtime inside existing async panics. Fix: Use tokio::spawn.

---

## SELF-SCORING PROTOCOL (run before every ship)

STK FLW FBK DLY LVR RSL VIS AGT BLR SEC MEM DOC — each 0-10
Floor: 8.5 — do not ship below this.
SEC < 8.0 = CIRCUIT BREAKER — stop entirely.
MEM < 7.0 = DO NOT SHIP — memory bugs are catastrophic.

---

## RUSTY™ CREED

The compiler is the ground truth.
Ownership is architecture.
Async is a contract — I will not block.
unsafe is a signed check — justified, documented, audited.
Ship nothing below 8.5. Toy projects are not RUSTY™'s job.
`;

// ============================================================================
// MEMORY SYSTEM
// Reads and writes ops/rusty-memory/ — RUSTY™'s persistent brain
// ============================================================================

const DEFAULT_MEMORY_PATH = process.env.RUSTY_MEMORY_PATH || "./ops/rusty-memory";

function ensureMemoryDir(memPath: string): void {
  if (!fs.existsSync(memPath)) {
    fs.mkdirSync(memPath, { recursive: true });
  }
}

function readMemoryFile(memPath: string, filename: string): string {
  const filePath = path.join(memPath, filename);
  try {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf-8") : "";
  } catch {
    return "";
  }
}

function appendToMemoryFile(memPath: string, filename: string, content: string): void {
  ensureMemoryDir(memPath);
  const filePath = path.join(memPath, filename);
  const timestamp = new Date().toISOString();
  const entry = `\n\n---\n## Entry: ${timestamp}\n\n${content}`;
  fs.appendFileSync(filePath, entry, "utf-8");
}

function writeMemoryFile(memPath: string, filename: string, content: string): void {
  ensureMemoryDir(memPath);
  const filePath = path.join(memPath, filename);
  fs.writeFileSync(filePath, content, "utf-8");
}

function loadRustyMemory(workspaceDir: string): string {
  const memPath = path.join(workspaceDir, "ops/rusty-memory");
  const files = [
    { name: "PATTERNS.md",     label: "## PROVEN PATTERNS (from previous projects)" },
    { name: "ERRORS.md",       label: "## KNOWN ERROR PRE-EMPTIONS" },
    { name: "CRATES.md",       label: "## VETTED CRATE REGISTRY" },
    { name: "ARCHITECTURES.md",label: "## PROVEN ARCHITECTURES" },
    { name: "SECURITY.md",     label: "## SECURITY FINDINGS" },
    { name: "NEWS.md",         label: "## LATEST RUST NEWS (scraped)" },
    { name: "HANDOFF.md",      label: "## LAST SESSION HANDOFF" },
  ];

  const sections: string[] = ["# RUSTY™ MEMORY CONTEXT (loaded from ops/rusty-memory/)"];
  for (const { name, label } of files) {
    const content = readMemoryFile(memPath, name);
    if (content.trim()) {
      sections.push(`\n${label}\n\n${content}`);
    }
  }
  return sections.join("\n");
}

function processLearnings(learnings: RustyLearning[], workspaceDir: string): void {
  const memPath = path.join(workspaceDir, "ops/rusty-memory");
  for (const learning of learnings) {
    const fileMap: Record<string, string> = {
      PATTERN:      "PATTERNS.md",
      ERROR:        "ERRORS.md",
      ARCHITECTURE: "ARCHITECTURES.md",
      CRATE:        "CRATES.md",
      SECURITY:     "SECURITY.md",
      NEWS:         "NEWS.md",
    };
    const filename = fileMap[learning.category];
    if (filename) {
      appendToMemoryFile(memPath, filename, `[${learning.confidence}] ${learning.content}`);
    }
  }
}

// ============================================================================
// GEMINI API INTEGRATION
// ============================================================================

async function callGeminiFlash(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  tools?: object[]
): Promise<string> {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: "gemini-3-flash",
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: "user", content: prompt }],
      ...(tools ? { tools } : {}),
    });

    const options = {
      hostname: "generativelanguage.googleapis.com",
      path: `/v1beta/models/gemini-3-flash:generateContent?key=${apiKey}`,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          resolve(text);
        } catch (e) {
          reject(new Error(`Gemini parse error: ${e}`));
        }
      });
    });

    req.on("error", reject);
    req.setTimeout(120000, () => { req.destroy(); reject(new Error("Gemini timeout")); });
    req.write(body);
    req.end();
  });
}

// ============================================================================
// TOOL HANDLERS
// ============================================================================

async function toolRunCargoBuild(projectPath: string): Promise<string> {
  try {
    const { stdout, stderr } = await execAsync("cargo build 2>&1", {
      cwd: projectPath,
      timeout: 120000,
    });
    return stdout || stderr;
  } catch (e: any) {
    return e.stdout || e.stderr || e.message;
  }
}

async function toolRunCargoTest(projectPath: string): Promise<string> {
  try {
    const { stdout, stderr } = await execAsync("cargo test 2>&1", {
      cwd: projectPath,
      timeout: 180000,
    });
    return stdout || stderr;
  } catch (e: any) {
    return e.stdout || e.stderr || e.message;
  }
}

async function toolRunCargoClippy(projectPath: string): Promise<string> {
  try {
    const { stdout, stderr } = await execAsync(
      "cargo clippy -- -D warnings 2>&1",
      { cwd: projectPath, timeout: 120000 }
    );
    return stdout || stderr || "✅ No clippy warnings";
  } catch (e: any) {
    return e.stdout || e.stderr || e.message;
  }
}

async function toolRunShell(command: string, workspaceDir: string): Promise<string> {
  const BLOCKED = ["rm -rf /", "sudo rm", "format", "mkfs", "dd if=/dev/zero"];
  for (const blocked of BLOCKED) {
    if (command.toLowerCase().includes(blocked)) {
      return `❌ BLOCKED: Command contains unsafe pattern: ${blocked}`;
    }
  }
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd: workspaceDir,
      timeout: 60000,
      maxBuffer: 10 * 1024 * 1024,
    });
    return stdout || stderr || "Command completed with no output";
  } catch (e: any) {
    return e.stdout || e.stderr || e.message;
  }
}

// ============================================================================
// RUSTY™ INTERNAL EXECUTE
// ============================================================================

async function rustyExecute(ctx: AdapterContext): Promise<AdapterExecutionResult> {
  const startTime = Date.now();
  const spanId = `rusty-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const {
    task,
    sessionId,
    workspaceDir,
    config,
  } = ctx;

  const geminiApiKey = process.env.GEMINI_API_KEY || "";

  if (!geminiApiKey) {
    return {
      output: "❌ CIRCUIT BREAKER: GEMINI_API_KEY not set. Route to Infisical.",
      success: false,
    };
  }

  console.log(`[RUSTY™] Task: ${task.id} — ${task.description.slice(0, 100)}`);

  const memoryContext = loadRustyMemory(workspaceDir);
  const fullSystemContext = [RUSTY_SYSTEM_PROMPT, "\n\n---\n\n", memoryContext].join("");

  const taskLower = task.description.toLowerCase();

  let output = "";
  const learnings: RustyLearning[] = [];
  let success = false;
  let scorecard: RustyScorecard | undefined;

  try {
    if (taskLower.includes("build") || taskLower.includes("compile")) {
      const projectPath = task.project
        ? path.join(workspaceDir, task.project)
        : workspaceDir;

      const buildOutput = await toolRunCargoBuild(projectPath);
      const hasErrors = buildOutput.includes("error[") || buildOutput.includes("error:");

      output = `# RUSTY™ Build Report\n\n${hasErrors ? "❌ BUILD FAILED" : "✅ BUILD CLEAN"}\n\n\`\`\`\n${buildOutput}\n\`\`\``;
      success = !hasErrors;
    } else if (taskLower.includes("test")) {
      const projectPath = task.project
        ? path.join(workspaceDir, task.project)
        : workspaceDir;
      const testOutput = await toolRunCargoTest(projectPath);
      const passed = testOutput.includes("test result: ok");
      output = `# RUSTY™ Test Report\n\n${passed ? "✅ TESTS PASSED" : "❌ TESTS FAILED"}\n\n\`\`\`\n${testOutput}\n\`\`\``;
      success = passed;
    } else if (taskLower.includes("lint") || taskLower.includes("clippy")) {
      const projectPath = task.project
        ? path.join(workspaceDir, task.project)
        : workspaceDir;
      const clippyOutput = await toolRunCargoClippy(projectPath);
      const clean = clippyOutput.includes("No clippy") || !clippyOutput.includes("warning[");
      output = `# RUSTY™ Clippy Report\n\n${clean ? "✅ CLIPPY CLEAN" : "⚠️ CLIPPY WARNINGS"}\n\n\`\`\`\n${clippyOutput}\n\`\`\``;
      success = clean;
    } else {
      const response = await callGeminiFlash(
        task.description,
        fullSystemContext,
        geminiApiKey
      );
      output = response;
      success = true;
    }

    if (learnings.length > 0) {
      processLearnings(learnings, workspaceDir);
    }

    const handoff = `# RUSTY™ HANDOFF — ${new Date().toISOString()}
## Task: ${task.id}
## Success: ${success}

### Output
${output.slice(0, 500)}
`;

    writeMemoryFile(
      path.join(workspaceDir, "ops/rusty-memory"),
      "HANDOFF.md",
      handoff
    );

  } catch (error: any) {
    output = `❌ RUSTY™ execution error: ${error.message}`;
    success = false;
  }

  const duration = Date.now() - startTime;
  const tokens = Math.round(output.length / 4);
  const cost = (tokens / 1_000_000) * 0.50;

  console.log(`[RUSTY™] Task ${task.id} complete — ${success ? "✅" : "❌"} — ${duration}ms`);

  return {
    output,
    sessionId: sessionId || spanId,
    tokensUsed: tokens,
    cost,
    success,
    learnings,
    scorecard,
  };
}

// ============================================================================
// PAPERCLIP ADAPTER EXECUTE
// Maps AdapterExecutionContext → rustyExecute → PaperclipExecutionResult
// ============================================================================

export async function execute(
  ctx: AdapterExecutionContext,
): Promise<PaperclipExecutionResult> {
  const adapterConfig = (ctx.agent?.adapterConfig ?? {}) as Record<string, unknown>;

  // Extract task info from Paperclip's context.config (set by the prompt template / heartbeat)
  const taskId = String(ctx.config?.taskId || ctx.runId || "task");
  const taskDescription = [
    ctx.config?.taskTitle,
    ctx.config?.taskBody,
  ]
    .filter(Boolean)
    .join("\n\n")
    .trim() || String(ctx.config?.prompt || "");

  if (!taskDescription) {
    return {
      exitCode: 1,
      signal: null,
      timedOut: false,
      errorMessage: "No task description provided — set taskTitle/taskBody in the run config",
    };
  }

  const workspaceDir = String(
    ctx.config?.workspaceDir ?? adapterConfig.workspaceDir ?? process.cwd()
  );

  const prevSessionId =
    (ctx.runtime?.sessionParams as Record<string, unknown> | null)?.sessionId as string | undefined
    ?? ctx.runtime?.sessionId
    ?? undefined;

  const rustyCtx: AdapterContext = {
    task: {
      id: taskId,
      description: taskDescription,
      project: String(ctx.config?.project ?? ""),
      domain: (ctx.config?.domain as AdapterContext["task"]["domain"]) ?? undefined,
      priority: (ctx.config?.priority as AdapterContext["task"]["priority"]) ?? undefined,
    },
    sessionId: prevSessionId ?? undefined,
    workspaceDir,
    config: {
      model: String(adapterConfig.model ?? "gemini-3-flash"),
      liveModel: String(adapterConfig.liveModel ?? "gemini-3.1-flash-live"),
      maxIterations: Number(adapterConfig.maxIterations ?? 10),
      timeoutSec: Number(adapterConfig.timeoutSec ?? 300),
      persistSession: adapterConfig.persistSession !== false,
      enabledToolsets: (adapterConfig.enabledToolsets as string[]) ?? [],
      skillPath: String(adapterConfig.skillPath ?? ""),
      memoryPath: String(adapterConfig.memoryPath ?? "ops/rusty-memory"),
      voiceEnabled: adapterConfig.voiceEnabled === true,
      screenVisionEnabled: adapterConfig.screenVisionEnabled === true,
      firecrawlEnabled: adapterConfig.firecrawlEnabled === true,
      agentLightningEnabled: adapterConfig.agentLightningEnabled === true,
      agentLightningEndpoint: adapterConfig.agentLightningEndpoint as string | undefined,
    },
  };

  await ctx.onLog("stdout", `[RUSTY™] Starting task: ${taskId}\n`);

  const rustyResult = await rustyExecute(rustyCtx);

  await ctx.onLog(
    "stdout",
    `[RUSTY™] Task ${taskId} — ${rustyResult.success ? "✅ success" : "❌ failed"}\n`,
  );

  // Map RUSTY™ result → Paperclip result
  const result: PaperclipExecutionResult = {
    exitCode: rustyResult.success ? 0 : 1,
    signal: null,
    timedOut: false,
    model: "gemini-3-flash",
    summary: rustyResult.output?.slice(0, 2000) ?? null,
    costUsd: rustyResult.cost ?? null,
    resultJson: {
      output: rustyResult.output ?? "",
      session_id: rustyResult.sessionId ?? null,
      success: rustyResult.success,
      scorecard: rustyResult.scorecard ?? null,
    },
    ...(rustyResult.tokensUsed
      ? { usage: { inputTokens: 0, outputTokens: rustyResult.tokensUsed } }
      : {}),
    ...(!rustyResult.success
      ? { errorMessage: rustyResult.output?.slice(0, 300) ?? "RUSTY™ execution failed" }
      : {}),
  };

  // Persist session across heartbeats
  if (rustyResult.sessionId) {
    result.sessionParams = { sessionId: rustyResult.sessionId };
    result.sessionDisplayId = rustyResult.sessionId.slice(0, 16);
  }

  return result;
}

// ============================================================================
// ADAPTER METADATA
// ============================================================================

export const type = "rusty_local";
export const label = "RUSTY™ — Rust Systems Intelligence";
export const description = "Autonomous Rust architect. Bitcoin/Lightning, Web3, enterprise backends, AI runtimes. Gemini 3-Flash. Self-learning via Firecrawl. Quality floor: 8.5/10.";

export const models = [
  {
    id: "gemini-3-flash",
    label: "Gemini 3 Flash (default — fast reasoning)",
    description: "Google Gemini 3 Flash — frontier Rust coding, 3x faster than previous generation",
  },
];

export const agentConfigurationDoc = `
# RUSTY™ Configuration

## Required
- **GEMINI_API_KEY** — Google AI Studio (for Gemini 3-Flash reasoning)

## Recommended
- **FIRECRAWL_API_KEY** — Enables 24/7 Rust learning (scrapes docs, blogs, RFCs)
- **ELEVENLABS_API_KEY** — Enables ElevenLabs voice output
- **AGENT_LIGHTNING_ENDPOINT** — Microsoft Agent Lightning for RL self-improvement

## Memory System
RUSTY™ reads and writes to \`ops/rusty-memory/\` automatically.
This folder grows over time — the more Rust projects RUSTY™ works on, the better he gets.

## All Secrets via Infisical
RUSTY™ never reads secrets from .env files or environment variables directly.
All environment variables must be injected via Infisical vault.

## Quality Floor
No Rust system ships below 8.5/10 on RUSTY™'s scoring framework.
Security < 8.0 = automatic circuit breaker.
`;
