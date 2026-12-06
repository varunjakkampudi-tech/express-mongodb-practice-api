const assert = require("node:assert/strict");
const { test } = require("node:test");

// Stub the database model before loading the real controller. The cache is
// restored immediately; this test file does not connect to MongoDB.
const modelPath = require.resolve("../models/User");
const priorModel = require.cache[modelPath];
const users = {};
require.cache[modelPath] = { id: modelPath, filename: modelPath, loaded: true, exports: users };
let updateUser;
try {
    ({ updateUser } = require("../controllers/userController"));
} finally {
    if (priorModel) require.cache[modelPath] = priorModel;
    else delete require.cache[modelPath];
}

function response() {
    return {
        statusCode: null,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(value) { this.body = value; return this; }
    };
}

test("update returns HTTP 200 and the persisted user", async () => {
    const body = { username: "example" };
    const persisted = { id: 4, ...body };
    let query;
    users.findOneAndUpdate = async (...args) => { query = args; return persisted; };

    const res = response();
    await updateUser({ params: { id: "4" }, body }, res);

    assert.deepEqual(query, [{ id: "4" }, body, { returnDocument: "after", runValidators: true }]);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, persisted);
});

test("update of a missing user still returns HTTP 404", async () => {
    users.findOneAndUpdate = async () => null;

    const res = response();
    await updateUser({ params: { id: "99" }, body: {} }, res);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: "User not found" });
});
