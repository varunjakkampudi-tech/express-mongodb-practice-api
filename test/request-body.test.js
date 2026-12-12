const assert = require("node:assert/strict");
const { test } = require("node:test");
const { startServer } = require("../server");

test("the HTTP app returns stable JSON for body parsing failures and remains usable", { timeout: 5000 }, async (t) => {
    const listener = await startServer({ connect: async () => {}, port: 0 });
    t.after(() => new Promise((resolve, reject) => {
        listener.close((error) => error ? reject(error) : resolve());
    }));
    const base = `http://127.0.0.1:${listener.address().port}`;
    const examples = [
        ["POST", "/db", "application/json", '{"username":', 400, "Invalid request body"],
        ["PUT", "/db/4", "application/json", JSON.stringify({ username: "x".repeat(103_000) }), 413, "Request body is too large"],
        ["POST", "/db", "application/json; charset=iso-8859-1", "{}", 415, "Unsupported request body encoding"],
        ["POST", "/db", "application/x-www-form-urlencoded", new URLSearchParams(Array.from({ length: 1_001 }, (_, i) => [`field${i}`, "x"])), 413, "Request body is too large"],
        ["POST", "/db", "application/json", "{}", 401, "Invalid login"],
        ["POST", "/db", "application/x-www-form-urlencoded", "username=sample", 401, "Invalid login"],
    ];
    for (const [method, path, type, body, status, error] of examples) {
        await t.test(`${method} ${path} ${type} returns ${status}`, async () => {
            const response = await fetch(base + path, {
                method,
                headers: { "Content-Type": type },
                body,
            });
            assert.equal(response.status, status);
            assert.match(response.headers.get("content-type"), /^application\/json\b/);
            assert.deepEqual(await response.json(), { error });
        });
    }

    const status = await fetch(base + "/");
    assert.equal(status.status, 200);
    assert.equal(await status.text(), "server is running");
});
