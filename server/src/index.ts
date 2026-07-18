import { WebSocketServer, type WebSocket } from "ws";

type ProjectOperation =
  | { type: "set-tempo"; tempo: number }
  | { type: "add-track" }
  | { type: "remove-track"; trackId: string }
  | { type: "rename-track"; trackId: string; name: string }
  | { type: "toggle-mute"; trackId: string }
  | { type: "toggle-solo"; trackId: string }
  | { type: "toggle-step"; trackId: string; stepId: string }
  | { type: "set-step-pitch"; trackId: string; stepId: string; pitch: string };

interface SyncEnvelope {
  id: string;
  sessionId: string;
  clientId: string;
  createdAt: string;
  operation: ProjectOperation;
}

interface ClientInfo {
  id: string;
  sessionId: string;
  socket: WebSocket;
}

const port = Number(process.env.PORT ?? 8787);
const wss = new WebSocketServer({ port });
const clients = new Map<WebSocket, ClientInfo>();

function broadcastToSession(sender: WebSocket, message: SyncEnvelope) {
  for (const client of clients.values()) {
    if (client.socket !== sender && client.sessionId === message.sessionId) {
      client.socket.send(JSON.stringify({ type: "operation", payload: message }));
    }
  }
}

wss.on("connection", (socket, request) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
  const sessionId = url.searchParams.get("sessionId") ?? "local-prototype";
  const clientId = url.searchParams.get("clientId") ?? crypto.randomUUID();

  clients.set(socket, { id: clientId, sessionId, socket });

  socket.send(
    JSON.stringify({
      type: "hello",
      payload: {
        clientId,
        sessionId,
        message: "Connected to GroupMix sync scaffold"
      }
    })
  );

  socket.on("message", (raw) => {
    try {
      const parsed = JSON.parse(raw.toString()) as SyncEnvelope;

      if (!parsed.id || !parsed.sessionId || !parsed.clientId || !parsed.operation) {
        socket.send(JSON.stringify({ type: "error", payload: "Invalid sync envelope" }));
        return;
      }

      broadcastToSession(socket, parsed);
    } catch {
      socket.send(JSON.stringify({ type: "error", payload: "Malformed JSON message" }));
    }
  });

  socket.on("close", () => {
    clients.delete(socket);
  });
});

console.log(`GroupMix WebSocket sync server listening on ws://localhost:${port}`);
