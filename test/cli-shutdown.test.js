const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { test } = require("node:test");

const root = path.resolve(__dirname, "..");
const preload = path.join(root, "test-fixtures", "cli-signal-probe.cjs");

function runCli(signal, scenario = "normal") {
    const child = spawnSync(process.execPath, ["--require", preload, "server.js"], {
        cwd: root,
        env: {
            ...(process.env.SystemRoot && { SystemRoot: process.env.SystemRoot }),
            LAB_SHUTDOWN_TEST_SIGNAL: signal,
            LAB_SHUTDOWN_TEST_SCENARIO: scenario,
            MONGODB_URI: "mongodb://127.0.0.1:1",
            DB_NAME: "synthetic_shutdown_probe"
        },
        encoding: "utf8",
        timeout: 15000
    });
    assert.ifError(child.error);
    assert.equal(child.signal, null);
    return child;
}

for (const signal of ["SIGINT", "SIGTERM"]) {
    test(`CLI handles repeated ${signal}: stop loopback HTTP, then disconnect once`, () => {
        const child = runCli(signal);
        assert.equal(child.status, 0, child.stdout + child.stderr);
        assert.deepEqual(
            child.stdout.match(/TEST_HTTP_CLOSED|TEST_DB_DISCONNECTED/g),
            ["TEST_HTTP_CLOSED", "TEST_DB_DISCONNECTED"]
        );
    });
}

test("CLI reports a generic error when MongoDB disconnect fails", () => {
    const child = runCli("SIGINT", "db-failure");
    assert.equal(child.status, 1, child.stdout + child.stderr);
    assert.match(child.stdout, /TEST_HTTP_CLOSED/);
    assert.match(child.stderr, /Could not shut down the lab cleanly/);
    assert.doesNotMatch(child.stdout + child.stderr, /TEST_DRIVER_SECRET/);
});

test("CLI exits nonzero when HTTP does not close before the deadline", () => {
    const child = runCli("SIGTERM", "stuck-http");
    assert.equal(child.status, 1, child.stdout + child.stderr);
    assert.match(child.stderr, /did not shut down within 5 seconds/);
    assert.doesNotMatch(child.stdout, /TEST_DB_DISCONNECTED/);
});

test("CLI does not start listening after an interrupt during MongoDB startup", () => {
    const child = runCli("SIGINT", "startup-interrupt");
    assert.equal(child.status, 0, child.stdout + child.stderr);
    assert.deepEqual(
        child.stdout.match(/TEST_CONNECT_PENDING|TEST_CONNECT_RESOLVED|TEST_DB_DISCONNECTED|TEST_HTTP_LISTEN_CALLED/g),
        ["TEST_CONNECT_PENDING", "TEST_CONNECT_RESOLVED", "TEST_DB_DISCONNECTED"]
    );
    assert.doesNotMatch(child.stdout, /MongoDB connected/);
});

test("CLI lets an in-flight loopback HTTP response finish before disconnecting", () => {
    const child = runCli("SIGTERM", "active-request");
    assert.equal(child.status, 0, child.stdout + child.stderr);
    assert.match(child.stdout, /TEST_HTTP_BODY=start-end/);
    assert.deepEqual(
        child.stdout.match(/TEST_HTTP_RECEIVED_FIRST_CHUNK|TEST_HTTP_RESPONSE_FINISHED|TEST_HTTP_CLOSED|TEST_DB_DISCONNECTED/g),
        ["TEST_HTTP_RECEIVED_FIRST_CHUNK", "TEST_HTTP_RESPONSE_FINISHED", "TEST_HTTP_CLOSED", "TEST_DB_DISCONNECTED"]
    );
});
