var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var import_socket = __toESM(require("socket.io-client"));
const fetchPadSocketToken = /* @__PURE__ */ __name(async (tokenUrl) => {
  if (typeof fetch !== "function" || tokenUrl.origin !== window.location.origin) return null;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5e3) : null;
  try {
    const res = await fetch(tokenUrl.href, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller ? controller.signal : void 0
    });
    if (!res.ok) return null;
    const body = await res.json();
    return typeof body?.token === "string" ? body.token : null;
  } catch (_err) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}, "fetchPadSocketToken");
const connect = /* @__PURE__ */ __name((etherpadBaseUrl, namespace = "/", options = {}) => {
  const baseUrl = new URL(etherpadBaseUrl, window.location);
  const socketioUrl = new URL("socket.io", baseUrl);
  const namespaceUrl = new URL(namespace, new URL("/", baseUrl));
  let socketOptions = {
    path: socketioUrl.pathname,
    upgrade: true,
    transports: ["polling", "websocket"]
  };
  socketOptions = Object.assign(options, socketOptions);
  if (socketOptions.auth == null) {
    const tokenUrl = new URL("pad-socket-token", baseUrl);
    socketOptions.auth = (cb) => fetchPadSocketToken(tokenUrl).then(
      (token) => cb(token ? { padSocketToken: token } : {})
    );
  }
  const socket = (0, import_socket.default)(namespaceUrl.href, socketOptions);
  socket.on("connect_error", (error) => {
    console.log("Error connecting to pad", error);
  });
  return socket;
}, "connect");
if (typeof exports === "object") {
  exports.connect = connect;
} else {
  window.socketio = { connect };
}
