/**
 * labelguide core: a forwarding client for the hosted
 * MCP server at https://kintoolkit.com/api/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://kintoolkit.com/api/mcp
 * and may be replaced with the LABELGUIDE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `labelguide error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://kintoolkit.com/api/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/label-reference-tools-original.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "list_calculator_bottles",
    "title": "List supported medicine bottles",
    "description": "List all five supported US liquid medicine bottles, exact concentrations and public label-band identifiers. Use find_label_references for a named brand or ingredient. To read a listed row, pass its product_id, concentration and label_band to get_label_directions. No patient inputs. Minimal operational telemetry records no tool arguments or results.",
    "inputSchema": {
      "type": "object",
      "properties": {},
      "additionalProperties": false
    }
  },
  {
    "name": "find_label_references",
    "title": "Find medicine label references",
    "description": "Resolve ordinary public product names using bounded filters: Children’s Motrin means brand motrin and audience children; Zyrtec means brand zyrtec; generic cetirizine means ingredient cetirizine; Walmart means brand equate. Omit filters only when unspecified. An unlisted medicine or brand is unsupported; do not drop it or use an ingredient match to substitute another product. Lists matching calculator bottles and separately marked reference-only CVS, Equate and Walgreens formulations with sources. Returns clarification guidance for ambiguous matches. No free text or patient inputs. Arguments and results are excluded from operational telemetry.",
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "brand": {
          "type": "string",
          "enum": [
            "tylenol",
            "motrin",
            "zyrtec",
            "cvs",
            "equate",
            "walgreens"
          ],
          "description": "Public bottle brand; Walmart Equate maps to equate. Omit only when the brand is unspecified, not when it is unsupported."
        },
        "ingredient": {
          "type": "string",
          "enum": [
            "acetaminophen",
            "ibuprofen",
            "cetirizine"
          ],
          "description": "Public active ingredient. Combined filters must all match; do not discard a conflicting brand or ingredient."
        },
        "audience": {
          "type": "string",
          "enum": [
            "infants",
            "children"
          ],
          "description": "Public wording on the bottle, never a patient age."
        }
      }
    }
  },
  {
    "name": "get_label_directions",
    "title": "Get printed label directions",
    "description": "Read one printed public label row. Use exact identifiers from list_calculator_bottles or find_label_references.calculator_bottles; if already known, call directly without repeating discovery. Copy all three identifiers from the same bottle and one of its label_bands. Returns label amount or ask_doctor, age and weight restrictions, full directions, source and canonical URL. Does not determine suitability for a child. Minimal operational telemetry records no tool arguments or results.",
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "product_id",
        "concentration",
        "label_band"
      ],
      "properties": {
        "product_id": {
          "type": "string",
          "enum": [
            "tylenol-child",
            "tylenol-infant",
            "motrin-child",
            "motrin-infant",
            "zyrtec-child"
          ],
          "description": "Exact calculator-supported product_id from the catalog or finder; never a reference_only reference_id."
        },
        "concentration": {
          "type": "string",
          "enum": [
            "160 mg / 5 mL",
            "100 mg / 5 mL",
            "50 mg / 1.25 mL",
            "1 mg / mL"
          ],
          "description": "Copy the concentration string from that same bottle, including units and spacing. Do not convert strengths."
        },
        "label_band": {
          "type": "string",
          "enum": [
            "under-24-lb",
            "24-35-lb",
            "36-47-lb",
            "48-59-lb",
            "60-71-lb",
            "72-95-lb",
            "under-12-lb",
            "12-17-lb",
            "18-23-lb",
            "under-2-years",
            "2-5-years",
            "6-11-years"
          ],
          "description": "Copy a label_band identifier from that bottle's label_bands. This is a published row, not an exact patient age or weight."
        }
      }
    }
  },
  {
    "name": "list_question_guides",
    "title": "List medicine question guides",
    "description": "Discover every published educational question guide, including symptoms, timing, food, bottle comparisons, label charts, Zyrtec chewables and Claritin. Returns public guide_id values, descriptions, update dates and canonical HTML/Markdown links. Use get_question_guide for complete content. No search text or patient inputs. Operational telemetry excludes arguments and results.",
    "inputSchema": {
      "type": "object",
      "properties": {},
      "additionalProperties": false
    }
  },
  {
    "name": "get_question_guide",
    "title": "Read a complete medicine question guide",
    "description": "Read the full published educational guide by exact public guide_id from list_question_guides. Markdown includes every paragraph, table, product/formulation distinction, source and safety limitation, identical to the website Markdown. updated is a content date, not clinical review. Chewables and Claritin remain reference-only and cannot be used with get_label_directions. No patient inputs; operational telemetry excludes arguments and results.",
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "guide_id"
      ],
      "properties": {
        "guide_id": {
          "type": "string",
          "enum": [
            "cetirizine-zyrtec-babies-under-2",
            "infant-tylenol-under-2-years",
            "infant-motrin-6-to-23-months",
            "tylenol-motrin-24-to-35-lb",
            "medicine-dose-pounds-kilograms",
            "childrens-zyrtec-liquid-chewable-dissolve-tabs",
            "childrens-zyrtec-2-5-mg-chewable-label",
            "childrens-claritin-liquid-label",
            "childrens-cetirizine-mg-per-kg",
            "infant-motrin-under-6-months",
            "medicine-bottle-online-chart-disagree",
            "childrens-zyrtec-dose-age-or-weight",
            "infant-vs-childrens-motrin-concentration",
            "infant-vs-childrens-tylenol",
            "childrens-motrin-30-lb",
            "childrens-zyrtec-2-year-old",
            "childrens-zyrtec-10-month-old",
            "childrens-tylenol-weight-or-age",
            "tylenol-160-mg-per-5-ml-meaning",
            "child-age-weight-different-dose-chart-rows",
            "measure-childrens-liquid-medicine",
            "what-childrens-zyrtec-claritin-help-with",
            "zyrtec-claritin-child-cough-stuffy-nose",
            "childrens-zyrtec-claritin-morning-or-night",
            "childrens-allergy-medicine-with-food",
            "childrens-allergy-medicine-every-day",
            "child-fever-acting-normal-medicine",
            "tylenol-motrin-cough-cold-symptoms",
            "child-sore-throat-tylenol-motrin",
            "wake-sleeping-child-fever-medicine",
            "childrens-medicine-with-food",
            "tylenol-motrin-how-often-how-many-days"
          ],
          "description": "The guide id argument for get_question_guide. Type: string. One of: cetirizine-zyrtec-babies-under-2, infant-tylenol-under-2-years, infant-motrin-6-to-23-months, tylenol-motrin-24-to-35-lb, medicine-dose-pounds-kilograms, childrens-zyrtec-liquid-chewable-dissolve-tabs, childrens-zyrtec-2-5-mg-chewable-label, childrens-claritin-liquid-label, childrens-cetirizine-mg-per-kg, infant-motrin-under-6-months, medicine-bottle-online-chart-disagree, childrens-zyrtec-dose-age-or-weight, infant-vs-childrens-motrin-concentration, infant-vs-childrens-tylenol, childrens-motrin-30-lb, childrens-zyrtec-2-year-old, childrens-zyrtec-10-month-old, childrens-tylenol-weight-or-age, tylenol-160-mg-per-5-ml-meaning, child-age-weight-different-dose-chart-rows, measure-childrens-liquid-medicine, what-childrens-zyrtec-claritin-help-with, zyrtec-claritin-child-cough-stuffy-nose, childrens-zyrtec-claritin-morning-or-night, childrens-allergy-medicine-with-food, childrens-allergy-medicine-every-day, child-fever-acting-normal-medicine, tylenol-motrin-cough-cold-symptoms, child-sore-throat-tylenol-motrin, wake-sleeping-child-fever-medicine, childrens-medicine-with-food, tylenol-motrin-how-often-how-many-days."
        }
      }
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `labelguide error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class LabelguideClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).LABELGUIDE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "labelguide", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): LabelguideClient {
  return new LabelguideClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new LabelguideClient(deps).callTool(name, args);
}
