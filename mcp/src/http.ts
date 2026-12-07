import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import Fastify from "fastify";
import { createMcpServer } from "./index";

const apiUrl = process.env.API_URL ?? "http://localhost:4010";
const app = Fastify({ logger: true });

app.get("/healthz", async () => ({ status: "ok" }));

// Stateless streamable HTTP: a fresh server and transport per request.
app.post("/mcp", async (req, reply) => {
  const server = createMcpServer(apiUrl);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  reply.raw.on("close", () => {
    void transport.close();
    void server.close();
  });
  reply.hijack();
  await server.connect(transport);
  await transport.handleRequest(req.raw, reply.raw, req.body);
});

await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 4012) });
