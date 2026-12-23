import assert from "node:assert/strict";
import { mkdtemp, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import type { ClientToServerEvents, GameView, ServerToClientEvents } from "@spintheduck/shared";
import { createGameServer } from "../apps/server/src/server";

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function nextState(socket: TestSocket, predicate: (state: GameView) => boolean): Promise<GameView> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            socket.off("game:state", handleState);
            reject(new Error("Timed out waiting for game state"));
        }, 3000);
        function handleState(state: GameView) {
            if (predicate(state)) {
                clearTimeout(timer);
                socket.off("game:state", handleState);
                resolve(state);
            }
        }
        socket.on("game:state", handleState);
    });
}

function connect(url: string): Promise<TestSocket> {
    const socket: TestSocket = io(url, { forceNew: true, reconnection: false, timeout: 3000 });
    return new Promise((resolve, reject) => {
        socket.once("connect", () => resolve(socket));
        socket.once("connect_error", reject);
    });
}

test("two players submit private cards and resolve in join order", { timeout: 15000 }, async t => {
    const dist = await mkdtemp(join(tmpdir(), "spintheduck-test-"));
    await writeFile(join(dist, "index.html"), "<h1>Spin the Duck</h1>");
    const { httpServer: http, io: server } = createGameServer(dist, "http://localhost:5173");
    await new Promise<void>(resolve => http.listen(0, "127.0.0.1", resolve));
    const address = http.address();
    assert.ok(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}`;
    const sockets: TestSocket[] = [];
    t.after(async () => {
        for (const socket of sockets) socket.disconnect();
        await new Promise<void>(resolve => server.close(() => resolve()));
        await unlink(join(dist, "index.html"));
        await rmdir(dist);
    });

    const page = await fetch(url);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Spin the Duck/);

    const first = await connect(url);
    sockets.push(first);
    const firstWaiting = nextState(first, state => state.players.length === 1);
    assert.equal((await first.timeout(3000).emitWithAck("room:join", "test-room")).success, true);
    assert.equal((await firstWaiting).hand.length, 2);

    const second = await connect(url);
    sockets.push(second);
    const firstReady = nextState(first, state => state.players.length === 2);
    const secondReady = nextState(second, state => state.players.length === 2);
    assert.equal((await second.timeout(3000).emitWithAck("room:join", "test-room")).success, true);
    const [firstView, secondView] = await Promise.all([firstReady, secondReady]);
    assert.equal(firstView.spin, 1);
    assert.equal(secondView.results, null);
    assert.deepEqual(Object.keys(secondView.players[0]).sort(), ["hasSubmitted", "id", "username"]);

    const chatMessage = new Promise<string>(resolve => {
        second.once("chat:message", message => resolve(message.text));
    });
    assert.equal((await first.timeout(3000).emitWithAck("chat:send", {
        roomId: "test-room",
        text: "Hello"
    })).success, true);
    assert.equal(await chatMessage, "Hello");

    const outsider = await connect(url);
    sockets.push(outsider);
    assert.ok(first.id);
    const outsiderReady = nextState(outsider, state => state.roomId === first.id);
    assert.equal((await outsider.timeout(3000).emitWithAck("room:join", first.id)).success, true);
    await outsiderReady;
    const leakedStates: GameView[] = [];
    outsider.on("game:state", state => {
        if (state.roomId === "test-room") leakedStates.push(state);
    });
    const unavailable = new Promise<string>(resolve => outsider.once("game:unavailable", resolve));
    assert.equal((await outsider.timeout(3000).emitWithAck("room:join", "test-room")).success, true);
    assert.match(await unavailable, /two players/);
    const outsiderAttempt = await outsider.timeout(3000).emitWithAck("game:submit-card", {
        roomId: "test-room",
        cardId: "add-2"
    });
    assert.equal(outsiderAttempt.success, false);

    const invalid = await first.timeout(3000).emitWithAck("game:submit-card", {
        roomId: "test-room",
        cardId: "not-in-hand"
    });
    assert.equal(invalid.success, false);

    const secondSeesSubmission = nextState(second, state => state.players[0].hasSubmitted);
    assert.equal((await first.timeout(3000).emitWithAck("game:submit-card", {
        roomId: "test-room",
        cardId: "add-2"
    })).success, true);
    const waiting = await secondSeesSubmission;
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.deepEqual(leakedStates, []);
    assert.equal(waiting.spin, 1);
    assert.equal(waiting.results, null);
    assert.equal(waiting.hand.length, 2);

    const duplicate = await first.timeout(3000).emitWithAck("game:submit-card", {
        roomId: "test-room",
        cardId: "multiply-2"
    });
    assert.equal(duplicate.success, false);

    const firstFinished = nextState(first, state => state.status === "endPhase");
    const secondFinished = nextState(second, state => state.status === "endPhase");
    assert.equal((await second.timeout(3000).emitWithAck("game:submit-card", {
        roomId: "test-room",
        cardId: "multiply-2"
    })).success, true);
    const [firstResult, secondResult] = await Promise.all([firstFinished, secondFinished]);
    assert.equal(firstResult.spin, 6);
    assert.equal(secondResult.spin, 6);
    assert.deepEqual(firstResult.results?.map(result => result.card.id), ["add-2", "multiply-2"]);
    assert.deepEqual(secondResult.results, firstResult.results);

    const ended = new Promise<string>(resolve => second.once("game:ended", resolve));
    first.disconnect();
    assert.match(await ended, /disconnected/);
    second.disconnect();

    const newFirst = await connect(url);
    sockets.push(newFirst);
    const newGame = nextState(newFirst, state => state.players.length === 1);
    assert.equal((await newFirst.timeout(3000).emitWithAck("room:join", "test-room")).success, true);
    const freshState = await newGame;
    assert.equal(freshState.spin, 1);
    assert.equal(freshState.status, "decisionPhase");
});
