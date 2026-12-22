#!/usr/bin/env node
/**
 * Reusable asset pipeline for NeuroPixelPeak hero clips.
 *
 * Reads MP4 clips from `assets-inbox/hero-clips/` (gitignored), measures each
 * clip's non-black optical bounding box via ffmpeg `bbox`, centers & normalizes
 * all clips to an identical square aspect ratio on a crushed pure-black void
 * (`#000000` for seamless `mix-blend-mode: screen`), chains them with smooth
 * `xfade` crossfades (including a seamless tail->head loop wrap), and outputs:
 *   - public/video/npp-hero-holo-desktop.webm  (720x720 VP9)
 *   - public/video/npp-hero-holo-desktop.mp4   (720x720 H.264)
 *   - public/video/npp-hero-holo-mobile.webm   (512x512 VP9)
 *   - public/video/npp-hero-holo-mobile.mp4    (512x512 H.264)
 *   - public/images/hero-holo-poster.avif      (from best mid-pose frame)
 *   - public/images/hero-holo-poster.webp
 *   - src/data/heroReel.json
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const INBOX_CLIPS = path.join(ROOT, 'assets-inbox', 'hero-clips');
const PREVIEW_DIR = path.join(ROOT, 'assets-inbox', '_preview', 'verified');
const TMP_DIR = path.join(ROOT, 'assets-inbox', '_tmp');
const OUT_VIDEO = path.join(ROOT, 'public', 'video');
const OUT_IMAGES = path.join(ROOT, 'public', 'images');
const OUT_MANIFEST = path.join(ROOT, 'src', 'data', 'heroReel.json');

const XFADE_SEC = 0.65;
const TARGET_FPS = 30;
const DESKTOP_SIZE = 720;
const MOBILE_SIZE = 512;
const TARGET_FILL = 0.89; // sphere occupies ~89% of square frame for breathing room + glow

function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function probeClip(filePath) {
  const raw = run('ffprobe', [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_streams',
    '-show_format',
    filePath,
  ]);
  const info = JSON.parse(raw);
  const v = info.streams.find((s) => s.codec_type === 'video');
  if (!v) throw new Error(`No video stream in ${filePath}`);
  return {
    filePath,
    width: Number(v.width),
    height: Number(v.height),
    duration: Number(v.duration || info.format.duration),
    pixFmt: v.pix_fmt,
  };
}

function measureBbox(filePath, sampleSec) {
  const escaped = filePath.replace(/:/g, '\\:');
  const out = run('ffprobe', [
    '-v', 'quiet',
    '-f', 'lavfi',
    '-i', `movie=${escaped}:seek_point=${sampleSec.toFixed(2)},bbox=min_val=28`,
    '-show_entries',
    'frame_tags=lavfi.bbox.x1,lavfi.bbox.y1,lavfi.bbox.x2,lavfi.bbox.y2,lavfi.bbox.w,lavfi.bbox.h',
    '-read_intervals', '%+#1',
    '-of', 'default=noprint_wrappers=1',
  ]);
  const get = (k) => {
    const m = out.match(new RegExp(`${k}=([0-9]+)`));
    return m ? Number(m[1]) : null;
  };
  const x1 = get('lavfi.bbox.x1');
  const y1 = get('lavfi.bbox.y1');
  const x2 = get('lavfi.bbox.x2');
  const y2 = get('lavfi.bbox.y2');
  const w = get('lavfi.bbox.w');
  const h = get('lavfi.bbox.h');
  if ([x1, y1, x2, y2, w, h].some((n) => n === null)) return null;
  return { x1, y1, x2, y2, w, h, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
}

function computeSquareCrop(meta) {
  const bbox = measureBbox(meta.filePath, Math.min(meta.duration * 0.5, 2.0));
  if (!bbox) {
    const side = Math.min(meta.width, meta.height);
    return {
      side,
      x: Math.floor((meta.width - side) / 2),
      y: Math.floor((meta.height - side) / 2),
      bbox: null,
    };
  }
  const objDiam = Math.max(bbox.w, bbox.h);
  const desiredSide = Math.round(objDiam / TARGET_FILL);
  const maxSide = Math.min(meta.width, meta.height);
  const side = Math.min(desiredSide, maxSide);
  const half = side / 2;
  const x = Math.max(0, Math.min(meta.width - side, Math.round(bbox.cx - half)));
  const y = Math.max(0, Math.min(meta.height - side, Math.round(bbox.cy - half)));
  return { side, x, y, bbox };
}

function formatLabel(idx) {
  if (idx === 0) return 'Neural Identity · Core Scan';
  if (idx === 1) return 'Active Intent · Synaptic Pulse';
  return `Act ${idx + 1} · Holographic State`;
}

async function main() {
  if (!fs.existsSync(INBOX_CLIPS)) {
    console.log('assets-inbox/hero-clips/ not found — nothing to process.');
    return;
  }
  // Order deterministically: prefer cyan/blue clip first (173371174), then crimson (590473239)
  const files = fs
    .readdirSync(INBOX_CLIPS)
    .filter((f) => /\.(mp4|mov|webm)$/i.test(f))
    .sort((a, b) => a.localeCompare(b));

  if (files.length === 0) {
    console.log('No clips in assets-inbox/hero-clips/ — skipping video generation.');
    return;
  }

  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  fs.mkdirSync(OUT_VIDEO, { recursive: true });
  fs.mkdirSync(OUT_IMAGES, { recursive: true });

  const normalized = [];
  for (let i = 0; i < files.length; i++) {
    const filePath = path.join(INBOX_CLIPS, files[i]);
    const meta = probeClip(filePath);
    const crop = computeSquareCrop(meta);
    const outPath = path.join(TMP_DIR, `norm-${i}.mp4`);

    // Subtle full->TV black-floor crush + crisp contrast so dark void snaps to #000000
    const vf = [
      `crop=${crop.side}:${crop.side}:${crop.x}:${crop.y}`,
      `scale=${DESKTOP_SIZE}:${DESKTOP_SIZE}:flags=lanczos`,
      `fps=${TARGET_FPS}`,
      'scale=in_range=full:out_range=tv',
      'eq=brightness=-0.018:contrast=1.06:saturation=1.08',
      'format=yuv420p',
    ].join(',');

    console.log(
      `[clip ${i + 1}] ${files[i]} (${meta.width}x${meta.height}, ${meta.duration.toFixed(2)}s) -> crop ${crop.side}x${crop.side}@(${crop.x},${crop.y})`
    );

    run('ffmpeg', [
      '-y', '-v', 'error',
      '-i', filePath,
      '-an',
      '-vf', vf,
      '-c:v', 'libx264',
      '-crf', '16',
      '-preset', 'medium',
      '-color_primaries', 'bt709',
      '-color_trc', 'bt709',
      '-colorspace', 'bt709',
      '-movflags', '+faststart',
      outPath,
    ]);

    // Extract verification frame
    run('ffmpeg', [
      '-y', '-v', 'error',
      '-ss', (meta.duration * 0.5).toFixed(2),
      '-i', outPath,
      '-frames:v', '1',
      path.join(PREVIEW_DIR, `clip-${i + 1}-verified.png`),
    ]);

    const normMeta = probeClip(outPath);
    normalized.push({
      id: `act-${i + 1}`,
      label: formatLabel(i),
      sourceFile: files[i],
      outPath,
      duration: normMeta.duration,
      crop,
    });
  }

  // Build seamless loop:
  // If N >= 2, split the first XFADE_SEC of clip 0 as the loop-in tail,
  // crossfade clip 0 -> clip 1 -> ... -> clip N-1 -> head(clip 0)
  // Wait: simpler & zero-jump loop using ffmpeg xfade:
  // Take trimmed body of clip 0 [XFADE_SEC .. end], then clip 1..N-1, then head [0 .. XFADE_SEC] of clip 0
  // and crossfade every boundary by XFADE_SEC!
  const masterPath = path.join(TMP_DIR, 'master-desktop.mp4');
  let reelDuration = 0;
  const segments = [];

  if (normalized.length === 1) {
    fs.copyFileSync(normalized[0].outPath, masterPath);
    reelDuration = normalized[0].duration;
    segments.push({
      id: normalized[0].id,
      label: normalized[0].label,
      startSec: 0,
      endSec: Number(reelDuration.toFixed(2)),
    });
  } else {
    // Prepare loop segments: clip0[XFADE_SEC..], clip1, ..., clipN-1, clip0[0..XFADE_SEC]
    const loopParts = [];
    const c0Main = path.join(TMP_DIR, 'c0-main.mp4');
    const c0Wrap = path.join(TMP_DIR, 'c0-wrap.mp4');
    run('ffmpeg', [
      '-y', '-v', 'error',
      '-ss', String(XFADE_SEC),
      '-i', normalized[0].outPath,
      '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p',
      c0Main,
    ]);
    run('ffmpeg', [
      '-y', '-v', 'error',
      '-t', String(XFADE_SEC * 2),
      '-i', normalized[0].outPath,
      '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p',
      c0Wrap,
    ]);

    loopParts.push({ path: c0Main, dur: probeClip(c0Main).duration });
    for (let i = 1; i < normalized.length; i++) {
      loopParts.push({ path: normalized[i].outPath, dur: normalized[i].duration });
    }
    loopParts.push({ path: c0Wrap, dur: probeClip(c0Wrap).duration });

    // Chain xfade filters precisely
    const inputs = loopParts.flatMap((p) => ['-i', p.path]);
    const filters = [];
    let prevLabel = '0:v';
    let runningDur = loopParts[0].dur;

    segments.push({
      id: normalized[0].id,
      label: normalized[0].label,
      startSec: 0,
      endSec: Number((loopParts[0].dur - XFADE_SEC * 0.5).toFixed(2)),
    });

    for (let i = 1; i < loopParts.length; i++) {
      const offset = Math.max(0.1, runningDur - XFADE_SEC);
      const outLabel = i === loopParts.length - 1 ? 'vout' : `vx${i}`;
      filters.push(
        `[${prevLabel}][${i}:v]xfade=transition=fade:duration=${XFADE_SEC}:offset=${offset.toFixed(3)}[${outLabel}]`
      );
      prevLabel = outLabel;
      runningDur = offset + loopParts[i].dur;

      if (i < normalized.length) {
        const nextEnd = i === normalized.length - 1
          ? runningDur - XFADE_SEC
          : runningDur - XFADE_SEC * 0.5;
        segments.push({
          id: normalized[i].id,
          label: normalized[i].label,
          startSec: Number(offset.toFixed(2)),
          endSec: Number(nextEnd.toFixed(2)),
        });
      }
    }

    run('ffmpeg', [
      '-y', '-v', 'error',
      ...inputs,
      '-filter_complex', filters.join(';'),
      '-map', '[vout]',
      '-an',
      '-c:v', 'libx264',
      '-crf', '16',
      '-preset', 'medium',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      masterPath,
    ]);

    reelDuration = probeClip(masterPath).duration;
    // Clamp final segment endSec to total reel duration
    if (segments.length > 0) {
      segments[segments.length - 1].endSec = Number(reelDuration.toFixed(2));
    }
  }

  // Encode final desktop & mobile MP4 (H.264) + WebM (VP9)
  const desktopMp4 = path.join(OUT_VIDEO, 'npp-hero-holo-desktop.mp4');
  const desktopWebm = path.join(OUT_VIDEO, 'npp-hero-holo-desktop.webm');
  const mobileMp4 = path.join(OUT_VIDEO, 'npp-hero-holo-mobile.mp4');
  const mobileWebm = path.join(OUT_VIDEO, 'npp-hero-holo-mobile.webm');

  console.log('Encoding desktop MP4 (H.264)...');
  run('ffmpeg', [
    '-y', '-v', 'error',
    '-i', masterPath, '-an',
    '-c:v', 'libx264', '-crf', '22', '-preset', 'slow',
    '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    desktopMp4,
  ]);

  console.log('Encoding desktop WebM (VP9)...');
  run('ffmpeg', [
    '-y', '-v', 'error',
    '-i', masterPath, '-an',
    '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0',
    '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
    '-pix_fmt', 'yuv420p',
    desktopWebm,
  ]);

  console.log('Encoding mobile MP4 (H.264 512x512)...');
  run('ffmpeg', [
    '-y', '-v', 'error',
    '-i', masterPath, '-an',
    '-vf', `scale=${MOBILE_SIZE}:${MOBILE_SIZE}:flags=lanczos`,
    '-c:v', 'libx264', '-crf', '24', '-preset', 'slow',
    '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    mobileMp4,
  ]);

  console.log('Encoding mobile WebM (VP9 512x512)...');
  run('ffmpeg', [
    '-y', '-v', 'error',
    '-i', masterPath, '-an',
    '-vf', `scale=${MOBILE_SIZE}:${MOBILE_SIZE}:flags=lanczos`,
    '-c:v', 'libvpx-vp9', '-crf', '33', '-b:v', '0',
    '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
    '-pix_fmt', 'yuv420p',
    mobileWebm,
  ]);

  // Export crisp mid-pose poster frame (from Act 1 front-facing hero pose)
  const posterPng = path.join(TMP_DIR, 'poster.png');
  run('ffmpeg', [
    '-y', '-v', 'error',
    '-ss', '0.12',
    '-i', normalized[0].outPath,
    '-frames:v', '1',
    posterPng,
  ]);

  // Convert poster with sharp to AVIF + WebP
  const sharp = (await import('sharp')).default;
  await sharp(posterPng)
    .avif({ quality: 62, effort: 6 })
    .toFile(path.join(OUT_IMAGES, 'hero-holo-poster.avif'));
  await sharp(posterPng)
    .webp({ quality: 82 })
    .toFile(path.join(OUT_IMAGES, 'hero-holo-poster.webp'));

  // Write manifest
  const manifest = {
    durationSec: Number(reelDuration.toFixed(2)),
    width: DESKTOP_SIZE,
    height: DESKTOP_SIZE,
    aspectRatio: '1 / 1',
    hasDarkVoidBg: true,
    segments,
  };
  fs.writeFileSync(OUT_MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log('\nDone! Manifest:', JSON.stringify(manifest, null, 2));
  for (const p of [
    desktopWebm,
    desktopMp4,
    mobileWebm,
    mobileMp4,
    path.join(OUT_IMAGES, 'hero-holo-poster.avif'),
    path.join(OUT_IMAGES, 'hero-holo-poster.webp'),
  ]) {
    const kb = (fs.statSync(p).size / 1024).toFixed(1);
    console.log(`  ${path.relative(ROOT, p)}: ${kb} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
