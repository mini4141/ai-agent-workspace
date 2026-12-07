import { END, StateGraph } from "./graph";
import type { AgentEvent, LLM, LlmStep, Msg, SessionStore, ToolClient, ToolDef } from "./types";

type State = { messages: Msg[]; tools: ToolDef[]; step?: LlmStep; events: AgentEvent[] };

export function buildGraph(llm: LLM, tools: ToolClient) {
  return new StateGraph<State>()
    .addNode("plan", async (s) => ({ step: await llm.next(s.messages, s.tools), events: [] }))
    .addNode("act", async (s) => {
      const call = s.step as Extract<LlmStep, { type: "tool_call" }>;
      const result = await tools.call(call.name, call.args);
      return {
        messages: [...s.messages, { role: "tool", tool: call.name, content: JSON.stringify(result) }],
        events: [
          { type: "tool_call", name: call.name, args: call.args },
          { type: "tool_result", name: call.name, result },
        ],
      };
    })
    .addNode("respond", async (s) => {
      const text = (s.step as Extract<LlmStep, { type: "text" }>).text;
      return { messages: [...s.messages, { role: "assistant", content: text }], events: [{ type: "text", text }] };
    })
    .addConditionalEdges("plan", (s) => (s.step?.type === "tool_call" ? "act" : "respond"))
    .addEdge("act", "plan")
    .addEdge("respond", END);
}

export async function* runAgent(opts: {
  prompt: string;
  sessionId: string;
  llm: LLM;
  store: SessionStore;
  tools: ToolClient;
}): AsyncGenerator<AgentEvent> {
  const history = await opts.store.load(opts.sessionId);
  let state: State = {
    messages: [...history, { role: "user", content: opts.prompt }],
    tools: await opts.tools.list(),
    events: [],
  };
  for await (const { state: next } of buildGraph(opts.llm, opts.tools).stream("plan", state)) {
    state = next;
    for (const event of state.events) yield event;
  }
  await opts.store.save(opts.sessionId, state.messages);
  yield { type: "done", sessionId: opts.sessionId };
}
