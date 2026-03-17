import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import sharp from 'sharp';
import db from '../database.js';
import { ArticleScraper } from './ArticleScraper.js';
import { findFfmpeg } from '../lib/ffmpeg.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class AIVideoGenerator {
  constructor() {
    this.articleScraper = new ArticleScraper();
    this.ffmpegPaths = findFfmpeg();
    if (this.ffmpegPaths) {
      ffmpeg.setFfmpegPath(this.ffmpegPaths.ffmpegPath);
      ffmpeg.setFfprobePath(this.ffmpegPaths.ffprobePath);
      console.log('FFmpeg found at:', this.ffmpegPaths.ffmpegPath);
    } else {
      console.warn('FFmpeg not found. AI video generation will fail until you install it (e.g. brew install ffmpeg).');
    }
  }

  checkFFmpeg() {
    return !!this.ffmpegPaths;
  }

  async generateFromURL(articleUrl, brand, options = {}) {
    const { targetDurationSeconds = 15, onProgress = () => {} } = options;
    const paths = this.ffmpegPaths || findFfmpeg();
    if (!paths) {
      throw new Error(
        'FFmpeg not found. Install it to generate AI videos: brew install ffmpeg (Mac) or see https://ffmpeg.org/download.html'
      );
    }
    ffmpeg.setFfmpegPath(paths.ffmpegPath);
    ffmpeg.setFfprobePath(paths.ffprobePath);

    const jobId = uuid();
    const workDir = path.join(os.tmpdir(), 'hearst_ai_' + jobId.replace(/-/g, ''));
    await fs.mkdir(workDir, { recursive: true });

    const progress = (step, detail = {}) => {
      onProgress({ step, ...detail });
    };

    try {
      progress('scraping', { message: 'Scraping article (text + images)...' });
      const article = await this.articleScraper.scrapeArticle(articleUrl);
      
      if (!article.text || article.text.length < 50) {
        throw new Error('Article text too short or could not be extracted');
      }
      if (!article.images || article.images.length === 0) {
        throw new Error('No images found in article');
      }

      progress('chunks', { message: 'Building caption chunks...' });
      const captionChunks = this.buildCaptionChunks(article.title, article.text);
      
      progress('download', { message: 'Downloading images...' });
      const imagePaths = await this.articleScraper.downloadImages(article.images, workDir);
      
      if (imagePaths.length === 0) {
        throw new Error('Failed to download images');
      }

      let segments = this.pairImagesWithCaptions(imagePaths, captionChunks);
      const totalContentSec = segments.reduce((s, seg) => s + seg.durationSec, 0);
      const endCardSec = 2;
      const targetContentSec = Math.max(1, targetDurationSeconds - endCardSec);
      const scale = totalContentSec > 0 ? targetContentSec / totalContentSec : 1;
      const minSegSec = 1.2;
      segments = segments.map((seg) => ({
        ...seg,
        durationSec: Math.max(minSegSec, seg.durationSec * scale)
      }));
      let contentTotal = segments.reduce((s, seg) => s + seg.durationSec, 0);
      const diff = targetContentSec - contentTotal;
      if (segments.length > 0 && Math.abs(diff) > 0.2) {
        segments[segments.length - 1].durationSec = Math.max(minSegSec, segments[segments.length - 1].durationSec + diff);
      }
      const endCardImagePath = await this.createEndCardImage(workDir, articleUrl);
      segments.push({
        imagePath: endCardImagePath,
        caption: 'Read full story →',
        durationSec: endCardSec,
        segmentIndex: segments.length
      });

      const script = [article.title, article.text].join('\n\n').substring(0, 10000);

      progress('compose', { message: 'Composing video...', segmentTotal: segments.length });
      const videoId = uuid();
      const outputFilename = `${videoId}.mp4`;
      const outputDir = path.join(__dirname, '../../public/videos/ai');
      await fs.mkdir(outputDir, { recursive: true });
      const outputPath = path.join(outputDir, outputFilename);
      const tempOutputPath = path.join(workDir, 'out.mp4');

      await this.composeCaptionedVideo(segments, tempOutputPath, (segmentIndex, segmentTotal) => {
        progress('segment', { message: `Rendering segment ${segmentIndex + 1} of ${segmentTotal}...`, segmentIndex, segmentTotal });
      });
      await fs.copyFile(tempOutputPath, outputPath);
      await fs.unlink(tempOutputPath).catch(() => {});

      progress('thumbnail', { message: 'Generating thumbnail...' });
      const thumbnailPath = await this.generateThumbnail(outputPath, videoId, outputDir);
      
      const duration = await this.getVideoDuration(outputPath);
      
      // 9. Save to database
      await db.run(`
        INSERT INTO videos (
          id, source, brand, article_url, title, script,
          video_url, thumbnail_url, duration,
          width, height, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        videoId,
        'ai',
        brand || 'elle',
        articleUrl,
        article.title,
        script,
        `/videos/ai/${outputFilename}`,
        `/videos/ai/${path.basename(thumbnailPath)}`,
        duration,
        1080,
        1920,
        new Date().toISOString(),
        new Date().toISOString()
      ]);
      
      await fs.rm(workDir, { recursive: true, force: true });
      progress('done');
      return {
        success: true,
        videoId,
        videoUrl: `/videos/ai/${outputFilename}`,
        articleUrl
      };
      
    } catch (error) {
      console.error('AI video generation failed:', error);
      await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
      throw error;
    }
  }

  /** Create end-card image (dark background + "Read full story") for final segment. */
  async createEndCardImage(workDir, articleUrl) {
    let domain = 'article';
    try {
      domain = new URL(articleUrl).hostname.replace(/^www\./, '');
    } catch (_) {}
    const escapeXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <rect width="1080" height="1920" fill="#0f0f0f"/>
  <text x="540" y="940" text-anchor="middle" font-size="64" font-family="Arial, sans-serif" font-weight="bold" fill="white" stroke="black" stroke-width="3">Read full story →</text>
  <text x="540" y="1020" text-anchor="middle" font-size="32" font-family="Arial, sans-serif" fill="#888">${escapeXml(domain)}</text>
</svg>`;
    const pngPath = path.join(workDir, 'endcard.png');
    await sharp(Buffer.from(svg))
      .png()
      .toFile(pngPath);
    return pngPath;
  }

  /** Split article text into caption-friendly chunks of 10–20 words for Ken Burns segments.
   * maxLineChars kept short (18) so TikTok-style large font doesn't overflow edges. */
  buildCaptionChunks(title, articleText) {
    const MIN_WORDS = 10;
    const MAX_WORDS = 20;
    const maxLineChars = 18;
    const fullText = (title ? title + '. ' : '') + (articleText || '');
    const sentences = fullText
      .replace(/\n+/g, ' ')
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s => s.length > 5 && s.length < 400);
    const chunks = [];
    let current = [];
    let currentWords = 0;
    for (const sent of sentences) {
      const words = sent.split(/\s+/).filter(Boolean);
      if (currentWords + words.length > MAX_WORDS && current.length > 0) {
        chunks.push(this.wrapCaptionLines(current.join(' '), maxLineChars));
        current = [];
        currentWords = 0;
      }
      current.push(sent);
      currentWords += words.length;
      if (currentWords >= MIN_WORDS) {
        chunks.push(this.wrapCaptionLines(current.join(' '), maxLineChars));
        current = [];
        currentWords = 0;
      }
    }
    if (current.length > 0) {
      chunks.push(this.wrapCaptionLines(current.join(' '), maxLineChars));
    }
    return chunks.length > 0 ? chunks : [title || 'Article'];
  }

  wrapCaptionLines(text, maxLineChars) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      // Break very long words so they don't overflow at edges
      const chunks = w.length > maxLineChars ? this.breakLongWord(w, maxLineChars) : [w];
      for (const chunk of chunks) {
        if (line && (line.length + 1 + chunk.length) > maxLineChars) {
          lines.push(line);
          line = chunk;
        } else {
          line = line ? line + ' ' + chunk : chunk;
        }
      }
    }
    if (line) lines.push(line);
    return lines.join('\\n');
  }

  /** Break word into chunks of at most maxLen chars to prevent overflow. */
  breakLongWord(word, maxLen) {
    const chunks = [];
    for (let i = 0; i < word.length; i += maxLen) {
      chunks.push(word.slice(i, i + maxLen));
    }
    return chunks;
  }

  /** Pair each image with a caption chunk; cycle images if fewer than chunks (Ken Burns spec). Duration from 200 wpm. */
  pairImagesWithCaptions(imagePaths, captionChunks) {
    const WORDS_PER_MINUTE = 200;
    const SEC_PER_WORD = 60 / WORDS_PER_MINUTE;
    const segments = [];
    const numSegments = Math.max(imagePaths.length, captionChunks.length);
    for (let i = 0; i < numSegments; i++) {
      const imagePath = imagePaths[i % imagePaths.length];
      const caption = captionChunks[i % captionChunks.length];
      const wordCount = caption.replace(/\\n/g, ' ').split(/\s+/).filter(Boolean).length;
      const durationSec = Math.min(10, Math.max(3, wordCount * SEC_PER_WORD));
      segments.push({ imagePath, caption, durationSec, segmentIndex: i });
    }
    return segments;
  }

  /** Compose final video: one clip per segment (Ken Burns image + caption overlay), then concat */
  async composeCaptionedVideo(segments, outputPath, onSegmentProgress = () => {}) {
    const workDir = path.dirname(segments[0].imagePath);
    const ffmpegPath = this.ffmpegPaths?.ffmpegPath || findFfmpeg()?.ffmpegPath;
    if (!ffmpegPath) throw new Error('FFmpeg not found');
    const total = segments.length;
    console.log(`[AIVideoGenerator] Composing ${total} segments (Ken Burns + caption overlay)...`);
    const segmentFiles = [];
    for (let i = 0; i < segments.length; i++) {
      onSegmentProgress(i, total);
      const seg = segments[i];
      const segPath = path.join(workDir, `seg_${i}.mp4`);
      await this.renderOneSegment(ffmpegPath, seg.imagePath, seg.caption, seg.durationSec, seg.segmentIndex ?? i, segPath);
      segmentFiles.push(segPath);
    }
    const listPath = path.join(workDir, 'concat_list.txt');
    const listContent = segmentFiles
      .map(p => `file '${path.resolve(p).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    await fs.writeFile(listPath, listContent, 'utf8');
    await fs.unlink(outputPath).catch(() => {});
    const resolvedOut = path.resolve(outputPath);
    console.log('[AIVideoGenerator] Concatenating segments to final output...');
    await new Promise((resolve, reject) => {
      const args = [
        '-y', '-f', 'concat', '-safe', '0', '-i', path.resolve(listPath),
        '-c', 'copy', resolvedOut
      ];
      const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stderr = '';
      proc.stderr.setEncoding('utf8');
      proc.stderr.on('data', (c) => { stderr += c; });
      proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`concat failed: ${stderr.slice(-500)}`))));
      proc.on('error', reject);
    });
    for (const p of segmentFiles) await fs.unlink(p).catch(() => {});
  }

  /** Ken Burns effect type per segment index (deterministic variety) */
  getKenBurnsEffect(segmentIndex) {
    const effects = ['zoom_in', 'zoom_out', 'pan_right', 'pan_left', 'pan_down', 'pan_up'];
    return effects[segmentIndex % effects.length];
  }

  /** Build zoompan filter string for Ken Burns: fill 9:16, then zoom/pan over d frames. */
  buildZoomPanFilter(durationSec, segmentIndex) {
    const dFrames = Math.round(durationSec * 30);
    const effect = this.getKenBurnsEffect(segmentIndex);
    const step = 0.15 / Math.max(dFrames, 1);
    // Crop to fill vertical 9:16 (1080x1920)
    const base = 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920';
    let zExpr; let xExpr; let yExpr;
    switch (effect) {
      case 'zoom_in':
        zExpr = `min(1+on*${step.toFixed(6)},1.15)`;
        xExpr = 'iw/2-(iw/zoom/2)';
        yExpr = 'ih/2-(ih/zoom/2)';
        break;
      case 'zoom_out':
        zExpr = `max(1.15-on*${step.toFixed(6)},1)`;
        xExpr = 'iw/2-(iw/zoom/2)';
        yExpr = 'ih/2-(ih/zoom/2)';
        break;
      case 'pan_right':
        zExpr = `min(1+on*${(step/2).toFixed(6)},1.08)`;
        xExpr = `iw/2-(iw/zoom/2)+${(0.8 * 30 / durationSec).toFixed(2)}*on`;
        yExpr = 'ih/2-(ih/zoom/2)';
        break;
      case 'pan_left':
        zExpr = `min(1+on*${(step/2).toFixed(6)},1.08)`;
        xExpr = `iw/2-(iw/zoom/2)-${(0.8 * 30 / durationSec).toFixed(2)}*on`;
        yExpr = 'ih/2-(ih/zoom/2)';
        break;
      case 'pan_down':
        zExpr = `min(1+on*${(step/2).toFixed(6)},1.08)`;
        xExpr = 'iw/2-(iw/zoom/2)';
        yExpr = `ih/2-(ih/zoom/2)+${(0.5 * 30 / durationSec).toFixed(2)}*on`;
        break;
      case 'pan_up':
        zExpr = `min(1+on*${(step/2).toFixed(6)},1.08)`;
        xExpr = 'iw/2-(iw/zoom/2)';
        yExpr = `ih/2-(ih/zoom/2)-${(0.5 * 30 / durationSec).toFixed(2)}*on`;
        break;
      default:
        zExpr = `min(1+on*${step.toFixed(6)},1.15)`;
        xExpr = 'iw/2-(iw/zoom/2)';
        yExpr = 'ih/2-(ih/zoom/2)';
    }
    return `${base},zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=${dFrames}:s=1080x1920:fps=30`;
  }

  /** Render caption text to a PNG — TikTok style: big, bold, centered, easy to read, no edge cutoff. */
  async renderCaptionToPng(workDir, segmentIndex, caption) {
    const lines = caption.split(/\\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) lines.push(' ');
    const escapeXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    // TikTok-style: large, bold, centered. 120px font fits ~18 chars/line with safe margins.
    const fontSize = 120;
    const lineHeight = 150;
    const totalTextHeight = lines.length * lineHeight;
    const startY = 960 - totalTextHeight / 2 + lineHeight * 0.5;
    const ts = lines.map((line, i) => `<tspan x="540" dy="${i === 0 ? startY : lineHeight}" text-anchor="middle">${escapeXml(line)}</tspan>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <text x="540" y="0" text-anchor="middle" font-size="${fontSize}" font-family="Arial Black, Arial, sans-serif" font-weight="900" fill="white" stroke="black" stroke-width="8" stroke-linejoin="round" paint-order="stroke fill">${ts}</text>
</svg>`;
    const pngPath = path.join(workDir, `seg_${segmentIndex}_caption.png`);
    await sharp(Buffer.from(svg))
      .png()
      .toFile(pngPath);
    return pngPath;
  }

  /** Write ASS subtitle file for one segment (works without libfreetype/drawtext). */
  async writeAssCaption(workDir, segmentIndex, caption, durationSec) {
    const start = '0:00:00.00';
    const end = this.assTime(durationSec);
    const text = caption.replace(/\\n/g, '\\N').replace(/\r/g, '').replace(/\n/g, '\\N');
    const ass = [
      '[Script Info]',
      'ScriptType: v4.00+',
      'PlayResX: 1080',
      'PlayResY: 1920',
      '',
      '[V4+ Styles]',
      'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
      'Style: Caption,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H66000000,-1,0,0,0,100,100,0,0,1,2,2,2,40,40,200,1',
      '',
      '[Events]',
      'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
      `Dialogue: 0,${start},${end},Caption,,0,0,0,,${text}`
    ].join('\n');
    const assPath = path.join(workDir, `seg_${segmentIndex}.ass`);
    await fs.writeFile(assPath, ass, 'utf8');
    return assPath;
  }

  assTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const cs = Math.floor((seconds % 1) * 100);
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  /** Run ffmpeg with args; log on failure, return promise. */
  async runFfmpeg(ffmpegPath, args, logLabel) {
    return new Promise((resolve, reject) => {
      const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stderr = '';
      proc.stderr.setEncoding('utf8');
      proc.stderr.on('data', (c) => { stderr += c; });
      proc.on('close', (code) => {
        if (code === 0) resolve();
        else {
          console.error(`[AIVideoGenerator] ${logLabel} failed (code=${code}). Args:`, JSON.stringify(args));
          console.error(`[AIVideoGenerator] stderr (last 600 chars):`, stderr.slice(-600));
          reject(new Error(`${logLabel}: ${stderr.slice(-400)}`));
        }
      });
      proc.on('error', (err) => reject(err));
    });
  }

  /** Render one segment in two steps: (1) Ken Burns video, (2) overlay caption PNG. Uses only built-in overlay filter. */
  async renderOneSegment(ffmpegPath, imagePath, caption, durationSec, segmentIndex, outputPath) {
    console.log(`[AIVideoGenerator] Rendering segment ${segmentIndex} (${durationSec.toFixed(1)}s)...`);
    const workDir = path.dirname(imagePath);
    const resolvedImg = path.resolve(imagePath);
    const resolvedOut = path.resolve(outputPath);
    const rawPath = path.join(workDir, `seg_${segmentIndex}_raw.mp4`);

    const kenBurnsFilter = this.buildZoomPanFilter(durationSec, segmentIndex);
    const step1Args = [
      '-y', '-loop', '1', '-i', resolvedImg,
      '-vf', kenBurnsFilter,
      '-t', String(durationSec),
      '-pix_fmt', 'yuv420p',
      '-r', '30',
      rawPath
    ];
    await this.runFfmpeg(ffmpegPath, step1Args, `segment ${segmentIndex} (Ken Burns)`);

    const captionPngPath = await this.renderCaptionToPng(workDir, segmentIndex, caption);
    const captionPngResolved = path.resolve(captionPngPath).replace(/\\/g, '/');
    // overlay filter is built-in. TikTok style: caption centered on frame (big, centered text).
    const step2Args = [
      '-y', '-i', rawPath, '-i', captionPngResolved,
      '-filter_complex', '[0:v][1:v]overlay=(main_w-overlay_w)/2:(main_h-overlay_h)/2:format=auto',
      '-c:a', 'copy',
      resolvedOut
    ];
    try {
      await this.runFfmpeg(ffmpegPath, step2Args, `segment ${segmentIndex} (caption overlay)`);
    } finally {
      await fs.unlink(rawPath).catch(() => {});
      await fs.unlink(captionPngPath).catch(() => {});
    }
  }

  escapeDrawtext(text) {
    const NEWLINE_PLACEHOLDER = '\u0001';
    return text
      .replace(/\\n/g, NEWLINE_PLACEHOLDER)
      .replace(/\\/g, '\\\\')
      .replace(NEWLINE_PLACEHOLDER, '\\n')
      .replace(/'/g, "\\'")
      .replace(/:/g, '\\:')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]');
  }

  generateScript(title, articleText) {
    const paragraphs = articleText.split('\n\n').map(p => p.trim()).filter(p => p.length > 50 && p.length < 500);
    const selectedParagraphs = paragraphs.slice(0, 3);
    const keySentences = [];
    selectedParagraphs.forEach(para => {
      const sentences = para.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 20 && s.length < 200);
      if (sentences.length > 0) keySentences.push(sentences[0]);
    });
    let script = title + '. ';
    if (keySentences.length > 0) script += keySentences.slice(0, 3).join(' ') + '. ';
    script += 'Read the full story at ELLE.com.';
    const words = script.split(' ');
    if (words.length > 100) script = words.slice(0, 100).join(' ') + '...';
    return script;
  }

  async generateMockVoiceover(script, outputPath) {
    // Create silent audio without lavfi: write raw PCM then encode to MP3
    const wordCount = script.split(/\s+/).filter(Boolean).length;
    const estimatedDuration = Math.max(5, Math.min(60, wordCount / 2.5));
    const sampleRate = 44100;
    const numBytes = Math.floor(estimatedDuration * sampleRate) * 4; // stereo 16-bit: 4 bytes per frame
    const silence = Buffer.alloc(numBytes, 0);
    const workDir = path.dirname(outputPath);
    const rawPath = path.join(workDir, 'silence.raw');

    await fs.writeFile(rawPath, silence);

    return new Promise((resolve, reject) => {
      ffmpeg()
        .input(rawPath)
        .inputOptions(['-f', 's16le', '-ar', String(sampleRate), '-ac', '2'])
        .outputOptions(['-t', String(estimatedDuration), '-c:a', 'libmp3lame', '-b:a', '128k'])
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', async (err) => {
          console.warn('Voiceover encode failed:', err.message);
          try {
            await fs.unlink(rawPath).catch(() => {});
          } catch (_) {}
          reject(err);
        })
        .run();
    });
  }

  async generateCaptions(script, outputPath) {
    // Simple word-by-word captions
    const words = script.split(' ');
    const wordsPerSecond = 2.5; // Average speaking rate
    const wordsPerCaption = 4; // 4 words per caption line
    
    let srtContent = '';
    let captionIndex = 1;
    let currentTime = 0;
    
    for (let i = 0; i < words.length; i += wordsPerCaption) {
      const captionWords = words.slice(i, i + wordsPerCaption);
      const duration = captionWords.length / wordsPerSecond;
      const endTime = currentTime + duration;
      
      srtContent += `${captionIndex}\n`;
      srtContent += `${this.formatSRTTime(currentTime)} --> ${this.formatSRTTime(endTime)}\n`;
      srtContent += `${captionWords.join(' ')}\n\n`;
      
      captionIndex++;
      currentTime = endTime;
    }
    
    await fs.writeFile(outputPath, srtContent);
  }

  formatSRTTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  }

  async composeVideo(imagePaths, audioPath, srtPath, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(audioPath, (err, metadata) => {
        if (err) {
          this.composeVideoWithDuration(imagePaths, audioPath, outputPath, 15, resolve, reject);
          return;
        }
        const totalDuration = metadata.format.duration || 15;
        this.composeVideoWithDuration(imagePaths, audioPath, outputPath, totalDuration, resolve, reject);
      });
    });
  }

  composeVideoWithDuration(imagePaths, audioPath, outputPath, totalDuration, resolve, reject) {
    const durationPerImage = totalDuration / imagePaths.length;
    const workDir = path.dirname(imagePaths[0]);
    const listPath = path.join(workDir, 'concat_list.txt');

    const lines = [];
    for (const imgPath of imagePaths) {
      const absPath = path.isAbsolute(imgPath) ? imgPath : path.resolve(workDir, path.basename(imgPath));
      const escaped = absPath.replace(/\\/g, '/').replace(/'/g, "'\\''");
      lines.push(`file '${escaped}'`);
      lines.push(`duration ${durationPerImage}`);
    }
    // Concat demuxer: last file needs to be listed again so its duration is applied
    if (imagePaths.length > 0) {
      const lastPath = path.isAbsolute(imagePaths[imagePaths.length - 1]) ? imagePaths[imagePaths.length - 1] : path.resolve(workDir, path.basename(imagePaths[imagePaths.length - 1]));
      const lastEscaped = lastPath.replace(/\\/g, '/').replace(/'/g, "'\\''");
      lines.push(`file '${lastEscaped}'`);
    }

    const resolvedOutputPath = path.resolve(outputPath);
    const resolvedListPath = path.resolve(listPath);
    const resolvedAudioPath = path.resolve(audioPath);
    const ffmpegPath = this.ffmpegPaths?.ffmpegPath || findFfmpeg()?.ffmpegPath;

    fs.writeFile(listPath, lines.join('\n'), 'utf8')
      .then(() => fs.unlink(resolvedOutputPath).catch(() => {}))
      .then(() => {
        // Run ffmpeg via spawn so we have full control over args and avoid fluent-ffmpeg quirks
        if (ffmpegPath) {
          const args = [
            '-y',
            '-f', 'concat', '-safe', '0', '-i', resolvedListPath,
            '-i', resolvedAudioPath,
            '-filter_complex', '[0:v]scale=1080:1920,fps=30,format=yuv420p[v]',
            '-map', '[v]',
            '-map', '1:a',
            '-c:v', 'libx264',
            '-preset', 'medium',
            '-crf', '23',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-ar', '44100',
            '-shortest',
            resolvedOutputPath
          ];
          const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
          let stderr = '';
          proc.stderr.setEncoding('utf8');
          proc.stderr.on('data', (chunk) => {
            stderr += chunk;
            process.stderr.write(chunk);
          });
          proc.on('close', (code) => {
            if (code === 0) {
              resolve();
            } else {
              console.error('FFmpeg stderr:', stderr);
              reject(new Error(`ffmpeg exited with code ${code}: ${stderr.split('\n').slice(-3).join(' ')}`));
            }
          });
          proc.on('error', (err) => reject(err));
          return;
        }
        // Fallback: fluent-ffmpeg. complexFilter(..., ['v']) already adds -map [v], so do NOT add it again in outputOptions
        const command = ffmpeg()
          .input(listPath)
          .inputOptions(['-f', 'concat', '-safe', '0'])
          .input(audioPath)
          .complexFilter(
            '[0:v]scale=1080:1920,fps=30,format=yuv420p[v]',
            ['v']
          )
          .outputOptions([
            '-map', '1:a',
            '-c:v', 'libx264',
            '-preset', 'medium',
            '-crf', '23',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-ar', '44100',
            '-shortest',
            '-y'
          ])
          .output(resolvedOutputPath)
          .on('stderr', (line) => console.error('ffmpeg stderr:', line))
          .on('end', () => resolve())
          .on('error', (err) => {
            console.error('FFmpeg error:', err);
            reject(err);
          });
        command.run();
      })
      .catch(reject);
  }

  async generateThumbnail(videoPath, videoId, outputDir) {
    const thumbnailPath = path.join(outputDir, `${videoId}-thumb.jpg`);
    
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({
          timestamps: ['00:00:02'],
          filename: path.basename(thumbnailPath),
          folder: path.dirname(thumbnailPath),
          size: '1080x1920'
        })
        .on('end', () => resolve(thumbnailPath))
        .on('error', (err) => {
          console.warn('Thumbnail generation failed:', err.message);
          // Return path anyway - thumbnail might still be created
          resolve(thumbnailPath);
        });
    });
  }

  async getVideoDuration(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(err);
        } else {
          resolve(Math.floor(metadata.format.duration || 0));
        }
      });
    });
  }
}
