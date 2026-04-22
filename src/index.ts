/**
 * RUSTY™ — Rust Systems Intelligence
 *
 * Autonomous Rust architect for Paperclip. Designs production-grade Rust systems,
 * anticipates compiler errors, builds Bitcoin/Lightning, Web3, enterprise backends.
 * Learns from every project via ops/rusty-memory/. Quality floor: 8.5/10.
 *
 * @packageDocumentation
 */

import { ADAPTER_TYPE, ADAPTER_LABEL } from "./shared/constants.js";
import { type, label, models, agentConfigurationDoc } from "./server/execute.js";

export { type, label, models, agentConfigurationDoc };

/**
 * Session codec for structured validation of session parameters.
 *
 * RUSTY™ uses a single `sessionId` for cross-heartbeat session continuity.
 */
import type { AdapterSessionCodec } from "@paperclipai/adapter-utils";

function readNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export const sessionCodec: AdapterSessionCodec = {
  deserialize(raw: unknown) {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
    const record = raw as Record<string, unknown>;
    const sessionId = readNonEmptyString(record.sessionId) ?? readNonEmptyString(record.session_id);
    if (!sessionId) return null;
    return { sessionId };
  },
  serialize(params: Record<string, unknown> | null) {
    if (!params) return null;
    const sessionId = readNonEmptyString(params.sessionId) ?? readNonEmptyString(params.session_id);
    if (!sessionId) return null;
    return { sessionId };
  },
  getDisplayId(params: Record<string, unknown> | null) {
    if (!params) return null;
    return readNonEmptyString(params.sessionId) ?? readNonEmptyString(params.session_id);
  },
};
