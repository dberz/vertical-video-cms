import { execSync } from 'child_process';
import fssync from 'fs';

const COMMON_PATHS = [
  '/opt/homebrew/bin/ffmpeg',
  '/usr/local/bin/ffmpeg',
  '/usr/bin/ffmpeg',
];

/**
 * Find ffmpeg and ffprobe on this machine (common paths + which with extended PATH).
 * @returns {{ ffmpegPath: string, ffprobePath: string } | null}
 */
export function findFfmpeg() {
  for (const p of COMMON_PATHS) {
    if (fssync.existsSync(p)) {
      const ffprobe = p.replace(/ffmpeg$/, 'ffprobe');
      if (fssync.existsSync(ffprobe)) return { ffmpegPath: p, ffprobePath: ffprobe };
    }
  }
  const pathEnv = process.env.PATH || '';
  const extra = ['/opt/homebrew/bin', '/usr/local/bin'].filter(d => d && !pathEnv.includes(d)).join(':');
  const env = extra ? { ...process.env, PATH: `${extra}:${pathEnv}` } : process.env;
  try {
    const ffmpegPath = execSync('which ffmpeg', { encoding: 'utf-8', env }).trim();
    const ffprobePath = execSync('which ffprobe', { encoding: 'utf-8', env }).trim();
    if (ffmpegPath && ffprobePath) return { ffmpegPath, ffprobePath };
  } catch (_) {}
  return null;
}
