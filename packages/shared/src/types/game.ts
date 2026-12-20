import type { Card } from "./card";
import type { RoundState } from "./round";

export interface GameState {
    roomId: string;
    status: "decisionPhase" | "resolutionPhase" | "endPhase";

    roundNumber: number;

    players: Player[];
    
    spin: number;

    currentRound: RoundState;
}

export interface GameView {
    roomId: string;
    status: GameState["status"];
    roundNumber: number;
    spin: number;
    players: {
        id: string;
        username: string;
        hasSubmitted: boolean;
    }[];
    hand: Card[];
    submitted: boolean;
    results: {
        playerId: string;
        username: string;
        card: Card;
    }[] | null;
}

export interface Player {
    id: string;
    username: string;

    hand: Card[];

    isMonarch: boolean;

    isConnected: boolean;
}