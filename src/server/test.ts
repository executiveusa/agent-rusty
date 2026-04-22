/**
 * RUSTY™ environment test — checks cargo and GEMINI_API_KEY.
 *
 * Note: the primary testEnvironment implementation is in execute.ts.
 * This file provides the Paperclip-typed wrapper for server/index.ts.
 */

import type {
  AdapterEnvironmentTestContext,
  AdapterEnvironmentTestResult,
  AdapterEnvironmentCheck,
} from "@paperclipai/adapter-utils";

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { ADAPTER_TYPE } from "../shared/constants.js";

const execFileAsync = promisify(execFile);

async function checkCargo(): Promise<AdapterEnvironmentCheck | null> {
  try {
    const { stdout } = await execFileAsync("cargo", ["--version"], { timeout: 10_000 });
    return { level: "info", message: `cargo: ${stdout.trim()}`, code: "rusty_cargo_found" };
  } catch {
    return {
      level: "error",
      message: "cargo not found in PATH",
      hint: "Install Rust via rustup.rs",
      code: "rusty_cargo_missing",
    };
  }
}

function checkGeminiKey(config: Record<string, unknown>): AdapterEnvironmentCheck {
  const envConfig = (config.env ?? {}) as Record<string, string>;
  const hasKey = !!(envConfig["GEMINI_API_KEY"] ?? process.env["GEMINI_API_KEY"]);
  return hasKey
    ? { level: "info", message: "GEMINI_API_KEY set", code: "rusty_gemini_key_found" }
    : {
        level: "error",
        message: "GEMINI_API_KEY not set — required for RUSTY™",
        hint: "Add GEMINI_API_KEY to agent env secrets in Paperclip (inject via Infisical)",
        code: "rusty_gemini_key_missing",
      };
}

export async function testEnvironment(
  ctx: AdapterEnvironmentTestContext,
): Promise<AdapterEnvironmentTestResult> {
  const config = (ctx.config ?? {}) as Record<string, unknown>;
  const checks: AdapterEnvironmentCheck[] = [];

  const cargoCheck = await checkCargo();
  if (cargoCheck) checks.push(cargoCheck);

  checks.push(checkGeminiKey(config));

  const hasErrors = checks.some((c) => c.level === "error");
  const hasWarnings = checks.some((c) => c.level === "warn");

  return {
    adapterType: ADAPTER_TYPE,
    status: hasErrors ? "fail" : hasWarnings ? "warn" : "pass",
    checks,
    testedAt: new Date().toISOString(),
  };
}
