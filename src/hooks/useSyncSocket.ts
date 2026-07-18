import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ProjectOperation, SyncEnvelope } from "../types/project";

export interface SyncStatus {
  connected: boolean;
  clientId: string;
  sendOperation: (operation: ProjectOperation) => void;
}

export function useSyncSocket(
  sessionId: string,
  onRemoteOperation: (operation: ProjectOperation) => void
): SyncStatus {
  const [clientId] = useState(() => crypto.randomUUID());
  const socketRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = new WebSocket(
      `ws://localhost:8787?sessionId=${encodeURIComponent(sessionId)}&clientId=${clientId}`
    );

    socketRef.current = socket;

    socket.addEventListener("open", () => setConnected(true));
    socket.addEventListener("close", () => setConnected(false));
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data as string) as { type: string; payload?: SyncEnvelope };

      if (message.type === "operation" && message.payload?.operation) {
        onRemoteOperation(message.payload.operation);
      }
    });

    return () => {
      socket.close();
    };
  }, [clientId, onRemoteOperation, sessionId]);

  const sendOperation = useCallback((operation: ProjectOperation) => {
      if (socketRef.current?.readyState !== WebSocket.OPEN) {
        return;
      }

      socketRef.current.send(
        JSON.stringify({
          id: crypto.randomUUID(),
          sessionId,
          clientId,
          createdAt: new Date().toISOString(),
          operation
        } satisfies SyncEnvelope)
      );
  }, [clientId, sessionId]);

  return useMemo(() => ({
    connected,
    clientId,
    sendOperation
  }), [clientId, connected, sendOperation]);
}
