import type { Card } from "./card";

export interface RoundState {
    phase: "selecting" | "revealing" | "resolving" | "complete";

    submissions: Record<string, Card | null>;

    revealedCards: Record<string, Card>;
}