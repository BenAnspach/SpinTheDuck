import type { Server, Socket } from "socket.io";

import type {
    ClientToServerEvents,
    ServerToClientEvents,
    ChatMessage,
    GameState
} from "@spintheduck/shared";
import { addPlayer, createGame, GameActionError, getGameView, submitCard } from "../game/gameManager";

type GameServer = Server<
    ClientToServerEvents,
    ServerToClientEvents
>;

type GameSocket = Socket<
    ClientToServerEvents,
    ServerToClientEvents
>;

export function registerSocketHandlers(io: GameServer) {
    const games = new Map<string, GameState>();

    function sendGameViews(game: GameState) {
        for (const player of game.players) {
            io.sockets.sockets.get(player.id)?.emit("game:state", getGameView(game, player.id));
        }
    }

    io.on("connection", (socket: GameSocket) => {

        // Temporary identity for multiplayer testing
        const username = `Guest-${socket.id.slice(0, 5)}`;

        console.log(`${username} connected`);

        socket.on("room:join", async (roomId, callback) => {

            if (!roomId || roomId.length > 30) {
                callback({
                    success: false,
                    error: "Invalid room ID"
                });
                return;
            }

            await socket.join(roomId);
            if (!socket.connected) return;

            callback({ success: true });

            let game = games.get(roomId);
            if (!game) {
                game = createGame(roomId);
                games.set(roomId, game);
            }
            if (addPlayer(game, socket.id, username)) {
                sendGameViews(game);
            } else {
                socket.emit("game:unavailable", "This game already has two players. You can still chat.");
            }

            socket.to(roomId).emit("player:joined", {
                playerId: socket.id,
                username
            });

            console.log(`${username} joined ${roomId}`);
        });

        socket.on("game:submit-card", (data, callback) => {
            if (!data || typeof data.roomId !== "string" || typeof data.cardId !== "string") {
                callback({ success: false, error: "Invalid card submission" });
                return;
            }
            const game = games.get(data.roomId);
            if (!game || !socket.rooms.has(data.roomId)) {
                callback({ success: false, error: "You are not in this game" });
                return;
            }
            try {
                submitCard(game, socket.id, data.cardId);
            } catch (error) {
                if (error instanceof GameActionError) {
                    callback({ success: false, error: error.message });
                } else {
                    console.error("Failed to submit card:", error);
                    callback({ success: false, error: "Unable to submit card" });
                }
                return;
            }
            callback({ success: true });
            sendGameViews(game);
        });

        socket.on("chat:send", (data, callback) => {

            if (
                !data ||
                typeof data.text !== "string" ||
                data.text.trim().length === 0 ||
                data.text.length > 500
            ) {
                callback({
                    success: false,
                    error: "Invalid message"
                });
                return;
            }

            // Make sure the sender belongs to this room
            if (!socket.rooms.has(data.roomId)) {
                callback({
                    success: false,
                    error: "You are not in this room"
                });
                return;
            }

            const message: ChatMessage = {
                id: crypto.randomUUID(),
                roomId: data.roomId,
                playerId: socket.id,
                username,
                text: data.text.trim(),
                timestamp: Date.now()
            };

            // Send the message to everyone in the room
            io.to(data.roomId).emit("chat:message", message);

            callback({ success: true });
        });

        socket.on("disconnect", () => {

            console.log(`${username} disconnected`);

            for (const [roomId, game] of games) {
                if (game.players.some(player => player.id === socket.id)) {
                    games.delete(roomId);
                    for (const player of game.players) {
                        if (player.id !== socket.id) {
                            const remaining = io.sockets.sockets.get(player.id);
                            remaining?.emit("game:ended", "A player disconnected. Refresh to start a new game.");
                            remaining?.emit("player:left", { playerId: socket.id });
                        }
                    }
                }
            }
        });
    });
}