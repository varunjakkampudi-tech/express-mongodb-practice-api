const assert = require("node:assert/strict");
const { test } = require("node:test");
const { startServer } = require("../server");

test("unknown database API routes return JSON without replacing existing routes", { timeout: 5000 }, async (t) => {
    const listener = await startServer({ connect: async () => {}, port: 0 });
    t.after(() => new Promise((resolve, reject) => {
        listener.close((error) => error ? reject(error) : resolve());
    }));
    const base = `http://127.0.0.1:${listener.address().port}`;

    for (const [method, path] of [["GET", "/db"], ["GET", "/db/4/extra"], ["PATCH", "/db/4"]]) {
        const response = await fetch(base + path, { method });
        assert.equal(response.status, 404);
        assert.match(response.headers.get("content-type"), /^application\/json\b/);
        assert.deepEqual(await response.json(), { error: "Database API route not found" });
    }

    const matched = await fetch(base + "/db/4");
    assert.equal(matched.status, 401);
    assert.deepEqual(await matched.json(), { error: "Invalid login" });

    const options = await fetch(base + "/db/4", { method: "OPTIONS" });
    assert.equal(options.status, 200);
    assert.ok(options.headers.get("allow").split(/,\s*/).includes("GET"));
    await options.text();

    const smoke = await fetch(base + "/");
    assert.equal(smoke.status, 200);
    assert.equal(await smoke.text(), "server is running");

    const unrelated = await fetch(base + "/db-other");
    assert.equal(unrelated.status, 404);
    assert.match(unrelated.headers.get("content-type"), /^text\/html\b/);
    await unrelated.text();
});
