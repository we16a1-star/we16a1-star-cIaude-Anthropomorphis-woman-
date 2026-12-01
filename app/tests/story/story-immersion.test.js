import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindStoryImmersion, getHudAutoHide, setHudAutoHide, mountHudSetting } from '../../www/story-immersion.js';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../../www/art-plan.css', import.meta.url), 'utf8');
const waitSource = readFileSync(new URL('../../www/wait-interlude.js', import.meta.url), 'utf8');

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

class ClassList {
  constructor() { this.s = new Set(); }
  add(c) { this.s.add(c); }
  remove(c) { this.s.delete(c); }
  contains(c) { return this.s.has(c); }
  toggle(c, on) { if (on === undefined) on = !this.s.has(c); on ? this.s.add(c) : this.s.delete(c); return on; }
}
class El {
  constructor(tag) {
    this.tag = tag; this.classList = new ClassList(); this.dataset = {}; this.attrs = {};
    this.children = []; this.hidden = true; this.offsetWidth = 100; this._text = ''; this.checked = false;
  }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...cs) { for (const c of cs) this.children.push(c); }
  appendChild(c) { this.children.push(c); return c; }
  querySelector(sel) {
    if (sel.includes('data-section="visual"')) return this._visualBody || null;
    const t = sel.replace(/^\./, '');
    const walk = n => { for (const c of n.children || []) { if (c.classList.contains(t) || c.id === t) return c; const r = walk(c); if (r) return r; } return null; };
    return walk(this);
  }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text; }
}

function makeDoc() {
  const tab = new El('div'); tab.id = 'tab-story';
  const dialogue = new El('div'); dialogue.id = 'dialogueText';
  const stage = new El('div'); stage.className = 'vn-stage';
  const visualBody = new El('div'); visualBody.className = 'vn-settings-body';
  const doc = {
    documentElement: { lang: 'zh' },
    getElementById: id => ({ 'tab-story': tab, dialogueText: dialogue })[id] || doc._ids?.[id] || null,
    querySelector: sel => sel === '.vn-stage' ? stage : (sel.includes('data-section="visual"') ? visualBody : null),
    createElement: tag => new El(tag),
    createTextNode: text => ({ text: String(text) })
  };
  doc._ids = {};
  doc._visualBody = visualBody;
  doc.getById = id => doc._ids[id] || null;
  return doc;
}

test('故事中沉浸：原始碼契約（HUD 由設定控制、逐句淡入、場景聯動、等待延續）', () => {
  assert.ok(appSource.includes("from './story-immersion.js'"), 'app.js 應接入故事沉浸模組');
  assert.ok(appSource.includes('bindStoryImmersion().mountHudSetting()'), '設定頁應掛載 HUD 開關');
  assert.ok(cssSource.includes('#tab-story.story-performing'), '應有演出時收 HUD 樣式');
  assert.ok(cssSource.includes('.vn-dialogue-text.is-line-in'), '應有逐句淡入樣式');
  assert.ok(cssSource.includes('prefers-reduced-motion'), '應尊重減少動態');
  assert.ok(waitSource.includes("sceneImg.getAttribute('src')"), '等待背景應沿用目前場景插圖');
});

test('故事中沉浸：HUD 預設保留，僅在設定開啟後才於演出時收起', () => {
  const doc = makeDoc();
  const calls = [];
  globalThis.window = { __storyArt: { applyScenePack: key => calls.push(key) } };
  const immersion = bindStoryImmersion({ doc });
  const tab = doc.getElementById('tab-story');

  try {
    setHudAutoHide(false);
    immersion.onLine('窗外忽然下起細雨，她把書頁合上。');
    assert.equal(tab.classList.contains('story-performing'), false, '預設應保留 HUD');
    assert.deepEqual(calls, ['rainy-night'], '場景聯動不受 HUD 設定影響');

    setHudAutoHide(true);
    immersion.onLine('雨聲仍舊落在窗沿。');
    assert.equal(tab.classList.contains('story-performing'), true, '設定開啟後演出時才收 HUD');
    assert.equal(calls.length, 1, '同場景不重複切換');

    immersion.onFinish();
    assert.equal(tab.classList.contains('story-performing'), false);

    // 設定列可在「畫面與 CG」建立，且開關可取消收起
    const cb = mountHudSetting(doc);
    assert.ok(cb, '應建立 HUD 開關');
    assert.equal(cb.id, 'vnStoryHudAuto');
    setHudAutoHide(false);
    immersion.refreshHudSetting();
    assert.equal(tab.classList.contains('story-performing'), false);
  } finally {
    setHudAutoHide(false);
    immersion.dispose();
    delete globalThis.window;
  }
});
