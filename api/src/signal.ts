import type { FastifyInstance } from "fastify";
import type { WebSocket } from "ws";

const rooms = new Map<string, Set<WebSocket>>();

/** Two-party WebRTC signalling: the second peer to join becomes the initiator. */
export function registerSignalling(app: FastifyInstance) {
  app.get("/signal", { websocket: true }, (socket, req) => {
    const room = new URL(req.url, "http://x").searchParams.get("room") ?? "lobby";
    const peers = rooms.get(room) ?? new Set<WebSocket>();
    rooms.set(room, peers);
    if (peers.size >= 2) {
      socket.send(JSON.stringify({ type: "full" }));
      socket.close();
      return;
    }
    socket.send(JSON.stringify({ type: "joined", initiator: peers.size > 0 }));
    peers.add(socket);
    app.log.info({ room, peers: peers.size }, "signal join");

    socket.on("message", (data) => {
      for (const peer of peers) if (peer !== socket && peer.readyState === 1) peer.send(data.toString());
    });
    socket.on("close", () => {
      peers.delete(socket);
      for (const peer of peers) peer.send(JSON.stringify({ type: "peer-left" }));
      if (peers.size === 0) rooms.delete(room);
    });
  });
}
