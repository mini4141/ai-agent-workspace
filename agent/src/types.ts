export type Msg = { role: "user" | "assistant" | "tool"; content: string; tool?: string };

export type ToolDef = { name: string; description?: string; inputSchema?: unknown };

export type LlmStep =
  | { type: "tool_call"; name: string; args: Record<string, unknown> }
  | { type: "text"; text: string };

/** Provider interface: the mock and the real client are interchangeable. */
export interface LLM {
  next(messages: Msg[], tools: ToolDef[]): Promise<LlmStep>;
}

export type AgentEvent =
  | { type: "tool_call"; name: string; args: Record<string, unknown> }
  | { type: "tool_result"; name: string; result: unknown }
  | { type: "text"; text: string }
  | { type: "done"; sessionId: string };

export interface ToolClient {
  list(): Promise<ToolDef[]>;
  call(name: string, args: Record<string, unknown>): Promise<unknown>;
  close(): Promise<void>;
}

export interface SessionStore {
  load(sessionId: string): Promise<Msg[]>;
  save(sessionId: string, messages: Msg[]): Promise<void>;
}
