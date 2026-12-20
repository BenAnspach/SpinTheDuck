import type { Card } from "@spintheduck/shared";

export function applyCardEffect(
    card: Card,
    targetValue: number
): number {
    switch (card.effect) {
        case "add":
            return targetValue + card.amount;
        case "multiply":
            return targetValue * card.amount;
        case "reveal":
            throw new Error("The reveal effect is not implemented yet");
    }
}