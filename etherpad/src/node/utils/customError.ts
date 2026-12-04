"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
class CustomError extends Error {
  static {
    __name(this, "CustomError");
  }
  /**
   * Creates an instance of CustomError.
   * @param {string} message
   * @param {string} [name='Error'] a custom name for the error object
   * @memberof CustomError
   */
  constructor(message, name = "Error") {
    super(message);
    this.name = name;
    Error.captureStackTrace(this, this.constructor);
  }
}
module.exports = CustomError;
