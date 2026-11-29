/**
 * process-heroine-art.mjs
 * 零外部相依（使用 Node.js + 無頭 Chrome Canvas）完成：
 * 1. 表情窗草稿裁切與轉檔 -> app/www/assets/expressions/heroines/<id>/{story-daily,happy,story-shy,surprised}.webp (256x256, Q=0.90)
 * 2. 舞台立繪智慧四邊 BFS 去灰底（保留內部淺金／銀白髮與白衣）＋1px 邊緣抗鋸齒去灰邊 -> 1024x1536 透明 WebP
 * 3. 輸出深色棋盤格去背檢核拼圖至 scratch/cutout-qa-<id>.png 供 Visual QA 複驗
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const MOD_ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const DRAFTS_ROOT = path.join(MOD_ROOT, 'tools', 'art-drafts', 'ART-5');
const STAGE_OUT_DIR = path.join(MOD_ROOT, 'app', 'www', 'assets', 'ai-girls', 'stage');
const FACE_OUT_ROOT = path.join(MOD_ROOT, 'app', 'www', 'assets', 'expressions', 'heroines');
const SCRATCH_DIR = 'C:\\Users\\shiny\\.gemini\\antigravity\\brain\\9cc567f7-3a99-4a8c-a318-9161d2a3f26e\\scratch';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const FACE_KEYS = ['story-daily', 'happy', 'story-shy', 'surprised'];
const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function findDraftFile(dir, baseName) {
  for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
    const p = path.join(dir, `${baseName}${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function decodeDataUrl(dataUrl) {
  const m = String(dataUrl || '').match(/^data:image\/[a-z0-9.+-]+;base64,([a-z0-9+/=\s]+)$/i);
  if (!m) throw new Error('Invalid output Data URL');
  return Buffer.from(m[1], 'base64');
}

function isValidWebp(buf) {
  return buf.length >= 12
    && buf.subarray(0, 4).toString('ascii') === 'RIFF'
    && buf.subarray(8, 12).toString('ascii') === 'WEBP';
}

async function launchChrome(dir) {
  const proc = spawn(CHROME_PATH, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank',
  ], { stdio: 'ignore' });
  const pf = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 80; i++) {
    if (fs.existsSync(pf)) {
      try {
        const port = Number(fs.readFileSync(pf, 'utf8').trim().split(/\r?\n/)[0]);
        if (port > 0) return { proc, port };
      } catch {}
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  proc.kill('SIGKILL');
  throw new Error('Chrome DevToolsActivePort timeout');
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
  }
  async connect() {
    await new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) rej(new Error(m.error.message));
        else res(m.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          rej(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
      this.pending.set(id, {
        res: (val) => { clearTimeout(timer); res(val); },
        rej: (err) => { clearTimeout(timer); rej(err); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalAsync(bodyExpr) {
    const r = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${bodyExpr} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'CDP eval error');
    }
    return r.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function processHeroine(cdp, serverBase, heroineId) {
  const draftDir = path.join(DRAFTS_ROOT, heroineId);
  if (!fs.existsSync(draftDir)) {
    throw new Error(`找不到草稿資料夾：${draftDir}`);
  }
  const stageFile = findDraftFile(draftDir, 'stage-full');

  const faceFiles = {};
  for (const fk of FACE_KEYS) {
    const f = findDraftFile(draftDir, `face-${fk}`);
    if (f) faceFiles[fk] = path.basename(f);
  }
  if (!stageFile && Object.keys(faceFiles).length === 0) {
    throw new Error(`${heroineId} 草稿資料夾內沒有任何 stage-full 或 face-* 圖檔`);
  }

  const stageFileName = stageFile ? path.basename(stageFile) : '';

  const result = await cdp.evalAsync(`
    const loadImg = (url) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load ' + url));
      img.src = url;
    });

    // 1. 處理 4 張表情窗 256x256 WebP (品質 0.90)
    const faceDataUrls = {};
    const faceCanvases = {};
    const faceMap = ${JSON.stringify(faceFiles)};
    for (const [key, fname] of Object.entries(faceMap)) {
      const img = await loadImg('${serverBase}/draft/${heroineId}/' + encodeURIComponent(fname));
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = Math.max(0, Math.round((img.naturalWidth - side) / 2));
      const sy = Math.max(0, Math.round((img.naturalHeight - side) * 0.35));
      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 256;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
      faceCanvases[key] = cv;
      faceDataUrls[key] = cv.toDataURL('image/webp', 0.90);
    }

    // 2. 處理舞台立繪：四邊連通 BFS 去淺灰平底＋1px 邊緣抗鋸齒去灰邊（有 stage-full 時才執行）
    let bgRgb = null;
    let headroomPct = null;
    let stageWebpDataUrl = '';
    let stageOutCv = null;
    const stageName = ${JSON.stringify(stageFileName)};
    if (stageName) {
      const stageImg = await loadImg('${serverBase}/draft/${heroineId}/' + encodeURIComponent(stageName));
      const w = stageImg.naturalWidth;
      const h = stageImg.naturalHeight;
      const rawCv = document.createElement('canvas');
      rawCv.width = w;
      rawCv.height = h;
      const rawCtx = rawCv.getContext('2d', { willReadFrequently: true });
      rawCtx.drawImage(stageImg, 0, 0);
      const imgData = rawCtx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const samplePts = [];
      const margin = 4;
      for (const [bx, by] of [[margin, margin], [w - margin - 6, margin], [margin, h - margin - 6], [w - margin - 6, h - margin - 6]]) {
        for (let dy = 0; dy < 5; dy++) {
          for (let dx = 0; dx < 5; dx++) {
            const px = Math.min(w - 1, Math.max(0, bx + dx));
            const py = Math.min(h - 1, Math.max(0, by + dy));
            const off = (py * w + px) * 4;
            samplePts.push([data[off], data[off + 1], data[off + 2]]);
          }
        }
      }
      const median = (arr) => {
        const s = [...arr].sort((a, b) => a - b);
        return s[Math.floor(s.length / 2)];
      };
      const bgR = median(samplePts.map((p) => p[0]));
      const bgG = median(samplePts.map((p) => p[1]));
      const bgB = median(samplePts.map((p) => p[2]));
      bgRgb = [bgR, bgG, bgB];

      const colorDist = (r, g, b) => Math.hypot(r - bgR, g - bgG, b - bgB);
      const saturation = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let qHead = 0;
      let qTail = 0;
      const enqueue = (idxPixel) => {
        if (!visited[idxPixel]) {
          visited[idxPixel] = 1;
          queue[qTail++] = idxPixel;
        }
      };
      for (let x = 0; x < w; x++) {
        enqueue(x);
        enqueue((h - 1) * w + x);
      }
      for (let y = 0; y < h; y++) {
        enqueue(y * w);
        enqueue(y * w + (w - 1));
      }

      while (qHead < qTail) {
        const p = queue[qHead++];
        const off = p * 4;
        const r = data[off], g = data[off + 1], b = data[off + 2];
        if (colorDist(r, g, b) <= 28 && saturation(r, g, b) <= 22) {
          data[off + 3] = 0;
          const x = p % w;
          const y = (p - x) / w;
          if (x > 0) enqueue(p - 1);
          if (x < w - 1) enqueue(p + 1);
          if (y > 0) enqueue(p - w);
          if (y < h - 1) enqueue(p + w);
        }
      }

      // 2b. 第二階段：偵測並清除被頭髮／肢體／武器包圍的「內部封閉純平灰背景孔洞」（含白衣邊界守衛）
      const holeVisited = new Uint8Array(w * h);
      const holeQueue = new Int32Array(w * h);
      const bgLum = (bgR + bgG + bgB) / 3;
      const isFlatHoleSeed = (off) => {
        if (data[off + 3] === 0) return false;
        const r = data[off], g = data[off + 1], b = data[off + 2];
        return colorDist(r, g, b) <= 18 && saturation(r, g, b) <= 12;
      };
      for (let startP = 0; startP < w * h; startP++) {
        if (visited[startP] || holeVisited[startP]) continue;
        if (!isFlatHoleSeed(startP * 4)) continue;
        let hHead = 0;
        let hTail = 0;
        holeVisited[startP] = 1;
        holeQueue[hTail++] = startP;
        let sumDist = 0;
        let sumLum = 0;
        let sumLumSq = 0;
        const borderSet = new Set();
        while (hHead < hTail) {
          const p = holeQueue[hHead++];
          const off = p * 4;
          const r = data[off], g = data[off + 1], b = data[off + 2];
          const lum = (r + g + b) / 3;
          sumDist += colorDist(r, g, b);
          sumLum += lum;
          sumLumSq += lum * lum;
          const x = p % w;
          const y = (p - x) / w;
          const neighbors = [];
          if (x > 0) neighbors.push(p - 1);
          if (x < w - 1) neighbors.push(p + 1);
          if (y > 0) neighbors.push(p - w);
          if (y < h - 1) neighbors.push(p + w);
          for (const np of neighbors) {
            if (!visited[np] && !holeVisited[np] && isFlatHoleSeed(np * 4)) {
              holeVisited[np] = 1;
              holeQueue[hTail++] = np;
            } else if (data[np * 4 + 3] > 0 && !isFlatHoleSeed(np * 4)) {
              borderSet.add(np);
            }
          }
        }
        if (hTail >= 16) {
          let brightWhiteBorderCount = 0;
          for (const bp of borderSet) {
            const bOff = bp * 4;
            const br = data[bOff], bg = data[bOff + 1], bb = data[bOff + 2];
            const bLum = (br + bg + bb) / 3;
            if (bLum >= bgLum + 6 && saturation(br, bg, bb) <= 24) {
              brightWhiteBorderCount++;
            }
          }
          const borderCount = borderSet.size;
          const whiteBorderRatio = borderCount > 0 ? brightWhiteBorderCount / borderCount : 0;
          const meanDist = sumDist / hTail;
          const meanLum = sumLum / hTail;
          const variance = Math.max(0, sumLumSq / hTail - meanLum * meanLum);
          const stdDev = Math.sqrt(variance);
          // 雙重門檻：極純平背景核心 (meanDist <= 5.8) 直接清除；中度接近背景區 (<= 7.5) 需通過白衣邊界守衛，避免穿孔且不漏白襪／白袖旁真背景孔
          const isUltraFlatBgCore =
            meanDist <= 5.8 &&
            stdDev <= 3.2 &&
            Math.abs(meanLum - bgLum) <= 3.0;
          const isGuardedBgHole =
            meanDist <= 7.5 &&
            stdDev <= 3.8 &&
            Math.abs(meanLum - bgLum) <= 4.5 &&
            whiteBorderRatio < 0.55;
          if (isUltraFlatBgCore || isGuardedBgHole) {
            for (let i = 0; i < hTail; i++) {
              data[holeQueue[i] * 4 + 3] = 0;
            }
          }
        }
      }

      const alphaSnapshot = new Uint8Array(w * h);
      for (let p = 0; p < w * h; p++) alphaSnapshot[p] = data[p * 4 + 3];

      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (alphaSnapshot[p] === 0) continue;
          const touchesBg =
            alphaSnapshot[p - 1] === 0 ||
            alphaSnapshot[p + 1] === 0 ||
            alphaSnapshot[p - w] === 0 ||
            alphaSnapshot[p + w] === 0;
          if (!touchesBg) continue;
          const off = p * 4;
          const r = data[off], g = data[off + 1], b = data[off + 2];
          const dist = colorDist(r, g, b);
          const sat = saturation(r, g, b);
          if (dist <= 52 && sat <= 32) {
            const factor = Math.max(0.18, Math.min(1, (dist - 22) / 30));
            data[off + 3] = Math.round(data[off + 3] * factor);
            const inv = 1 - factor;
            if (factor > 0.2) {
              data[off] = Math.max(0, Math.min(255, Math.round((r - bgR * inv) / factor)));
              data[off + 1] = Math.max(0, Math.min(255, Math.round((g - bgG * inv) / factor)));
              data[off + 2] = Math.max(0, Math.min(255, Math.round((b - bgB * inv) / factor)));
            }
          }
        }
      }
      rawCtx.putImageData(imgData, 0, 0);

      let minX = w, minY = h, maxX = 0, maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) {
        throw new Error('去背後人物邊界為空，請檢查圖片與容差');
      }

      const boxW = maxX - minX + 1;
      const boxH = maxY - minY + 1;
      const outW = 1024;
      const outH = 1536;
      const topSafe = Math.round(outH * 0.085);
      const maxDrawH = outH - topSafe - 4;
      const maxDrawW = outW - 24;
      const scale = Math.min(maxDrawW / boxW, maxDrawH / boxH);
      const drawW = Math.round(boxW * scale);
      const drawH = Math.round(boxH * scale);
      const drawY = outH - drawH - 2;
      const idealX = Math.round(outW * 0.54 - drawW / 2);
      const drawX = Math.max(12, Math.min(outW - drawW - 12, idealX));
      headroomPct = Math.round((drawY / outH) * 1000) / 10;

      stageOutCv = document.createElement('canvas');
      stageOutCv.width = outW;
      stageOutCv.height = outH;
      const stageOutCtx = stageOutCv.getContext('2d');
      stageOutCtx.imageSmoothingEnabled = true;
      stageOutCtx.imageSmoothingQuality = 'high';
      stageOutCtx.drawImage(rawCv, minX, minY, boxW, boxH, drawX, drawY, drawW, drawH);
      stageWebpDataUrl = stageOutCv.toDataURL('image/webp', 0.92);
    }

    // 3. 生成深色棋盤格去背檢核拼圖 (cutout-qa PNG)
    const qaCv = document.createElement('canvas');
    qaCv.width = 1080;
    qaCv.height = 768;
    const qaCtx = qaCv.getContext('2d');
    const tile = 16;
    for (let gy = 0; gy < 768; gy += tile) {
      for (let gx = 0; gx < 512; gx += tile) {
        qaCtx.fillStyle = ((gx / tile + gy / tile) % 2 === 0) ? '#1B1613' : '#2C231D';
        qaCtx.fillRect(gx, gy, tile, tile);
      }
    }
    if (stageOutCv) {
      qaCtx.drawImage(stageOutCv, 0, 0, 1024, 1536, 0, 0, 512, 768);
    } else {
      qaCtx.strokeStyle = 'rgba(212, 164, 76, 0.35)';
      qaCtx.lineWidth = 2;
      qaCtx.strokeRect(24, 24, 464, 720);
    }
    qaCtx.fillStyle = '#14110F';
    qaCtx.fillRect(512, 0, 568, 768);
    const positions = [
      ['story-daily', 532, 90],
      ['happy', 804, 90],
      ['story-shy', 532, 370],
      ['surprised', 804, 370],
    ];
    for (const [k, px, py] of positions) {
      if (faceCanvases[k]) {
        qaCtx.drawImage(faceCanvases[k], px, py, 256, 256);
      } else {
        qaCtx.fillStyle = '#211B17';
        qaCtx.fillRect(px, py, 256, 256);
      }
    }
    const qaPngDataUrl = qaCv.toDataURL('image/png');

    return {
      bgRgb,
      headroomPct,
      hasStage: Boolean(stageWebpDataUrl),
      faceKeysProcessed: Object.keys(faceDataUrls),
      faceDataUrls,
      stageWebpDataUrl,
      qaPngDataUrl,
    };
  `);

  fs.mkdirSync(SCRATCH_DIR, { recursive: true });

  let stageBytes = 0;
  let stageOutPath = '';
  if (result.stageWebpDataUrl) {
    fs.mkdirSync(STAGE_OUT_DIR, { recursive: true });
    const stageBuf = decodeDataUrl(result.stageWebpDataUrl);
    if (!isValidWebp(stageBuf)) throw new Error(`${heroineId} 舞台 WebP 格式驗證失敗`);
    stageOutPath = path.join(STAGE_OUT_DIR, `${heroineId}.webp`);
    fs.writeFileSync(stageOutPath, stageBuf);
    stageBytes = stageBuf.length;
  }

  const faceReport = {};
  if (result.faceKeysProcessed.length > 0) {
    const faceDir = path.join(FACE_OUT_ROOT, heroineId);
    fs.mkdirSync(faceDir, { recursive: true });
    for (const fk of result.faceKeysProcessed) {
      const fBuf = decodeDataUrl(result.faceDataUrls[fk]);
      if (!isValidWebp(fBuf)) throw new Error(`${heroineId} 表情 ${fk} WebP 格式驗證失敗`);
      if (fBuf.length > 80 * 1024) throw new Error(`${heroineId} 表情 ${fk} 超過 80KB (${fBuf.length} bytes)`);
      const fPath = path.join(faceDir, `${fk}.webp`);
      fs.writeFileSync(fPath, fBuf);
      faceReport[fk] = fBuf.length;
    }
  }

  const qaBuf = decodeDataUrl(result.qaPngDataUrl);
  const qaPath = path.join(SCRATCH_DIR, `cutout-qa-${heroineId}.png`);
  fs.writeFileSync(qaPath, qaBuf);

  return {
    heroineId,
    bgRgb: result.bgRgb,
    headroomPct: result.headroomPct,
    hasStage: result.hasStage,
    stageBytes,
    stageOutPath,
    faceBytes: faceReport,
    qaPath,
  };
}

async function main() {
  const args = process.argv.slice(2).filter(Boolean);
  if (!args.length) {
    console.error('Usage: node process-heroine-art.mjs <heroineId> [<heroineId2> ...]');
    process.exit(1);
  }
  const ids = args[0] === '--all'
    ? fs.readdirSync(DRAFTS_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    : args;

  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url, 'http://127.0.0.1');
    if (urlObj.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body></body></html>');
      return;
    }
    if (urlObj.pathname.startsWith('/draft/')) {
      const parts = decodeURIComponent(urlObj.pathname.slice('/draft/'.length)).split('/');
      const target = path.resolve(DRAFTS_ROOT, ...parts);
      if (!target.startsWith(DRAFTS_ROOT) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
      return;
    }
    res.writeHead(404); res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port: srvPort } = server.address();
  const baseUrl = `http://127.0.0.1:${srvPort}`;

  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-art-proc-'));
  const { proc, port } = await launchChrome(userDir);
  let cdp = null;
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    cdp = new CDP(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: `${baseUrl}/` });
    await new Promise((r) => setTimeout(r, 600));

    const results = [];
    for (const id of ids) {
      results.push(await processHeroine(cdp, baseUrl, id));
    }
    console.log(JSON.stringify({ ok: true, results }, null, 2));
  } finally {
    cdp?.close();
    try { proc.kill('SIGKILL'); } catch {}
    server.closeAllConnections?.();
    server.close();
    await new Promise((r) => setTimeout(r, 350));
    try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
