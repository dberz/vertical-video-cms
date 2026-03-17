import fs from 'fs';
import path from 'path';
import os from 'os';

/**
 * Get Chrome/Chromium executable path for Puppeteer.
 * Tries: PUPPETEER_EXECUTABLE_PATH env, Puppeteer cache, system Chrome/Chromium.
 */
export function getChromePath() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  const cacheDir = path.join(os.homedir(), '.cache', 'puppeteer', 'chrome');
  if (fs.existsSync(cacheDir)) {
    const entries = fs.readdirSync(cacheDir);
    const macDir = entries.find((e) => e.startsWith('mac'));
    if (macDir) {
      // Apple Silicon
      const exeArm = path.join(
        cacheDir,
        macDir,
        'chrome-mac-arm64',
        'Google Chrome for Testing.app',
        'Contents',
        'MacOS',
        'Google Chrome for Testing'
      );
      if (fs.existsSync(exeArm)) return exeArm;
      // Intel
      const exeIntel = path.join(
        cacheDir,
        macDir,
        'chrome-mac',
        'Google Chrome for Testing.app',
        'Contents',
        'MacOS',
        'Google Chrome for Testing'
      );
      if (fs.existsSync(exeIntel)) return exeIntel;
    }
  }

  // System Chrome
  const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (fs.existsSync(systemChrome)) return systemChrome;

  const chromium = '/Applications/Chromium.app/Contents/MacOS/Chromium';
  if (fs.existsSync(chromium)) return chromium;

  return null;
}
