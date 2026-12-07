import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

async function gql(apiUrl: string, query: string, variables: Record<string, unknown>) {
  const res = await fetch(`${apiUrl}/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = (await res.json()) as { data?: any; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data;
}

/** The workspace MCP server: exactly two tools, both backed by the GraphQL API. */
export function createMcpServer(apiUrl: string) {
  const server = new McpServer({ name: "workspace-tools", version: "0.1.0" });
  const log = (tool: string, args: unknown, result: unknown) =>
    console.log(JSON.stringify({ msg: "mcp_tool_call", tool, args, result }));

  server.registerTool(
    "search_notes",
    { description: "Search workspace notes by keyword", inputSchema: { query: z.string() } },
    async ({ query }) => {
      const data = await gql(apiUrl, `query($s: String) { notes(search: $s) { id title body } }`, { s: query });
      log("search_notes", { query }, { count: data.notes.length });
      return { content: [{ type: "text", text: JSON.stringify(data.notes) }] };
    },
  );

  server.registerTool(
    "create_task",
    {
      description: "Create a task, optionally with a due date (YYYY-MM-DD)",
      inputSchema: { title: z.string(), due: z.string().optional() },
    },
    async ({ title, due }) => {
      const data = await gql(
        apiUrl,
        `mutation($t: String!, $d: String) { createTask(title: $t, due: $d, source: "agent") { id title due source } }`,
        { t: title, d: due ?? null },
      );
      log("create_task", { title, due }, data.createTask);
      return { content: [{ type: "text", text: JSON.stringify(data.createTask) }] };
    },
  );

  return server;
}
