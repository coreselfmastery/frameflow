// engine/assemble.mjs — Per-segment x264 encode + concat demuxer + numpy audio mix
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const ENGINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FPS = 30;
const X264 = ['-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS)];

function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function probe(file) {
  return JSON.parse(run('ffprobe', ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', file]));
}

export async function assembleProject(projectDir, opts = {}) {
  projectDir = path.resolve(projectDir); // batch_produce may pass relative paths —
  // the ffmpeg concat demuxer resolves concat.txt entries against the LIST file's
  // directory, so every path we hand it must be absolute (VM batch bug, v3.2.1).
  const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'scenes', 'scenes_manifest.json'), 'utf8'));
  const targets = opts.target && opts.target !== 'all' ? [opts.target] : Object.keys(manifest.scenes);
  const log = opts.log || console.log;
  const outDir = path.join(projectDir, 'output');
  fs.mkdirSync(outDir, { recursive: true });

  const report = {};
  for (const video of targets) {
    const scenes = manifest.scenes[video] || [];
    const buildDir = path.join(projectDir, 'build', video);
    const segDir = path.join(buildDir, 'segments');
    fs.mkdirSync(segDir, { recursive: true });

    let t = 0;
    const timelineSegs = scenes.map(s => {
      const item = {
        name: s.name,
        dur: s.dur,
        start: +t.toFixed(3),
        vo: s.vo ? { id: s.vo, playVo: s.playVo !== false } : null,
      };
      t += s.dur;
      return item;
    });
    fs.writeFileSync(path.join(buildDir, 'timeline.json'), JSON.stringify({
      video,
      orientation: manifest.orientation,
      bgmStyle: manifest.bgmStyle,
      total: +t.toFixed(3),
      segments: timelineSegs,
    }, null, 1));

    const segFiles = new Array(scenes.length);
    let idx = 0;
    const pool = 3;
    await Promise.all(Array.from({ length: pool }, async () => {
      while (idx < scenes.length) {
        const i = idx++;
        const s = scenes[i];
        const outMp4 = path.join(segDir, `${s.name}.mp4`);
        const nF = Math.max(2, Math.round(s.dur * FPS));
        if (!opts.force && fs.existsSync(outMp4)) {
          try {
            if (Math.abs(probe(outMp4).format.duration - nF / FPS) < 0.15) {
              segFiles[i] = outMp4;
              continue;
            }
          } catch {}
        }
        const framesGlob = path.join(buildDir, 'frames', s.name, '%05d.jpg');
        run('ffmpeg', ['-y', '-framerate', String(FPS), '-start_number', '0', '-i', framesGlob, '-t', String(nF / FPS), '-an', ...X264, outMp4]);
        segFiles[i] = outMp4;
      }
    }));

    const listFile = path.join(buildDir, 'concat.txt');
    // absolute entries only — the concat demuxer prepends the list file's own
    // directory to relative entries (which doubled paths and broke the VM batch)
    fs.writeFileSync(listFile, segFiles.map(f => `file '${path.resolve(f)}'`).join('\n'));
    const silent = path.join(buildDir, 'silent.mp4');
    run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', silent]);

    log(run('python3', [path.join(ENGINE_ROOT, 'engine', 'mix_audio.py'), projectDir, video]).trim());

    const finalMp4 = path.join(outDir, `${video}.mp4`);
    const mixWav = path.join(buildDir, 'mix.wav');
    run('ffmpeg', ['-y', '-i', silent, '-i', mixWav, '-map', '0:v', '-map', '1:a',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', finalMp4]);

    const pr = probe(finalMp4);
    const vStream = pr.streams.find(st => st.codec_type === 'video');
    report[video] = {
      ok: true,
      file: finalMp4,
      duration: +(+pr.format.duration).toFixed(2),
      sizeMB: +(pr.format.size / 1e6).toFixed(2),
      width: vStream?.width,
      height: vStream?.height,
      scenes: scenes.length,
    };
    log(`  [assemble] ${finalMp4} -> ${report[video].duration}s (${report[video].sizeMB} MB, ${scenes.length} cuts)`);
  }

  return report;
}
