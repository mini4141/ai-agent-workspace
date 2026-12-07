import Fastify from "fastify";
import client from "prom-client";
import { runAgent } from "./core";
import { pickLlm } from "./llm";
import { DynamoStore } from "./store";
import { sse } from "./sse";
import { connectTools } from "./tools";

const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });
const requests = new client.Counter({ name: "agent_requests_total", help: "Agent chat requests", registers: [registry] });
const toolCalls = new client.Counter({ name: "agent_tool_calls_total", help: "MCP tool calls", labelNames: ["tool"], registers: [registry] });

const store = new DynamoStore();
await store.ensureTable();
const tools = await connectTools();
const llm = pickLlm();

const app = Fastify({ logger: true });
app.get("/healthz", async () => ({ status: "ok" }));
app.get("/metrics", async (_req, reply) => reply.type(registry.contentType).send(await registry.metrics()));

app.post("/agent/chat", async (req, reply) => {
  const { prompt, sessionId = crypto.randomUUID() } = req.body as { prompt: string; sessionId?: string };
  requests.inc();
  reply.hijack();
  reply.raw.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", "x-accel-buffering": "no" });
  for await (const event of runAgent({ prompt, sessionId, llm, store, tools })) {
    if (event.type === "tool_call") toolCalls.inc({ tool: event.name });
    reply.raw.write(sse(event));
  }
  reply.raw.end();
});

await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 4011) });
