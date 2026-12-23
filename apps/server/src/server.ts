import { createServer } from "node:http";
import sirv from "sirv";
import { Server } from "socket.io";
import { registerSocketHandlers } from "./networking/socket";

export function createGameServer(distPath: string, clientUrl: string) {
    const httpServer = createServer(sirv(distPath, { dev: process.env.NODE_ENV !== "production" }));
    const io = new Server(httpServer, {
        cors: {
            origin: clientUrl,
            methods: ["GET", "POST"]
        }
    });

    registerSocketHandlers(io);
    return { httpServer, io };
}
