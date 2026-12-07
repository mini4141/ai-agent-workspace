import { expect, test } from "vitest";
import { runAgent } from "../src/core";
import { MockLLM } from "../src/llm";
import { MemoryStore } from "../src/store";
import type { AgentEvent, ToolClient } from "../src/types";

const calls: { name: string; args: Record<string, unknown> }[] = [];
const tools: ToolClient = {
  list: async () => [{ name: "search_notes" }, { name: "create_task" }],
  call: async (name, args) => {
    calls.push({ name, args });
    return name === "create_task" ? { id: "1", title: args.title, due: args.due } : [{ title: "Quarterly report outline" }];
  },
  close: async () => {},
};

async function run(prompt: string, sessionId = "s1") {
  const events: AgentEvent[] = [];
  for await (const e of runAgent({ prompt, sessionId, llm: new MockLLM(), store: new MemoryStore(), tools })) events.push(e);
  return events;
}

test("mock LLM turns a reminder prompt into a create_task call with a due date", async () => {
  const events = await run("remind me to review the report tomorrow");
  const call = events.find((e) => e.type === "tool_call");
  expect(call).toMatchObject({ name: "create_task", args: { title: "Review the report" } });
  expect(String((call as any).args.due)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(events.at(-1)).toEqual({ type: "done", sessionId: "s1" });
});

test("mock LLM turns a find prompt into a search_notes call and summarises it", async () => {
  const events = await run("find notes about the report");
  expect(calls.some((c) => c.name === "search_notes" && c.args.query === "report")).toBe(true);
  expect(events.find((e) => e.type === "text")).toMatchObject({ text: expect.stringContaining("Quarterly report outline") });
});

test("session store keeps the conversation between turns", async () => {
  const store = new MemoryStore();
  for (const prompt of ["find notes about the report", "remind me to call Sam"]) {
    for await (const _ of runAgent({ prompt, sessionId: "s2", llm: new MockLLM(), store, tools })) void _;
  }
  expect((await store.load("s2")).filter((m) => m.role === "user")).toHaveLength(2);
});
