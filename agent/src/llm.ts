import type { LLM, LlmStep, Msg, ToolDef } from "./types";

const STOP = new Set(["find", "search", "show", "me", "notes", "note", "about", "the", "for", "my", "any", "on", "please", "look", "up", "a", "all"]);

function dueDate(text: string, today = new Date()): string | undefined {
  const day = new Date(today);
  if (/tomorrow/i.test(text)) day.setUTCDate(day.getUTCDate() + 1);
  else if (!/today/i.test(text)) return undefined;
  return day.toISOString().slice(0, 10);
}

function taskTitle(text: string) {
  const title = text
    .replace(/^.*?\b(remind me to|add a task to|create a task to|todo:?)\s*/i, "")
    .replace(/\b(tomorrow|today)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** Deterministic stand-in for a model: picks a tool by keyword, then summarises the result. */
export class MockLLM implements LLM {
  async next(messages: Msg[]): Promise<LlmStep> {
    const last = messages[messages.length - 1];
    if (last.role === "tool") {
      if (last.tool === "create_task") {
        const task = JSON.parse(last.content);
        return { type: "text", text: `Done. I created the task "${task.title}"${task.due ? ` due ${task.due}` : ""}.` };
      }
      const found = JSON.parse(last.content) as { title: string }[];
      return {
        type: "text",
        text: found.length ? `I found ${found.length} note(s): ${found.map((n) => n.title).join("; ")}.` : "I found no matching notes.",
      };
    }
    const text = last.content;
    if (/\b(remind|task|todo)\b/i.test(text)) {
      return { type: "tool_call", name: "create_task", args: { title: taskTitle(text), due: dueDate(text) } };
    }
    if (/\b(find|search|notes?)\b/i.test(text)) {
      const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w && !STOP.has(w));
      return { type: "tool_call", name: "search_notes", args: { query: words[words.length - 1] ?? "" } };
    }
    return { type: "text", text: "I can search your notes or create a task. Try: remind me to review the report tomorrow." };
  }
}

/** Real model behind the same interface. Only used when ANTHROPIC_API_KEY is set. */
export class AnthropicLLM implements LLM {
  constructor(private apiKey: string, private model = "claude-haiku-5-5") {}

  async next(messages: Msg[], tools: ToolDef[]): Promise<LlmStep> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": this.apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 512,
        tools: tools.map((t) => ({ name: t.name, description: t.description ?? "", input_schema: t.inputSchema })),
        messages: messages.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.role === "tool" ? `Tool ${m.tool} returned: ${m.content}` : m.content,
        })),
      }),
    });
    const json = (await res.json()) as { content: { type: string; text?: string; name?: string; input?: Record<string, unknown> }[] };
    const block = json.content.find((c) => c.type === "tool_use") ?? json.content[0];
    return block.type === "tool_use"
      ? { type: "tool_call", name: block.name!, args: block.input ?? {} }
      : { type: "text", text: block.text ?? "" };
  }
}

export function pickLlm(): LLM {
  const key = process.env.ANTHROPIC_API_KEY;
  return key ? new AnthropicLLM(key) : new MockLLM();
}
