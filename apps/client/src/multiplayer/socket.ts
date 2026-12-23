import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";

import type {
    ClientToServerEvents,
    ServerToClientEvents
} from "@spintheduck/shared";

export type GameSocket = Socket<
    ServerToClientEvents,
    ClientToServerEvents
>;

export function normalizeServerUrl(input: string, requireHttps: boolean): string {
    let url: URL;
    try {
        url = new URL(input.trim());
    } catch (error) {
        if (error instanceof TypeError) {
            throw new Error("Enter a full server address, including https:// or http://.");
        }
        throw error;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("The server address must use http:// or https://.");
    }
    if (requireHttps && url.protocol !== "https:") {
        throw new Error("This site requires an https:// server address.");
    }
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
        throw new Error("Enter only the server address, without credentials, a path, or a query.");
    }
    return url.origin;
}

export function createSocket(serverUrl: string): GameSocket {
    return io(serverUrl, { autoConnect: false });
}