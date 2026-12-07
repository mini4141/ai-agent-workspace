import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { runAgent } from "./core";
import { pickLlm } from "./llm";
import { DynamoStore } from "./store";
import { sse } from "./sse";
import { connectTools } from "./tools";

const store = new DynamoStore();
const llm = pickLlm();

/** API Gateway HTTP API handler. The response is buffered SSE: same wire format as the local server. */
export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString() : (event.body ?? "{}");
  const { prompt, sessionId = crypto.randomUUID() } = JSON.parse(raw) as { prompt: string; sessionId?: string };
  const tools = await connectTools();
  let body = "";
  try {
    for await (const e of runAgent({ prompt, sessionId, llm, store, tools })) {
      body += sse(e);
      console.log(JSON.stringify({ msg: "agent_event", ...e }));
    }
  } finally {
    await tools.close();
  }
  return { statusCode: 200, headers: { "content-type": "text/event-stream", "cache-control": "no-cache" }, body };
}
