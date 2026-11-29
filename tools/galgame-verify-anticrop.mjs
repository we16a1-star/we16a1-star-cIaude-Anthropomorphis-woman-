#!/usr/bin/env node
/**
 * tools/galgame-verify-anticrop.mjs
 * 針對實機回報「故事中人物又被裁切」進行專項幾何檢查與截圖存檔：
 *   1. 1556×992（實際視窗尺寸）四場景對話模式
 *   2. 1920×1000（Windows 11 最大化含工作列）default / night
 *   3. 1280×820 與 1556×992 的 .has-web-pending（驗證 .vn-stage 滿版、.pending-turn 不遮臉／花飾）
 *   4. 700×760（<760px 窄視窗）與 900×820（伴隨分欄）三場景（驗證不退回 32% 0%、人物不裁切）
 *   5. 1280×820 的 .g43-story-opening（驗證無條紋跳切）
 *   6. .story-empty -> 開始故事切換後 .pa-face 自動歸位且不飄於左上角、與 #dialogueName 零重疊
 *   7. .bundled-story-cg（橫式與直式 CG 無 -2% 頂端裁切）
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WWW_DIR = path.join(ROOT, 'app', 'www');
const VERIFY_DIR = path.join(ROOT, 'tools', 'galgame-verify');
const SHOTS_DIR = path.join(VERIFY_DIR, 'shots-anticrop');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

fs.mkdirSync(SHOTS_DIR, { recursive: true });

const measureAfter = JSON.parse(
  fs.readFileSync(path.join(VERIFY_DIR, 'measure-after.json'), 'utf8')
);
const SCENES_BY_KEY = Object.fromEntries(measureAfter.scenes.map(s => [s.key, s]));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
        let rel = cleanUrl === '/' ? '/index.html' : cleanUrl;
        rel = rel.replace(/^\/+/, '');
        const full = path.resolve(WWW_DIR, rel);
        if (!full.startsWith(WWW_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        fs.createReadStream(full).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function launchChrome(userDataDir) {
  const proc = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  );
  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  const startAt = Date.now();
  while (Date.now() - startAt < 10000) {
    if (fs.existsSync(portFile)) {
      const text = fs.readFileSync(portFile, 'utf8').trim();
      const port = Number(text.split(/\r?\n/)[0]);
      if (port > 0) return { proc, port };
    }
    await new Promise(r => setTimeout(r, 100));
  }
  proc.kill('SIGKILL');
  throw new Error('等待 Chrome DevToolsActivePort 逾時');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(`頁面執行錯誤: ${JSON.stringify(res.exceptionDetails)}`);
    return res.result ? res.result.value : undefined;
  }
  close() { try { this.ws.close(); } catch {} }
}

function buildProbeFn() {
  return function checkAntiCrop(sceneMeta, label, stateKind) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const box = el => {
      if (!el) return null;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return null;
      const r = el.getBoundingClientRect();
      if (r.width <= 0.5 || r.height <= 0.5) return null;
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const intersectArea = (a, b) => {
      if (!a || !b) return 0;
      return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
             Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    };
    const parseObjPos = str => {
      const parts = String(str || '50% 50%').trim().split(/\s+/);
      const p = (v, def) => v?.endsWith('%') ? parseFloat(v) / 100 : (v === 'left' || v === 'top' ? 0 : (v === 'right' || v === 'bottom' ? 1 : (v === 'center' ? 0.5 : def)));
      return { px: p(parts[0], 0.5), py: p(parts[1] || parts[0], 0.5) };
    };

    const stage = document.querySelector('#tab-story .vn-stage');
    const stageRect = box(stage);
    const img = document.getElementById('storyDefaultArt');
    const imgRect = box(img);
    const imgSt = img ? getComputedStyle(img) : null;
    const objPos = parseObjPos(imgSt?.objectPosition);
    const natW = img?.naturalWidth || sceneMeta.width;
    const natH = img?.naturalHeight || sceneMeta.height;
    const coverScale = imgRect ? Math.max(imgRect.width / natW, imgRect.height / natH) : 1;
    const drawW = natW * coverScale;
    const drawH = natH * coverScale;
    const offX = (imgRect ? imgRect.left : 0) + ((imgRect ? imgRect.width : vw) - drawW) * objPos.px;
    const offY = (imgRect ? imgRect.top : 0) + ((imgRect ? imgRect.height : vh) - drawH) * objPos.py;
    const mapX = pct => offX + (pct / 100) * drawW;
    const mapY = pct => offY + (pct / 100) * drawH;

    const faceRect = {
      left: mapX(sceneMeta.faceLeftPct),
      top: mapY(sceneMeta.faceTopPct),
      right: mapX(sceneMeta.faceRightPct),
      bottom: mapY(sceneMeta.chinYPct)
    };
    faceRect.width = faceRect.right - faceRect.left;
    faceRect.height = faceRect.bottom - faceRect.top;

    const crownRect = {
      left: mapX(sceneMeta.headLeftPct),
      top: mapY(sceneMeta.crownTopPct),
      right: mapX(sceneMeta.headRightPct),
      bottom: mapY(sceneMeta.faceTopPct)
    };
    crownRect.width = crownRect.right - crownRect.left;
    crownRect.height = crownRect.bottom - crownRect.top;

    const dlgWin = box(document.querySelector('.vn-dialogue-window'));
    const choicesBox = box(document.getElementById('choices'));
    const pendingBox = box(document.querySelector('#choices .pending-turn'));
    const paFace = box(document.querySelector('.pa-face'));
    const speakerBox = box(document.querySelector('.vn-speaker'));
    const startCharRect = box(document.getElementById('startCharacterArt'));

    const faceInsideScreen = faceRect.left >= -1 && faceRect.right <= vw + 1 && faceRect.top >= -1 && faceRect.bottom <= vh + 1;
    const crownInsideScreen = crownRect.top >= -1 && crownRect.left >= -1 && crownRect.right <= vw + 1;
    const fullStage = !!stageRect && Math.abs(stageRect.width - vw) <= 1.5 && Math.abs(stageRect.height - vh) <= 1.5;

    const uiItems = [
      ['dialogue-window', dlgWin],
      ['choices', choicesBox],
      ['pending-turn', pendingBox],
      ['speaker-name', speakerBox],
      ['pa-face', paFace]
    ].filter(x => x[1]);

    const collisions = [];
    for (const [name, b] of uiItems) {
      const fa = intersectArea(b, faceRect);
      const ca = intersectArea(b, crownRect);
      if (fa > 0.5 || ca > 0.5) collisions.push({ element: name, faceArea: +fa.toFixed(1), crownArea: +ca.toFixed(1) });
    }

    return {
      label,
      stateKind,
      scene: sceneMeta.key,
      viewport: `${vw}x${vh}`,
      stageWidth: stageRect ? +stageRect.width.toFixed(1) : 0,
      fullStage,
      imgVisible: !!imgRect,
      objectPosition: imgSt?.objectPosition || '',
      startCharacterVisible: !!startCharRect,
      faceCenterScreenXPct: +((mapX(sceneMeta.faceCenterXPct) / vw) * 100).toFixed(2),
      crownTopScreenPct: +((crownRect.top / vh) * 100).toFixed(2),
      faceInsideScreen,
      crownInsideScreen,
      paFaceRect: paFace,
      paVsName: +intersectArea(paFace, speakerBox).toFixed(1),
      collisions
    };
  };
}

async function applyAntiCropState(cdp, { width, height, sceneKey, stateKind }) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await cdp.eval(`window.dispatchEvent(new Event('resize'))`);
  await new Promise(r => setTimeout(r, 200));

  const sceneMeta = SCENES_BY_KEY[sceneKey];
  const titles = {
    default: '白天・藏書閣中庭',
    'soft-morning': '晨光・窗邊獨坐',
    'evening-reading': '傍晚・書桌旁',
    night: '夜間・燈下閱讀'
  };

  await cdp.eval(`(async () => {
    const tab = document.getElementById('tab-story');
    const stage = document.querySelector('.vn-stage');
    const img = document.getElementById('storyDefaultArt');
    const choices = document.getElementById('choices');
    const dlgName = document.getElementById('dialogueName');
    const dlgText = document.getElementById('dialogueText');
    const label = document.querySelector('.stage-scene-label');
    const saveBtn = document.getElementById('storySaveHudBtn');
    const exitBtn = document.getElementById('exitStoryHudBtn');
    const bgmPill = document.getElementById('vnBgmNowPlayingBtn');

    tab.classList.remove('story-empty', 'g43-story-opening', 'has-web-pending', 'text-only', 'has-custom-portrait', 'has-bundled-cg');
    if (${JSON.stringify(stateKind)} === 'opening') {
      tab.classList.add('g43-story-opening');
      choices.innerHTML = '';
    } else if (${JSON.stringify(stateKind)} === 'web-pending') {
      tab.classList.add('has-web-pending');
      choices.innerHTML = '<div class="pending-turn"><div class="web-paste-step"><b>正在等待網頁 AI 回覆…</b><p class="note">右側為完整主角背景，左側為浮動操作區。</p></div><div class="web-flow-intro"><p class="note">已開啟內建官網視窗，送出提示詞並貼回 JSON 即可繼續故事。</p></div></div>';
    } else {
      choices.innerHTML = '';
    }

    if (saveBtn) saveBtn.hidden = false;
    if (exitBtn) exitBtn.hidden = false;
    if (label) { label.hidden = false; label.textContent = ${JSON.stringify(titles[sceneKey])}; }
    if (bgmPill) { bgmPill.hidden = false; bgmPill.textContent = '♪ Nocturne in the Library'; }
    if (dlgName) dlgName.textContent = 'Claude 娘';
    if (dlgText) {
      dlgText.classList.remove('is-line-playing');
      dlgText.textContent = '「書櫃深處的鑰匙我已經替你核對過索引了，不過第七層的閱覽室門鎖還不能確定是否就是它——在還沒有親手對過齒痕前，我可不會隨便下結論喔。」';
    }

    if (window.__portraitAnim?.setStoryEmotion) {
      window.__portraitAnim.setStoryEmotion('curious', 1, 'ac-' + Date.now() + '-' + Math.random());
    }
    const nextSrc = ${JSON.stringify('assets/' + sceneMeta.file)};
    await new Promise(r => requestAnimationFrame(r));
    if (window.__storyArt?.applyScenePack) {
      window.__storyArt.applyScenePack(${JSON.stringify(sceneKey)}, { respectTimeGroup: false });
      await new Promise(r => setTimeout(r, 80));
    }
    stage.dataset.sceneKey = ${JSON.stringify(sceneKey)};
    img.dataset.art = ${JSON.stringify(sceneKey)};
    await new Promise(resolve => {
      if ((img.getAttribute('src') || '') === nextSrc && img.complete && img.naturalWidth > 0) return resolve();
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 1200);
      img.src = nextSrc;
    });
    if (typeof img.decode === 'function') {
      await Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 800))]);
    }
    stage.dataset.sceneKey = ${JSON.stringify(sceneKey)};
    img.dataset.art = ${JSON.stringify(sceneKey)};
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
}

async function main() {
  const { server, baseUrl } = await startStaticServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'galgame-anticrop-'));
  const { proc, port } = await launchChrome(userDataDir);
  let cdp = null;
  const consoleErrors = [];
  const pageErrors = [];

  try {
    const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
    cdp = new CDPClient((targets.find(t => t.type === 'page') || targets[0]).webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    cdp.ws.addEventListener('message', ev => {
      const msg = JSON.parse(String(ev.data));
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        consoleErrors.push(JSON.stringify(msg.params.args?.map(a => a.value || a.description)));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(JSON.stringify(msg.params?.exceptionDetails));
      }
    });

    await cdp.send('Page.navigate', { url: `${baseUrl}/index.html` });
    await cdp.eval(`(async () => {
      const t0 = performance.now();
      while (performance.now() - t0 < 5000) {
        if (document.querySelector('#choices > .start-panel') && window.__portraitAnim?.animators?.length > 0) break;
        await new Promise(r => setTimeout(r, 80));
      }
      await new Promise(r => setTimeout(r, 600));
    })()`);

    // 先檢查 .story-empty 下不該出現孤立的 .pa-face（原本飄在左上角 (24,96) 的問題）
    const titleFaceCheck = await cdp.eval(`(() => {
      window.__portraitAnim?.setStoryEmotion?.('curious', 1, 'title-test-' + Date.now());
      const f = document.querySelector('.pa-face');
      return {
        hasStoryEmptyClass: document.getElementById('tab-story').classList.contains('story-empty'),
        paFaceVisibleInTitle: !!(f && getComputedStyle(f).display !== 'none')
      };
    })()`);

    const probeCases = [
      { label: 'ac_1556x992_default', width: 1556, height: 992, sceneKey: 'default', stateKind: 'dialogue' },
      { label: 'ac_1556x992_soft_morning', width: 1556, height: 992, sceneKey: 'soft-morning', stateKind: 'dialogue' },
      { label: 'ac_1556x992_evening', width: 1556, height: 992, sceneKey: 'evening-reading', stateKind: 'dialogue' },
      { label: 'ac_1556x992_night', width: 1556, height: 992, sceneKey: 'night', stateKind: 'dialogue' },
      { label: 'ac_1920x1000_default', width: 1920, height: 1000, sceneKey: 'default', stateKind: 'dialogue' },
      { label: 'ac_1920x1000_night', width: 1920, height: 1000, sceneKey: 'night', stateKind: 'dialogue' },
      { label: 'ac_1280x820_web_pending_default', width: 1280, height: 820, sceneKey: 'default', stateKind: 'web-pending' },
      { label: 'ac_1556x992_web_pending_morning', width: 1556, height: 992, sceneKey: 'soft-morning', stateKind: 'web-pending' },
      { label: 'ac_700x760_narrow_default', width: 700, height: 760, sceneKey: 'default', stateKind: 'dialogue' },
      { label: 'ac_700x760_narrow_morning', width: 700, height: 760, sceneKey: 'soft-morning', stateKind: 'dialogue' },
      { label: 'ac_700x760_narrow_night', width: 700, height: 760, sceneKey: 'night', stateKind: 'dialogue' },
      { label: 'ac_900x820_companion_default', width: 900, height: 820, sceneKey: 'default', stateKind: 'dialogue' },
      { label: 'ac_900x820_companion_evening', width: 900, height: 820, sceneKey: 'evening-reading', stateKind: 'dialogue' },
      { label: 'ac_1280x820_opening_default', width: 1280, height: 820, sceneKey: 'default', stateKind: 'opening' }
    ];

    const probeFnSrc = buildProbeFn().toString();
    const results = [];
    for (const c of probeCases) {
      await applyAntiCropState(cdp, c);
      const r = await cdp.eval(`(${probeFnSrc})(${JSON.stringify(SCENES_BY_KEY[c.sceneKey])}, ${JSON.stringify(c.label)}, ${JSON.stringify(c.stateKind)})`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SHOTS_DIR, `${c.label}.png`), Buffer.from(shot.data, 'base64'));
      results.push(r);
    }

    // 額外檢查 bundled-story-cg 無頂端 -2% 裁切
    await applyAntiCropState(cdp, { width: 1280, height: 820, sceneKey: 'default', stateKind: 'dialogue' });
    const cgCheck = await cdp.eval(`(async () => {
      const tab = document.getElementById('tab-story');
      const cg = document.getElementById('bundledStoryCg');
      tab.classList.add('has-bundled-cg');
      cg.hidden = false;
      cg.dataset.cg = 'magic-touch';
      cg.dataset.ratio = '16:9';
      cg.src = 'assets/g43-cg-magic-touch.jpg';
      await new Promise(r => setTimeout(r, 150));
      const r = cg.getBoundingClientRect();
      const st = getComputedStyle(cg);
      tab.classList.remove('has-bundled-cg');
      cg.hidden = true;
      return { top: +r.top.toFixed(1), height: +r.height.toFixed(1), vh: window.innerHeight, objPos: st.objectPosition, transform: st.transform };
    })()`);

    const failures = [];
    if (titleFaceCheck.paFaceVisibleInTitle) failures.push('開始畫面仍出現孤立 .pa-face');
    if (cgCheck.top < -0.5) failures.push(`bundledStoryCg 仍有頂端負位移 top=${cgCheck.top}`);
    for (const r of results) {
      if (!r.fullStage) failures.push(`${r.label}: .vn-stage 未滿版 (width=${r.stageWidth}, vp=${r.viewport})`);
      if (!r.imgVisible) failures.push(`${r.label}: #storyDefaultArt 不可見`);
      if (r.startCharacterVisible) failures.push(`${r.label}: #startCharacterArt 不該顯示`);
      if (!r.faceInsideScreen || !r.crownInsideScreen) failures.push(`${r.label}: 臉部或頭頂超出視窗`);
      if (r.paVsName > 0.5) failures.push(`${r.label}: .pa-face 與 #dialogueName 重疊`);
      if (r.collisions.length > 0) failures.push(`${r.label}: UI 遮擋臉部/頭頂 ${JSON.stringify(r.collisions)}`);
    }
    if (consoleErrors.length || pageErrors.length) failures.push(`Console/Page errors: ${consoleErrors.length}/${pageErrors.length}`);

    const summary = {
      testedAt: new Date().toISOString(),
      titleFaceCheck,
      cgCheck,
      totalCases: results.length,
      failuresCount: failures.length,
      failures,
      results
    };
    fs.writeFileSync(path.join(VERIFY_DIR, 'anticrop-report.json'), JSON.stringify(summary, null, 2), 'utf8');
    console.log(JSON.stringify({ titleFaceCheck, cgCheck, totalCases: results.length, failuresCount: failures.length, failures }, null, 2));
    if (failures.length > 0) process.exitCode = 1;
  } finally {
    cdp?.close();
    try { proc.kill('SIGKILL'); } catch {}
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => { console.error(err); process.exit(1); });
