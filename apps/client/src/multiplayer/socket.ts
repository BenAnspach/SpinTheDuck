import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";

import type {
    ClientToServerEvents,
    ServerToClientEvents
} from "@spintheduck/shared";

export const socket: Socket<
    ServerToClientEvents,
    ClientToServerEvents
> = io(
    import.meta.env.VITE_SERVER_URL || "http://localhost:3001",
    {
        autoConnect: false
    }
);