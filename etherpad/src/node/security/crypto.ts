"use strict";
const crypto = require("crypto");
const util = require("util");
exports.hkdf = util.promisify(crypto.hkdf);
exports.randomBytes = util.promisify(crypto.randomBytes);
