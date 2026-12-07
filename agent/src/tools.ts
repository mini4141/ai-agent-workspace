import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createMcpServer } from "@aaw/mcp";
import type { ToolClient } from "./types";

/** MCP client. Uses the MCP container when MCP_URL is set, otherwise an in-process server (Lambda). */
export async function connectTools(): Promise<ToolClient> {
  const client = new Client({ name: "agent", version: "0.1.0" });
  if (process.env.MCP_URL) {
    await client.connect(new StreamableHTTPClientTransport(new URL(process.env.MCP_URL)));
  } else {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createMcpServer(process.env.API_URL ?? "http://localhost:4010").connect(serverSide);
    await client.connect(clientSide);
  }
  return {
    list: async () => (await client.listTools()).tools,
    call: async (name, args) => {
      const res = (await client.callTool({ name, arguments: args })) as { content: { text: string }[] };
      return JSON.parse(res.content[0].text);
    },
    close: () => client.close(),
  };
}
