import type { GameState, GameView } from "@spintheduck/shared";
import { baseDeck } from "./baseDeck";
import { applyCardEffect } from "./cardEffects";

export class GameActionError extends Error {}

export function createGame(roomId: string): GameState {
    return {
        roomId,
        status: "decisionPhase",
        roundNumber: 1,
        players: [],
        spin: 1,
        currentRound: {
            phase: "selecting",
            submissions: {},
            revealedCards: {}
        }
    };
}

export function addPlayer(game: GameState, id: string, username: string): boolean {
    if (game.players.some(player => player.id === id)) return true;
    if (game.players.length >= 2 || game.status !== "decisionPhase") return false;

    game.players.push({
        id,
        username,
        hand: baseDeck.map(card => ({ ...card })),
        isMonarch: false,
        isConnected: true
    });
    return true;
}

export function getGameView(game: GameState, playerId: string): GameView {
    const player = game.players.find(candidate => candidate.id === playerId);
    if (!player) throw new Error("Player not found");

    return {
        roomId: game.roomId,
        status: game.status,
        roundNumber: game.roundNumber,
        spin: game.spin,
        players: game.players.map(candidate => ({
            id: candidate.id,
            username: candidate.username,
            hasSubmitted: game.currentRound.submissions[candidate.id] != null
        })),
        hand: player.hand,
        submitted: game.currentRound.submissions[playerId] != null,
        results: game.status === "endPhase"
            ? game.players.map(candidate => ({
                playerId: candidate.id,
                username: candidate.username,
                card: game.currentRound.revealedCards[candidate.id]
            }))
            : null
    };
}

export function submitCard(game: GameState, playerId: string, cardId: string): void {
    if (game.status !== "decisionPhase") {
        throw new GameActionError("Cards cannot be submitted right now");
    }
    if (game.players.length !== 2) {
        throw new GameActionError("Waiting for another player");
    }

    const player = game.players.find(candidate => candidate.id === playerId);
    if (!player) throw new GameActionError("Player not found");
    if (game.currentRound.submissions[playerId]) {
        throw new GameActionError("Player already submitted a card");
    }

    const cardIndex = player.hand.findIndex(card => card.id === cardId);
    if (cardIndex === -1) throw new GameActionError("Card not in hand");
    const card = player.hand[cardIndex];
    if (card.effect === "reveal") {
        throw new GameActionError("The reveal effect is not implemented yet");
    }

    player.hand.splice(cardIndex, 1);
    game.currentRound.submissions[playerId] = card;

    if (game.players.every(candidate => game.currentRound.submissions[candidate.id] != null)) {
        game.status = "resolutionPhase";
        game.currentRound.phase = "resolving";
        for (const candidate of game.players) {
            const submitted = game.currentRound.submissions[candidate.id];
            if (!submitted) throw new Error("Missing submitted card");
            game.spin = applyCardEffect(submitted, game.spin);
            game.currentRound.revealedCards[candidate.id] = submitted;
        }
        game.currentRound.phase = "complete";
        game.status = "endPhase";
    }
}
