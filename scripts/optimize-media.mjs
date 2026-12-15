// Makes web versions of the archive videos, next to (never over) the originals:
//
//   - a still for each video, from its moment with the most to see:
//     <name>_thumb.webp (320px wide, for the gallery's thumbnail strip) and
//     <name>_poster.webp (fits 1280x1280, shown in the large view while the
//     video loads);
//   - a lighter copy of each video, kept only when it is clearly smaller AND
//     measures as looking the same (VMAF, see QUALITY below). Otherwise the
//     original is used as it is: some clips (TV static, fine noise) can't shrink
//     without visibly falling apart.
//
// Output goes to ../jasminehorvath-web/<same path> (raw media stays untouched).
// seed-local-media.mjs then prefers these files over the originals.
//
//   npm run media:optimize                              -> everything not done yet
//   npm run media:optimize -- --only archive/theta      -> just one folder
//   npm run media:optimize -- --force                   -> redo what's already done
//   npm run media:optimize -- --only archive/x --force --cap 10
//                                    -> retry with a higher bitrate ceiling (Mb/s), e.g. for a
//                                       video that just missed the quality bar or is too big
//   npm run media:optimize -- --source D:/media --out D:/web
//
// Needs ffmpeg with libx264, libwebp and libvmaf (winget install Gyan.FFmpeg).
// Set FFMPEG_DIR to its bin folder if ffmpeg isn't on PATH.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const VIDEO = /\.(mp4|mov|webm)$/i;
// Kept only if at least this much smaller...
const MIN_SAVING = 0.2;
// ...and VMAF (0-100, ~95+ = can't tell them apart) is at least this, on
// average and for the weakest stretches (harmonic mean punishes bad frames).
const QUALITY = { mean: 95, harmonic: 93 };
// No video is shown bigger than this (Power Dynamics is 3508x4960).
const MAX_SIDE = 1920;

const args = process.argv.slice(2);
const arg = (name) => {
	const i = args.indexOf(name);
	return i === -1 ? undefined : args[i + 1];
};
const here = fileURLToPath(new URL("..", import.meta.url));
const source = arg("--source") ?? join(here, "..", "jasminehorvath");
const out = arg("--out") ?? join(here, "..", "jasminehorvath-web");
const only = arg("--only");
const force = args.includes("--force");
const capOverride = arg("--cap") ? Number(arg("--cap")) : null;
const bin = (name) => (process.env.FFMPEG_DIR ? join(process.env.FFMPEG_DIR, name) : name);

function run(tool, argv) {
	const r = spawnSync(bin(tool), argv, { encoding: "utf8", maxBuffer: 1 << 26 });
	if (r.error) throw new Error(`${tool} couldn't start (${r.error.message}). Install ffmpeg or set FFMPEG_DIR.`);
	if (r.status !== 0) throw new Error(`${tool} failed: ${r.stderr.trim().split("\n").slice(-3).join(" ")}`);
	return r.stdout;
}

function probe(file) {
	const j = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]));
	const v = j.streams.find((s) => s.codec_type === "video");
	const rotated = [90, 270].includes(Math.abs(Number(v.tags?.rotate ?? v.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0)));
	return {
		width: rotated ? v.height : v.width,
		height: rotated ? v.width : v.height,
		duration: Number(j.format.duration),
		hasAudio: j.streams.some((s) => s.codec_type === "audio"),
	};
}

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

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * Stills from the moment with the most to see: six moments (10%-60% into the
 * video) are tried as small previews, and the one that comes out largest wins,
 * since black fades, blank and blurry frames compress to almost nothing.
 */
function pickMoment(file, info) {
	let best = { at: Math.min(1, info.duration / 2), size: -1 };
	for (const f of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) {
		const at = Math.max(0.2, info.duration * f);
		const probe = join(tmpdir(), `optimize-${process.pid}-moment.webp`);
		try {
			run("ffmpeg", ["-v", "error", "-y", "-ss", at.toFixed(2), "-i", file, "-vf", "scale=320:-2",
				"-frames:v", "1", "-c:v", "libwebp", "-quality", "80", probe]);
			const size = statSync(probe).size;
			if (size > best.size) best = { at, size };
		} catch { /* past the end of a very short clip */ }
		rmSync(probe, { force: true });
	}
	return best.at.toFixed(2);
}

function makeStills(file, info, target) {
	const thumb = target.replace(VIDEO, "_thumb.webp");
	const poster = target.replace(VIDEO, "_poster.webp");
	if (existsSync(thumb) && existsSync(poster) && !force) return;
	const at = pickMoment(file, info);
	const still = (scale, dest) => run("ffmpeg", ["-v", "error", "-y", "-ss", at, "-i", file, "-vf", scale,
		"-frames:v", "1", "-c:v", "libwebp", "-quality", "80", dest]);
	still("scale=320:-2", thumb);
	still("scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2", poster);
}

