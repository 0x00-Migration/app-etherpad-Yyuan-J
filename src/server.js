// Backend entry of Etherpad for Dopame OS.
//
// It runs the real Etherpad server (etherpad/, built from upstream/ by scripts/build.mjs)
// in this process. Etherpad calls listen(9001); the runtime's preload turns that into the
// app's private socket, and the window opens "/" from it (entry "/" in acde.config.jsonc),
// so every Etherpad page, its Socket.IO connection and its exports come from here.
//
// Everything Etherpad writes goes to the app's data folder (ACDE_APP_DATA): its settings,
// the pad database and its session key. The package itself stays read-only.
import Module, { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";

const startingPage = `<!doctype html>
<html><head><meta charset="utf-8">
<meta name="color-scheme" content="light dark"><title>Etherpad</title>
<style>
  html, body { height: 100%; margin: 0 }
  body { display: grid; place-items: center; font: 15px/1.5 system-ui, sans-serif;
         background: #f2f3f4; color: #485365 }
  @media (prefers-color-scheme: dark) { body { background: #1f2125; color: #c9ced6 } }
  .box { text-align: center }
  .dot { display: inline-block; width: 8px; height: 8px; margin: 0 3px; border-radius: 50%;
         background: #64d29b; animation: b 1.2s infinite ease-in-out both }
  .dot:nth-child(2) { animation-delay: .15s } .dot:nth-child(3) { animation-delay: .3s }
  @keyframes b { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
  @media (prefers-reduced-motion: reduce) { .dot { animation: none } }
  h1 { margin: 14px 0 4px; font-size: 18px; font-weight: 600 }
  p { margin: 0; opacity: .75 }
</style></head>
<body><div class="box" role="status">
  <div><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>
  <h1>Etherpad 正在启动 · Etherpad is starting</h1>
  <p>第一次打开要多等一会儿 · The first start takes a little longer</p>
</div>
<script>
  // Ask again every 2 s; once Etherpad answers, show the page the window was opened on.
  const again = async () => {
    try {
      const answer = await fetch(location.href, { cache: "no-store" });
      if (answer.status !== 503) return location.reload();
    } catch {}
    setTimeout(again, 2000);
  };
  setTimeout(again, 2000);
</script></body></html>`;

const here = import.meta.dir ?? dirname(fileURLToPath(import.meta.url));
// In the project this file is src/server.js; in the package backend/src/server.js, with
// etherpad/ copied next to it (backend.files). Both are ../etherpad.
const etherpad = join(here, "..", "etherpad");
const data = process.env.ACDE_APP_DATA || join(etherpad, "var");
mkdirSync(data, { recursive: true });

const settingsFile = join(data, "settings.json");
if (!existsSync(settingsFile)) {
	// Only what differs from Etherpad's defaults (src/node/utils/Settings.ts).
	const settings = {
		title: "Etherpad",
		ip: "127.0.0.1",
		port: 9001,
		dbType: "dirty",
		dbSettings: { filename: join(data, "pads.db") },
		skinName: "colibris",
		// No version checks or plugin catalog from etherpad.org: the app is updated with
		// its package, not by Etherpad's self-updater (which needs git and pnpm).
		privacy: { updateCheck: false, pluginCatalog: false },
		updates: { tier: "off" },
		enableMetrics: false,
		showSettingsInAdminPage: false,
		loglevel: "WARN",
		logLayoutType: "basic",
	};
	writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + "\n");
}
const credentialsFile = join(data, "credentials.json");
if (!existsSync(credentialsFile)) writeFileSync(credentialsFile, "{}\n");

// Etherpad reads its file locations from the command line (src/node/utils/Cli.ts).
const entry = join(etherpad, "src", "node", "server.ts");
process.argv = [
	process.argv[0],
	entry,
	"--settings", settingsFile,
	"--credentials", credentialsFile,
	"--sessionkey", join(data, "SESSIONKEY.txt"),
	"--apikey", join(data, "APIKEY.txt"),
];
process.env.NODE_ENV ||= "production";

// Etherpad loads its own modules by package name ("ep_etherpad-lite/node/utils/Settings",
// and the hooks listed in src/ep.json). Upstream a pnpm workspace link makes
// node_modules/ep_etherpad-lite lead to src/; a link in the package would have to point
// outside it, so the name is resolved here instead (patch 0002 does the same for
// Etherpad's templates and its client bundling).
const ownName = "ep_etherpad-lite/";
const ownDir = join(etherpad, "src");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
	if (typeof request === "string" && request.startsWith(ownName)) {
		request = join(ownDir, request.slice(ownName.length));
	}
	return resolveFilename.call(this, request, ...rest);
};

// Etherpad takes a while to start (it bundles its client code first): up to a minute on a
// cold disk. The window asks for "/" as soon as it opens and does not ask again when the
// backend is not there yet, so a small page answers at once on the same port and reloads
// itself; when Etherpad calls listen(), this page steps aside and Etherpad takes the port.
const placeholder = http.createServer((request, response) => {
	response.writeHead(503, {
		"content-type": "text/html; charset=utf-8",
		"cache-control": "no-store",
		"retry-after": "2",
	});
	response.end(startingPage);
});
placeholder.listen(9001, "127.0.0.1");
const listen = http.Server.prototype.listen;
http.Server.prototype.listen = function (...args) {
	if (this === placeholder) return listen.apply(this, args);
	http.Server.prototype.listen = listen;
	placeholder.close(() => listen.apply(this, args));
	placeholder.closeAllConnections?.();
	return this;
};

// A computed path, so the bundler leaves Etherpad as files on disk (it reads its
// templates, locales and client code next to its modules, and loads its hooks by name).
const require = createRequire(entry);
const server = require(entry);
await server.start();
