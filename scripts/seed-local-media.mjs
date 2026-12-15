// Uploads media from the old site folder into the R2 bucket, keeping the folder layout as keys
// (archive/<project>/<file>, backgroundMedia/<file>).
//
//   npm run media:seed-local                          -> local dev bucket (used by `npm run dev`)
//   npm run media:seed-local -- --only archive/theta   -> just one folder
//   npm run media:seed-local -- --remote               -> the real bucket on Cloudflare
//   npm run media:seed-local -- --source D:/media      -> read from another folder
//   npm run media:seed-local -- --originals            -> ignore the web versions (below)
//
// Web versions: when ../jasminehorvath-web exists (made by `npm run media:optimize`),
// a file there replaces the original of the same name (lighter videos), and its
// extra files (the video stills, *_thumb.webp / *_poster.webp) are uploaded too.
// --web <dir> reads them from another folder.
//
// Wrangler can't upload objects over 300 MiB. Those are skipped and listed at the end;
// upload them with rclone or the dashboard (see README.md).
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const BUCKET = "jasminehorvath-media";
const MAX_BYTES = 300 * 1024 * 1024;
const FOLDERS = ["archive", "backgroundMedia"];
const CONTENT_TYPES = {
	mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
	png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
	svg: "image/svg+xml", pdf: "application/pdf",
};

const args = process.argv.slice(2);
const arg = (name) => {
	const i = args.indexOf(name);
	return i === -1 ? undefined : args[i + 1];
};
const remote = args.includes("--remote");
const only = arg("--only");
const here = fileURLToPath(new URL("..", import.meta.url));
const source = arg("--source") ?? join(here, "..", "jasminehorvath");
const web = args.includes("--originals") ? null : (arg("--web") ?? join(here, "..", "jasminehorvath-web"));
const wrangler = join(here, "node_modules", "wrangler", "bin", "wrangler.js");

function* walk(dir) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const e of entries) {
		const p = join(dir, e.name);
		if (e.isDirectory()) yield* walk(p);
		else if (e.isFile()) yield p;
	}
}

// key -> file to upload: the originals, then the web versions over them.
const files = new Map();
for (const root of [source, web && existsSync(web) ? web : null]) {
	if (!root) continue;
	for (const folder of FOLDERS) {
		for (const file of walk(join(root, folder))) files.set(relative(root, file).split(sep).join("/"), file);
	}
}
if (web && existsSync(web)) console.log(`Using web versions from ${web} where there are any.\n`);

const skipped = [];
let uploaded = 0;
for (const [key, file] of files) {
	if (only && !key.startsWith(only)) continue;
	const size = statSync(file).size;
	if (size > MAX_BYTES) {
		skipped.push(`${key} (${(size / 1024 / 1024).toFixed(0)} MiB)`);
		continue;
	}
	const ext = key.split(".").pop().toLowerCase();
	const cmd = ["r2", "object", "put", `${BUCKET}/${key}`, "--file", file, remote ? "--remote" : "--local"];
	if (CONTENT_TYPES[ext]) cmd.push("--content-type", CONTENT_TYPES[ext]);
	console.log(`↑ ${key}`);
	const r = spawnSync(process.execPath, [wrangler, ...cmd], { cwd: here, env: { ...process.env, WRANGLER_HIDE_BANNER: "true" }, stdio: ["ignore", "ignore", "inherit"] });
	if (r.status !== 0) {
		console.error(`  failed: ${key}`);
		process.exitCode = 1;
	} else uploaded++;
}

console.log(`\nUploaded ${uploaded} file(s) to ${remote ? "remote" : "local"} bucket ${BUCKET}.`);
if (skipped.length) {
	console.log(`Skipped ${skipped.length} file(s) over 300 MiB (upload these with rclone):`);
	skipped.forEach((s) => console.log(`  ${s}`));
}
