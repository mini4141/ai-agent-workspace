import type { AgentEvent } from "./types";

export const sse = (event: AgentEvent) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
