export type Note = { id: string; title: string; body: string };
export type Task = { id: string; title: string; due: string | null; source: string };
export type AgentEvent =
  | { type: "tool_call"; name: string; args: Record<string, unknown> }
  | { type: "tool_result"; name: string; result: unknown }
  | { type: "text"; text: string }
  | { type: "done"; sessionId: string };

export async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

export const fetchNotes = () => gql<{ notes: Note[] }>(`{ notes { id title body } }`).then((d) => d.notes);
export const fetchTasks = () => gql<{ tasks: Task[] }>(`{ tasks { id title due source } }`).then((d) => d.tasks);

/** POST the prompt and parse the SSE stream into events as they arrive. */
export async function chat(prompt: string, sessionId: string, onEvent: (e: AgentEvent) => void) {
  const res = await fetch("/agent/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt, sessionId }),
  });
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const data = part.split("\n").find((l) => l.startsWith("data: "));
      if (data) onEvent(JSON.parse(data.slice(6)));
    }
  }
}
