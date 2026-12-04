// Rebuilds etherpad/ (the Etherpad server the backend runs) from upstream/ + patches/.
//
//   etherpad/src/   upstream src/ (server, client code, templates, locales, static files)
//                   with patches/ applied and every .ts file converted to CommonJS
//   etherpad/var/   the files Etherpad expects in its var/ folder at start
//
// Usage (from the project root, needs git and Bun):
//   git submodule update --init
//   bun install
//   bun scripts/build.mjs
//
// The output is committed, so `acdev build` needs no network beyond `bun install`.
//
// Why the conversion: Etherpad's TypeScript mixes `import` with `exports.x = ...`.
// Upstream runs it with tsx under Node.js, which turns every file into CommonJS as it
// loads; Bun refuses such files ("Cannot use import statement with CommonJS-only
// features"). esbuild's transform does what tsx does, once, at build time. The result is
// plain JavaScript in .ts files, which Bun runs directly and which Etherpad's own
// esbuild client bundling (at run time) still reads.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { transformSync } from "esbuild";

const root = resolve(import.meta.dir ?? new URL(".", import.meta.url).pathname, "..");
const upstream = join(root, "upstream");
const work = join(root, ".build", "etherpad");
const out = join(root, "etherpad");

function run(command, args, cwd) {
	console.log(`> ${command} ${args.join(" ")}  (in ${cwd})`);
	const result = spawnSync(command, args, { cwd, stdio: "inherit" });
	if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed with ${result.status}`);
}

if (!existsSync(join(upstream, "src", "package.json"))) {
	throw new Error("upstream/ is empty: run git submodule update --init first");
}

// 1. A clean copy of upstream's src/ (no tests) with our patches applied. The copy gets its
//    own git repository, so `git apply` does not resolve paths against this one.
rmSync(join(root, ".build"), { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const skip = /[\\/](node_modules|tests|plugin_packages)$/;
cpSync(join(upstream, "src"), join(work, "src"), { recursive: true, filter: (source) => !skip.test(source) });
for (const name of ["LICENSE", "settings.json.template"]) cpSync(join(upstream, name), join(work, name));
run("git", ["init", "-q"], work);
const patchDir = join(root, "patches");
const patches = existsSync(patchDir) ? readdirSync(patchDir).filter((name) => name.endsWith(".patch")).sort() : [];
for (const patch of patches) run("git", ["apply", "--verbose", "--whitespace=nowarn", join(patchDir, patch)], work);

// 2. TypeScript to CommonJS, in place.
let converted = 0;
function convert(dir) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) convert(path);
		else if (name.endsWith(".ts") && !name.endsWith(".d.ts")) {
			const code = transformSync(readFileSync(path, "utf8"), {
				loader: "ts",
				format: "cjs",
				target: "es2022",
				keepNames: true,
				sourcefile: path,
			}).code;
			writeFileSync(path, code);
			converted++;
		}
	}
}
convert(join(work, "src", "node"));
convert(join(work, "src", "static", "js"));
console.log(`converted ${converted} TypeScript files to CommonJS`);

// Files the server does not need at run time.
for (const name of [".eslintrc.cjs", "playwright.config.ts", "vitest.config.ts", "tsconfig.json", "web.config", "README.md"]) {
	rmSync(join(work, "src", name), { force: true });
}

// 3. etherpad/ = the copy without its .git, plus var/.
rmSync(out, { recursive: true, force: true });
cpSync(work, out, { recursive: true, filter: (source) => !/[\\/]\.git$/.test(source) });
mkdirSync(join(out, "var", "js"), { recursive: true });
// Etherpad bundles its client code at start with resolveDir var/js; the folder has to be
// there, and the package is read-only.
writeFileSync(join(out, "var", "js", ".keep"), "");
// With this file present Etherpad does not run `pnpm ls` to look for plugins at start
// (there is no pnpm on Dopame OS, and the app installs no plugins).
const { version } = JSON.parse(readFileSync(join(out, "src", "package.json"), "utf8"));
writeFileSync(join(out, "var", "installed_plugins.json"), JSON.stringify({ plugins: [{ name: "ep_etherpad-lite", version }] }) + "\n");
rmSync(join(root, ".build"), { recursive: true, force: true });
console.log(`etherpad/ rebuilt from upstream ${version} with ${patches.length} patches`);
