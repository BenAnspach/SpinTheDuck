import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeServerUrl } from "../apps/client/src/multiplayer/socket";

test("accepts and normalizes server origins", () => {
    assert.equal(normalizeServerUrl(" https://example.com/ ", true), "https://example.com");
    assert.equal(normalizeServerUrl("http://localhost:3001", false), "http://localhost:3001");
});

test("rejects invalid addresses and insecure servers on HTTPS pages", () => {
    assert.throws(() => normalizeServerUrl("example.com", false), /full server address/);
    assert.throws(() => normalizeServerUrl("ftp://example.com", false), /http/);
    assert.throws(() => normalizeServerUrl("http://example.com", true), /requires an https/);
    assert.throws(() => normalizeServerUrl("https://example.com/game", true), /only the server address/);
    assert.throws(() => normalizeServerUrl("https://user:pass@example.com", true), /credentials/);
});
