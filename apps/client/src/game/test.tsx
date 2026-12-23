import { useEffect, useState } from "react";
import { createSocket, normalizeServerUrl } from "../multiplayer/socket";
import GameTest from "./GameTest";

import type { ChatMessage, GameView } from "@spintheduck/shared";

const serverStorageKey = "spintheduck-server-url";

export default function MultiplayerTest() {
    const [savedServer] = useState(() => {
        try {
            const value = window.sessionStorage.getItem(serverStorageKey);
            return {
                url: value ? normalizeServerUrl(value, window.location.protocol === "https:") : "",
                warning: ""
            };
        } catch (error) {
            if (error instanceof Error) {
                return { url: "", warning: "Could not restore the saved server address." };
            }
            throw error;
        }
    });
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    const defaultServer = import.meta.env.PROD
        ? import.meta.env.VITE_SERVER_URL || window.location.origin
        : savedServer.url || import.meta.env.VITE_SERVER_URL ||
          (isLocal && window.location.protocol === "http:" ? "http://localhost:3001" : "");
    const [serverAddress, setServerAddress] = useState(defaultServer);
    const [addressError, setAddressError] = useState("");
    const [storageWarning, setStorageWarning] = useState(savedServer.warning);
    const [connection, setConnection] = useState<{ url: string; attempt: number } | null>(
        defaultServer ? { url: defaultServer, attempt: 0 } : null
    );

    function connectToServer() {
        let url: string;
        try {
            url = normalizeServerUrl(serverAddress, window.location.protocol === "https:");
        } catch (error) {
            if (error instanceof Error) {
                setAddressError(error.message);
                return;
            }
            throw error;
        }
        try {
            window.sessionStorage.setItem(serverStorageKey, url);
            setStorageWarning("");
        } catch (error) {
            if (error instanceof Error) {
                setStorageWarning("Could not save the server address; enter it again after refreshing.");
            } else {
                throw error;
            }
        }
        setServerAddress(url);
        setAddressError("");
        setConnection(previous => ({ url, attempt: (previous?.attempt ?? 0) + 1 }));
    }

    return (
        <main className="chat">
            <h1>Multiplayer Chat</h1>
            {import.meta.env.DEV && <>
            <form className="chat-controls" onSubmit={event => {
                event.preventDefault();
                connectToServer();
            }}>
                <label htmlFor="server-address">Server address</label>
                <input
                    id="server-address"
                    value={serverAddress}
                    onChange={event => setServerAddress(event.target.value)}
                    placeholder="https://your-host.trycloudflare.com"
                />
                <button type="submit">Connect</button>
            </form>
            <p>Changing servers disconnects you and ends your current game.</p>
            {addressError && <p className="chat-error" role="alert">{addressError}</p>}
            {storageWarning && <p role="status">{storageWarning}</p>}
            </>}
            {connection
                ? <RoomConnection key={connection.attempt} serverUrl={connection.url} />
                : <p role="status">Enter the host's server address to connect.</p>}
        </main>
    );
}

function RoomConnection({ serverUrl }: { serverUrl: string }) {
    const [socket] = useState(() => createSocket(serverUrl));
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
            setError("Cannot connect to the server. Check the address, server, and allowed client origin.");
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
    }, [socket]);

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
        <>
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
            {joinedRoom && game && <GameTest key={game.roomId} game={game} socket={socket} />}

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
        </>
    );
}
