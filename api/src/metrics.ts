import client from "prom-client";

export const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });

export const httpRequests = new client.Counter({
  name: "http_requests_total",
  help: "HTTP requests by route and status",
  labelNames: ["method", "route", "status"],
  registers: [registry],
});

export const tasksCreated = new client.Counter({
  name: "tasks_created_total",
  help: "Tasks created through GraphQL, by source",
  labelNames: ["source"],
  registers: [registry],
});