/** A lighter copy, or null when the original should stay. */
function compress(file, info, target) {
	const big = Math.max(info.width, info.height) > MAX_SIDE;
	const scale = big ? `scale=${MAX_SIDE}:${MAX_SIDE}:force_original_aspect_ratio=decrease:force_divisible_by=2` : null;
	const outW = big ? Math.round(info.width * Math.min(1, MAX_SIDE / Math.max(info.width, info.height))) : info.width;
	const outH = big ? Math.round(info.height * Math.min(1, MAX_SIDE / Math.max(info.width, info.height))) : info.height;
	// A ceiling on the bitrate, by picture size (1080p: 8 Mb/s, smaller: 5).
	const cap = capOverride ?? (outW * outH >= 1.5e6 ? 8 : 5);

	const tmp = join(tmpdir(), `optimize-${process.pid}-${basename(target)}`);
	run("ffmpeg", ["-v", "error", "-y", "-i", file,
		...(scale ? ["-vf", scale] : []),
		"-c:v", "libx264", "-preset", "slow", "-crf", "20", "-maxrate", `${cap}M`, "-bufsize", `${cap * 2}M`,
		"-pix_fmt", "yuv420p",
		...(info.hasAudio ? ["-c:a", "copy"] : ["-an"]),
		"-map_metadata", "0", "-movflags", "+faststart", tmp]);

	const before = statSync(file).size;
	const after = statSync(tmp).size;
	const saving = 1 - after / before;
	if (saving < MIN_SAVING) {
		rmSync(tmp);
		return { keep: false, why: `only ${(saving * 100).toFixed(0)}% smaller`, before, after };
	}

	// Compare at the size it will be shown (the original scaled down too).
	const log = join(tmpdir(), `optimize-${process.pid}-vmaf.json`);
	const ref = scale ? `[1:v]${scale},setpts=PTS-STARTPTS[ref]` : "[1:v]setpts=PTS-STARTPTS[ref]";
	runIn(tmpdir(), "ffmpeg", ["-v", "error", "-i", tmp, "-i", file, "-lavfi",
		`[0:v]setpts=PTS-STARTPTS[new];${ref};[new][ref]libvmaf=n_threads=8:n_subsample=3:log_fmt=json:log_path=${basename(log)}`,
		"-f", "null", "-"]);
	const vmaf = JSON.parse(readFileSync(log, "utf8")).pooled_metrics.vmaf;
	rmSync(log);
	const quality = { mean: vmaf.mean, harmonic: vmaf.harmonic_mean };
	if (quality.mean < QUALITY.mean || quality.harmonic < QUALITY.harmonic) {
		rmSync(tmp);
		return { keep: false, why: `would look worse (VMAF ${quality.mean.toFixed(1)})`, before, after, quality };
	}
	renameSync(tmp, target);
	return { keep: true, before, after, quality, cap, resized: big ? `${outW}x${outH}` : null };
}

// Like run(), in another folder: the VMAF log path can't hold a drive colon.
const runIn = (cwd, tool, argv) => {
	const r = spawnSync(bin(tool), argv, { encoding: "utf8", cwd, maxBuffer: 1 << 26 });
	if (r.status !== 0) throw new Error(`${tool} failed: ${r.stderr.trim().split("\n").slice(-3).join(" ")}`);
};

const reportPath = join(out, "report.json");
const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, "utf8")) : {};
const videos = [...walk(join(source, "archive"))]
	.map((file) => ({ file, key: relative(source, file).split(sep).join("/") }))
	.filter(({ key }) => VIDEO.test(key) && (!only || key.startsWith(only)));

console.log(`${videos.length} video(s) -> ${out}\n`);
for (const [i, { file, key }] of videos.entries()) {
	const target = join(out, key);
	mkdirSync(dirname(target), { recursive: true });
	const label = `[${i + 1}/${videos.length}] ${key}`;
	try {
		const info = probe(file);
		makeStills(file, info, target);
		if (report[key] && !force) {
			console.log(`${label}: done before, stills checked`);
			continue;
		}
		const started = Date.now();
		const r = compress(file, info, target);
		const secs = ((Date.now() - started) / 1000).toFixed(0);
		report[key] = { ...r, at: new Date().toISOString() };
		writeFileSync(reportPath, JSON.stringify(report, null, "\t"));
		console.log(r.keep
			? `${label}: ${mb(r.before)} -> ${mb(r.after)} (${(100 - (r.after / r.before) * 100).toFixed(0)}% smaller, VMAF ${r.quality.mean.toFixed(1)}${r.resized ? `, ${r.resized}` : ""}) ${secs}s`
			: `${label}: original kept, ${r.why} ${secs}s`);
	} catch (e) {
		console.error(`${label}: ${e.message}`);
		process.exitCode = 1;
	}
}

const all = Object.entries(report);
const before = all.reduce((s, [, r]) => s + r.before, 0);
const after = all.reduce((s, [, r]) => s + (r.keep ? r.after : r.before), 0);
console.log(`\nVideos: ${mb(before)} -> ${mb(after)} (${all.filter(([, r]) => r.keep).length} of ${all.length} compressed).`);
