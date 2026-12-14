const assert = require("node:assert/strict");
const { test } = require("node:test");
const User = require("../models/User");

test("username requires a non-whitespace character without altering valid names", async () => {
    for (const username of ["   ", "\t\r\n", "\u00a0\u00a0\u00a0"]) {
        const invalid = new User({ id: 4, username, password: "fixture-only" });
        await assert.rejects(invalid.validate(), error => error.errors?.username?.kind === "regexp");
    }
    const valid = new User({ id: 4, username: " Ada ", password: "fixture-only" });
    await valid.validate();
    assert.equal(valid.username, " Ada ");
});
