import type { JoinRoomResponse } from "../types/messaging";

export interface ClientToServerEvents {
    "room:join": (
        roomId: string,
        callback: (response: JoinRoomResponse) => void
    ) => void;

    "chat:send": (
        data: {
            roomId: string,
            text: string;
        },
        callback: (response: JoinRoomResponse) => void
    ) => void;

    "game:submit-card": (
        data: { roomId: string; cardId: string },
        callback: (response: JoinRoomResponse) => void
    ) => void;
}