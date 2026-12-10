const express = require('express');
const mongoose = require('mongoose');
const original = express.application.listen;
express.application.listen = function (_port, host) {
  const server = original.call(this, 0, host);
  const close = server.close;
  server.close = function (cb) {
    if (process.env.LAB_SHUTDOWN_TEST_SCENARIO === 'stuck-http') return this;
    return close.call(this, (error) => {
      console.log('TEST_HTTP_CLOSED');
      cb(error);
    });
  };
  server.on('listening', () => setImmediate(() => {
    console.log('TEST_SIGNAL_HANDLERS=' + process.listenerCount(process.env.LAB_SHUTDOWN_TEST_SIGNAL));
    process.emit(process.env.LAB_SHUTDOWN_TEST_SIGNAL);
    process.emit(process.env.LAB_SHUTDOWN_TEST_SIGNAL);
    if (process.listenerCount(process.env.LAB_SHUTDOWN_TEST_SIGNAL) === 0) {
      console.log('TEST_BASELINE_NO_CLEANUP');
      process.exit(88);
    }
  }));
  return server;
};
mongoose.connect = async () => mongoose;
mongoose.disconnect = async () => {
  if (process.env.LAB_SHUTDOWN_TEST_SCENARIO === 'db-failure') {
    throw new Error('TEST_DRIVER_SECRET');
  }
  console.log('TEST_DB_DISCONNECTED');
};
