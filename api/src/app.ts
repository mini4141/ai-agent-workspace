import websocket from "@fastify/websocket";
import Fastify from "fastify";
import { connect, migrate, seed } from "./db";
import { httpRequests, registry } from "./metrics";
import { buildYoga } from "./schema";
import { registerSignalling } from "./signal";

export async function buildApp() {
  const { pool, db } = connect();
  await migrate(pool);
  if (process.env.SEED === "1") await seed(db);

  const app = Fastify({ logger: true });
  await app.register(websocket);

  app.addHook("onResponse", async (req, reply) => {
    httpRequests.inc({ method: req.method, route: req.routeOptions.url ?? "unknown", status: String(reply.statusCode) });
  });

  const yoga = buildYoga(db);
  app.route({
    url: yoga.graphqlEndpoint,
    method: ["GET", "POST", "OPTIONS"],
    handler: async (req, reply) => {
      const response = await yoga.handleNodeRequestAndResponse(req, reply);
      response.headers.forEach((value, key) => reply.header(key, value));
      return reply.status(response.status).send(response.body);
    },
  });

  app.get("/healthz", async () => ({ status: "ok" }));
  app.get("/metrics", async (_req, reply) => reply.type(registry.contentType).send(await registry.metrics()));
  registerSignalling(app);
  app.addHook("onClose", async () => pool.end());
  return app;
}
