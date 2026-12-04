"use strict";
const stats = require("../../stats");
exports.expressCreateServer = (hook_name, args, cb) => {
  exports.app = args.app;
  args.app.use((err, req, res, next) => {
    res.status(500).send({ error: "Sorry, something bad happened!" });
    console.error(err.stack ? err.stack : err.toString());
    stats.meter("http500").mark();
  });
  return cb();
};
