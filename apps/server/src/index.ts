import { createServer } from "http";
import { Server } from "socket.io";
import { registerSocketHandlers } from "./networking/socket";

const httpServer = createServer();

const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

registerSocketHandlers(io);

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
    console.log(`Game server running on port ${PORT}`);
});