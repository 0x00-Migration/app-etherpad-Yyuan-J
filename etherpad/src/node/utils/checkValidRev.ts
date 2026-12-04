"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const CustomError = require("../utils/customError");
const checkValidRev = /* @__PURE__ */ __name((rev) => {
  if (typeof rev !== "number") {
    rev = parseInt(rev, 10);
  }
  if (isNaN(rev)) {
    throw new CustomError("rev is not a number", "apierror");
  }
  if (rev < 0) {
    throw new CustomError("rev is not a negative number", "apierror");
  }
  if (!isInt(rev)) {
    throw new CustomError("rev is a float value", "apierror");
  }
  return rev;
}, "checkValidRev");
const isInt = /* @__PURE__ */ __name((value) => parseFloat(String(value)) === parseInt(String(value), 10) && !isNaN(value), "isInt");
exports.isInt = isInt;
exports.checkValidRev = checkValidRev;
