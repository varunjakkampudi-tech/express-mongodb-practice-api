const assert = require("node:assert/strict");
const { setImmediate } = require("node:timers/promises");
const { test } = require("node:test");

const { startServer } = require("../server");

test("startup waits for the database before serving the local status route", { timeout: 5000 }, async (t) => {
    let connected;
    const pending = new Promise((resolve) => { connected = resolve; });
    let started = false;
    const promise = startServer({ connect: () => pending, port: 0 }).then((listener) => {
        started = true;
        return listener;
    });
    await setImmediate();
    assert.equal(started, false);

    connected();
    const listener = await promise;
    t.after(() => new Promise((resolve, reject) => {
        listener.close((error) => error ? reject(error) : resolve());
    }));

    const address = listener.address();
    assert.equal(address.address, "127.0.0.1");
    const response = await fetch(`http://127.0.0.1:${address.port}/`);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "server is running");
});

test("database startup failure rejects server startup without a listener", async () => {
    const failure = new Error("synthetic startup failure");
    await assert.rejects(startServer({
        connect: async () => { throw failure; },
        port: 0,
    }), failure);
});
