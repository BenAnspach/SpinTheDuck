import type { ChatMessage } from "../types/messaging";
import type { GameView } from "../types/game";

export interface ServerToClientEvents {
    "chat:message": (message: ChatMessage) => void;
    "game:state": (state: GameView) => void;
    "game:ended": (reason: string) => void;
    "game:unavailable": (reason: string) => void;

    "player:joined": (data: {
        playerId: string;
        username: string;
    }) => void;

    "player:left": (data: {
        playerId: string;
    }) => void;
}