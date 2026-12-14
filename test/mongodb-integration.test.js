'use strict';
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const { MongoClient } = require('mongodb');
const mongoose = require('mongoose');
const { startServer } = require('../server');
const User = require('../models/User');

const port = process.env.MONGODB_TEST_PORT;
test('disposable MongoDB and loopback Express implement the CRUD teaching contract', {
    skip: !port && 'Requires a separately started disposable MongoDB instance',
}, async (t) => {
    assert.match(port, /^[0-9]{4,5}$/);
    assert.ok(Number(port) >= 1024 && Number(port) <= 65535 && Number(port) !== 27017,
        'Use a separate disposable MongoDB port, never the standard server port');

    const uri = 'mongodb://127.0.0.1:' + port;
    const dbName = 'disposable_practice_' + randomUUID().replaceAll('-', '');
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 });
    let server;
    t.after(async () => {
        try {
            if (server) await new Promise((resolve, reject) => {
                server.close(error => error ? reject(error) : resolve());
            });
        } finally {
            await client.close();
            await mongoose.disconnect();
        }
    });
    const admin = client.db('admin');
    assert.equal((await admin.command({ ping: 1 })).ok, 1);
    const inventory = await admin.command({ listDatabases: 1, nameOnly: true, filter: { name: dbName } });
    assert.deepEqual(inventory.databases, [], 'The disposable random database must be new');

    server = await startServer({
        port: 0,
        connect: () => mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 6000 }),
    });
    await User.init();
    assert.equal(server.address().address, '127.0.0.1');
    const base = 'http://127.0.0.1:' + server.address().port;
    assert.equal(await (await fetch(base + '/')).text(), 'server is running');

    const demo = (suffix, method, payload) => fetch(base + '/db' + suffix, {
        method,
        headers: { authorization: 'varun', 'Content-Type': 'application/json' },
        body: payload ? JSON.stringify(payload) : undefined,
    });
    for (const payload of [undefined, {}, []]) {
        const invalid = await demo('', 'POST', payload);
        assert.equal(invalid.status, 400);
        assert.deepEqual(await invalid.json(), { error: 'A user body with at least one field is required' });
    }

    const fixture = { id: 4, username: 'fixture', email: 'fixture@example.test', password: 'fixture-only' };
    const blankName = await demo('', 'POST', { ...fixture, username: '   ' });
    assert.equal(blankName.status, 400);
    assert.deepEqual(await blankName.json(), { error: 'Invalid user data' });

    const created = await demo('', 'POST', fixture);
    assert.equal(created.status, 201);
    const createdUser = await created.json();
    assert.equal(createdUser.username, fixture.username);
    assert.equal(Object.hasOwn(createdUser, 'password'), false);

    const empty = await demo('/4', 'PUT', {});
    assert.equal(empty.status, 400);
    assert.deepEqual(await empty.json(), { error: 'An update body with at least one field is required' });
    assert.deepEqual(await (await demo('/4', 'GET')).json(), createdUser);

    const blankUpdate = await demo('/4', 'PUT', { username: '\t\t\t' });
    assert.equal(blankUpdate.status, 400);
    assert.deepEqual(await blankUpdate.json(), { error: 'Invalid user data' });
    assert.deepEqual(await (await demo('/4', 'GET')).json(), createdUser);

    const updated = await demo('/4', 'PUT', { email: 'changed@example.test' });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).email, 'changed@example.test');
    const stored = await client.db(dbName).collection(User.collection.collectionName).findOne({ id: 4 });
    assert.equal(stored.email, 'changed@example.test');

    const read = await demo('/4', 'GET');
    assert.equal(read.status, 200);
    assert.equal(Object.hasOwn(await read.json(), 'password'), false);
    const duplicate = await demo('', 'POST', { ...fixture, username: 'other-fixture' });
    assert.equal(duplicate.status, 409);
    assert.deepEqual(await duplicate.json(), { error: 'A user with those details already exists' });

    const removed = await demo('/4', 'DELETE');
    assert.equal(removed.status, 200);
    assert.equal((await removed.json()).deletedCount, 1);
    assert.equal((await demo('/4', 'GET')).status, 404);
});
