import { useState } from "react";
import type { GameView } from "@spintheduck/shared";
import type { GameSocket } from "../multiplayer/socket";

interface GameTestProps {
    game: GameView;
    socket: GameSocket;
}

export default function GameTest({ game, socket }: GameTestProps) {
    const [selectedCard, setSelectedCard] = useState("");
    const [pending, setPending] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [error, setError] = useState("");
    const canSubmit = game.players.length === 2 &&
        game.status === "decisionPhase" && !game.submitted && !confirmed;

    function confirmCard() {
        if (!canSubmit || !game.hand.some(card => card.id === selectedCard)) return;
        setPending(true);
        setError("");
        socket.timeout(5000).emit("game:submit-card", {
            roomId: game.roomId,
            cardId: selectedCard
        }, (timeoutError, response) => {
            setPending(false);
            if (timeoutError) {
                setError("Submission timed out. Check the game status before retrying.");
            } else if (!response.success) {
                setError(response.error || "Could not submit the card.");
            } else {
                setConfirmed(true);
            }
        });
    }

    return (
        <section className="game" aria-label="Game">
            <h2>Game</h2>
            <p>Round {game.roundNumber} · Spin: <strong>{game.spin}</strong></p>
            {game.players.length < 2 && <p>Waiting for another player to join.</p>}
            <ul>
                {game.players.map(player => (
                    <li key={player.id}>
                        {player.username}: {player.hasSubmitted ? "card submitted" : "choosing"}
                    </li>
                ))}
            </ul>

            {game.status === "decisionPhase" && (
                <>
                    <h3>Your hand</h3>
                    <div className="game-cards">
                        {game.hand.map(card => (
                            <button
                                key={card.id}
                                type="button"
                                aria-pressed={selectedCard === card.id}
                                disabled={!canSubmit || pending}
                                onClick={() => setSelectedCard(card.id)}
                            >
                                {card.name}
                            </button>
                        ))}
                    </div>
                    {game.submitted || confirmed
                        ? <p>Card confirmed. Waiting for the other player.</p>
                        : <button
                            type="button"
                            onClick={confirmCard}
                            disabled={!canSubmit || pending || !selectedCard}
                        >
                            {pending ? "Confirming..." : "Confirm card"}
                        </button>}
                </>
            )}

            {game.results && (
                <>
                    <h3>Round complete</h3>
                    <p>Cards resolved in player join order:</p>
                    <ol>
                        {game.results.map(result => (
                            <li key={result.playerId}>{result.username}: {result.card.name}</li>
                        ))}
                    </ol>
                    <p>Refresh both tabs to play again.</p>
                </>
            )}
            {error && <p className="chat-error" role="alert">{error}</p>}
        </section>
    );
}
