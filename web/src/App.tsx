import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { chat, fetchNotes, fetchTasks } from "./api";
import { useChat } from "./store";
import "./widget/CallWidget.svelte";

function Notes() {
  const { data = [] } = useQuery({ queryKey: ["notes"], queryFn: fetchNotes });
  return (
    <section>
      <h2>Notes</h2>
      <ul data-testid="notes">
        {data.map((n) => (
          <li key={n.id}>
            <strong>{n.title}</strong>
            <p>{n.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tasks() {
  const { data = [] } = useQuery({ queryKey: ["tasks"], queryFn: fetchTasks });
  return (
    <section>
      <h2>Tasks</h2>
      <ul data-testid="tasks">
        {data.map((t) => (
          <li key={t.id} data-testid="task-row">
            {t.title} {t.due && <em>due {t.due}</em>} <span className={`badge ${t.source}`}>{t.source}</span>
          </li>
        ))}
        {data.length === 0 && <li className="muted">No tasks yet</li>}
      </ul>
    </section>
  );
}

function Agent() {
  const { sessionId, items, busy, push, setBusy } = useChat();
  const [prompt, setPrompt] = useState("");
  const queryClient = useQueryClient();

  async function send() {
    if (!prompt.trim() || busy) return;
    push({ who: "user", text: prompt });
    setPrompt("");
    setBusy(true);
    await chat(prompt, sessionId, (event) => {
      push({ who: "agent", event });
      if (event.type === "done") void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    });
    setBusy(false);
  }

  return (
    <section>
      <h2>Agent</h2>
      <div className="chat" data-testid="chat">
        {items.map((item, i) =>
          item.who === "user" ? (
            <p key={i} className="user">{item.text}</p>
          ) : item.event?.type === "tool_call" ? (
            <p key={i} className="tool" data-testid="tool-call">
              tool call: <code>{item.event.name}({JSON.stringify(item.event.args)})</code>
            </p>
          ) : item.event?.type === "text" ? (
            <p key={i} className="agent" data-testid="agent-text">{item.event.text}</p>
          ) : null,
        )}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input data-testid="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ask the agent..." />
        <button data-testid="send" disabled={busy}>Send</button>
      </form>
    </section>
  );
}

export function App() {
  return (
    <main>
      <h1>AI Agent Workspace</h1>
      <div className="grid">
        <div><Notes /><Tasks /></div>
        <div><Agent /><section><h2>Call</h2><call-widget room="workspace" /></section></div>
      </div>
    </main>
  );
}
