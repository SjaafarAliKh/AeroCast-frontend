import { io } from "socket.io-client";

/**
 * Creates a Socket.io client connected to the /viewer namespace.
 * Used by the public Viewer page (no authentication required).
 */
export function createViewerSocket() {
  const backendUrl = import.meta.env.VITE_BACK_END_SERVER_URL || "http://localhost:3000";

  return io(`${backendUrl}/viewer`, {
    transports: ["websocket", "polling"],
    autoConnect: true,
  });
}

/**
 * Creates a Socket.io client connected to the /control namespace.
 * Requires a valid JWT (obtained from login) for authentication.
 */
export function createControlSocket(token) {
  const backendUrl = import.meta.env.VITE_BACK_END_SERVER_URL || "http://localhost:3000";

  return io(`${backendUrl}/control`, {
    transports: ["websocket", "polling"],
    auth: { token },
    autoConnect: true,
  });
}