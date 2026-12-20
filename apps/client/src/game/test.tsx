import { useEffect, useState } from "react";
import { socket } from "../multiplayer/socket";
import GameTest from "./GameTest";

import type { ChatMessage, GameView } from "@spintheduck/shared";

export default function MultiplayerTest() {
    const [roomId, setRoomId] = useState("test-room");
    const [joinedRoom, setJoinedRoom] = useState("");
    const [joining, setJoining] = useState(false);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [connected, setConnected] = useState(socket.connected);
    const [error, setError] = useState("");
    const [game, setGame] = useState<GameView | null>(null);
    const [gameMessage, setGameMessage] = useState("");

    useEffect(() => {
        const handleConnect = () => {
            setConnected(true);
            setError("");
        };
        const handleDisconnect = () => {
            setConnected(false);
            setJoinedRoom("");
            setJoining(false);
            setGame(null);
            setGameMessage("");
        };
        const handleConnectError = () => {
            setError("Cannot connect to the server. Make sure it is running.");
        };
        const handleMessage = (data: ChatMessage) => {
            setMessages(previous => [...previous, data]);
        };
        const handleGameState = (state: GameView) => {
            setGame(state);
            setGameMessage("");
        };
        const handleGameEnded = (reason: string) => {
            setGame(null);
            setGameMessage(reason);
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.on("chat:message", handleMessage);
        socket.on("game:state", handleGameState);
        socket.on("game:ended", handleGameEnded);
        socket.on("game:unavailable", handleGameEnded);
        socket.connect();

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            socket.off("chat:message", handleMessage);
            socket.off("game:state", handleGameState);
            socket.off("game:ended", handleGameEnded);
            socket.off("game:unavailable", handleGameEnded);
            socket.disconnect();
        };
    }, []);

    function joinRoom() {
        const room = roomId.trim();
        if (!room) {
            setError("Enter a room name.");
            return;
        }

        setError("");
        setJoining(true);
        socket.timeout(5000).emit("room:join", room, (timeoutError, response) => {
            setJoining(false);
            if (timeoutError) {
                setError("Joining the room timed out. Please try again.");
            } else if (!response.success) {
                setError(response.error || "Could not join the room.");
            } else {
                setRoomId(room);
                setJoinedRoom(room);
                setMessages([]);
            }
        });
    }

    function sendMessage() {
        const text = message.trim();
        if (!text || !joinedRoom) return;

        setError("");
        socket.timeout(5000).emit("chat:send", {
            roomId: joinedRoom,
            text
        }, (timeoutError, response) => {
            if (timeoutError) {
                setError("Sending the message timed out. Please try again.");
            } else if (!response.success) {
                setError(response.error || "Could not send the message.");
            } else {
                setMessage(previous => previous.trim() === text ? "" : previous);
            }
        });
    }

    return (
        <main className="chat">
            <h1>Multiplayer Chat</h1>
            <p role="status">Status: {connected ? "Connected" : "Disconnected"}</p>
            <p>Open another tab and join the same room to chat.</p>

            <div className="chat-controls">
                <label htmlFor="room">Room name</label>
                <input
                    id="room"
                    value={roomId}
                    maxLength={30}
                    disabled={!connected || joining || !!joinedRoom}
                    onChange={e => setRoomId(e.target.value)}
                />
                <button type="button" onClick={joinRoom} disabled={!connected || joining || !!joinedRoom}>
                    {joining ? "Joining..." : "Join room"}
                </button>
            </div>
            {joinedRoom && <p>Joined: {joinedRoom}. Refresh to switch rooms.</p>}
            {error && <p className="chat-error" role="alert">{error}</p>}

            {gameMessage && <p role="status">{gameMessage}</p>}
            {joinedRoom && game && <GameTest key={game.roomId} game={game} />}

            <div className="chat-messages" aria-label="Messages" aria-live="polite">
                {messages.length === 0 && <p>No messages yet.</p>}
                {messages.map(msg => (
                    <p key={msg.id}>
                        <strong>{msg.username}:</strong> {msg.text}
                    </p>
                ))}
            </div>

            <form className="chat-controls" onSubmit={event => {
                event.preventDefault();
                sendMessage();
            }}>
                <label htmlFor="message">Message</label>
                <input
                    id="message"
                    value={message}
                    maxLength={500}
                    disabled={!connected || !joinedRoom}
                    onChange={e => setMessage(e.target.value)}
                />
                <button type="submit" disabled={!connected || !joinedRoom || !message.trim()}>
                    Send
                </button>
            </form>
        </main>
    );
}
