const assert = require("node:assert/strict");
const { test } = require("node:test");

// Stub the database model before loading the real controller. The cache is
// restored immediately; this test file does not connect to MongoDB.
const modelPath = require.resolve("../models/User");
const priorModel = require.cache[modelPath];
const users = {};
require.cache[modelPath] = { id: modelPath, filename: modelPath, loaded: true, exports: users };
let getUserById, createUser, updateUser, deleteUser;
try {
    ({ getUserById, createUser, updateUser, deleteUser } = require("../controllers/userController"));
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
    await updateUser({ params: { id: "99" }, body: { username: "example" } }, res);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: "User not found" });
});

test("read, create and update return only documented public user fields", async () => {
    const synthetic = {
        _id: "opaque-record-id", __v: 0, id: 4, username: "example",
        email: "sample@example.test", password: "fixture-123", internalMetadata: "not public"
    };
    const expected = {
        _id: synthetic._id, __v: 0, id: 4, username: "example", email: "sample@example.test"
    };
    const document = { toObject() { return synthetic; } };
    users.findOne = users.create = users.findOneAndUpdate = async () => document;
    for (const [handler, status] of [[getUserById, 200], [createUser, 201], [updateUser, 200]]) {
        const res = response();
        await handler({ params: { id: "4" }, body: synthetic }, res);
        assert.equal(res.statusCode, status);
        assert.deepEqual(res.body, expected);
        assert.equal(synthetic.password, "fixture-123", "serialization must not mutate stored data");
    }
});

test("datastore failures return stable public errors without internal text", async () => {
    const req = { params: { id: "4" }, body: { username: "example" } };
    const syntheticDetail = "Synthetic private database details";
    const cases = [
        [users, "findOne", getUserById, new Error(syntheticDetail), 500, "Unable to process the user request"],
        [users, "create", createUser, Object.assign(new Error(syntheticDetail), { code: 11000 }), 409, "A user with those details already exists"],
        [users, "findOneAndUpdate", updateUser, Object.assign(new Error(syntheticDetail), { name: "ValidationError" }), 400, "Invalid user data"],
        [users, "deleteOne", deleteUser, Object.assign(new Error(syntheticDetail), { name: "CastError" }), 400, "Invalid user data"]
    ];
    for (const [model, method, handler, error, status, message] of cases) {
        model[method] = async () => { throw error; };
        const res = response();
        await handler(req, res);
        assert.equal(res.statusCode, status);
        assert.deepEqual(res.body, { error: message });
    }
});

test("delete preserves the documented deletion result, not a user document", async () => {
    users.deleteOne = async () => ({ acknowledged: true, deletedCount: 1 });
    const res = response();
    await deleteUser({ params: { id: "4" } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { acknowledged: true, deletedCount: 1 });
});

test("loopback update rejects an absent or empty body before asking the model to save", async (t) => {
    const { startServer } = require("../server");
    let modelCalls = 0;
    users.findOneAndUpdate = async () => {
        modelCalls++;
        return { id: 4, username: "example" };
    };
    const listener = await startServer({ connect: async () => {}, port: 0 });
    t.after(() => new Promise((resolve, reject) => {
        listener.close((error) => error ? reject(error) : resolve());
    }));
    const address = listener.address();
    assert.equal(address.address, "127.0.0.1");
    const url = `http://127.0.0.1:${address.port}/db/4`;
    for (const body of [undefined, "{}", "[]"]) {
        const headers = { authorization: "varun" };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        const response = await fetch(url, { method: "PUT", headers, body });
        assert.equal(response.status, 400);
        assert.deepEqual(await response.json(), {
            error: "An update body with at least one field is required"
        });
    }
    assert.equal(modelCalls, 0);
});

test("loopback create requires a nonempty user object before writing", async (t) => {
    const { startServer } = require("../server");
    const writes = [];
    users.create = async (payload) => {
        writes.push(payload);
        return { ...payload, _id: "fixture-created" };
    };
    const listener = await startServer({ connect: async () => {}, port: 0 });
    t.after(() => new Promise((resolve, reject) => {
        listener.close((error) => error ? reject(error) : resolve());
    }));
    const url = `http://127.0.0.1:${listener.address().port}/db`;
    const send = (body) => fetch(url, {
        method: "POST",
        headers: { authorization: "varun", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        body,
    });
    for (const body of [undefined, "{}", "[]"]) {
        const invalid = await send(body);
        assert.equal(invalid.status, 400);
        assert.deepEqual(await invalid.json(), { error: "A user body with at least one field is required" });
    }
    assert.deepEqual(writes, []);

    const user = { id: 8, username: "fixture", password: "fixture-only" };
    const created = await send(JSON.stringify(user));
    assert.equal(created.status, 201);
    assert.deepEqual(await created.json(), { _id: "fixture-created", id: 8, username: "fixture" });
    assert.deepEqual(writes, [user]);
});
