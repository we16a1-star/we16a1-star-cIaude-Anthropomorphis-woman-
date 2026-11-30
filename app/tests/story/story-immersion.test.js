import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindStoryImmersion } from '../../www/story-immersion.js';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../../www/art-plan.css', import.meta.url), 'utf8');
const waitSource = readFileSync(new URL('../../www/wait-interlude.js', import.meta.url), 'utf8');

class ClassList {
  constructor() { this.s = new Set(); }
  add(c) { this.s.add(c); }
  remove(c) { this.s.delete(c); }
  contains(c) { return this.s.has(c); }
  toggle(c, on) { if (on === undefined) on = !this.s.has(c); on ? this.s.add(c) : this.s.delete(c); return on; }
}
class El {
  constructor(tag) { this.tag = tag; this.classList = new ClassList(); this.dataset = {}; this.attrs = {}; this.hidden = true; this.offsetWidth = 100; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
}

function makeDoc() {
  const tab = new El('div'); tab.id = 'tab-story';
  const dialogue = new El('div'); dialogue.id = 'dialogueText';
  const stage = new El('div'); stage.className = 'vn-stage';
  const sceneImg = new El('img'); sceneImg.id = 'sceneGeneratedImage';
  const ids = { 'tab-story': tab, dialogueText: dialogue, sceneGeneratedImage: sceneImg };
  return { getElementById: id => ids[id] || null, querySelector: sel => sel === '.vn-stage' ? stage : null };
}

test('故事中沉浸：原始碼契約（HUD 收起、逐句淡入、場景聯動、等待延續）', () => {
  assert.ok(appSource.includes("from './story-immersion.js'"), 'app.js 應接入故事沉浸模組');
  assert.ok(appSource.includes('bindStoryImmersion()).onLine(text)'), '逐句開始應觸發沉浸演出');
  assert.ok(appSource.includes('bindStoryImmersion()).onFinish()'), '句尾應還原 HUD');
  assert.ok(cssSource.includes('#tab-story.story-performing'), '應有演出時收 HUD 樣式');
  assert.ok(cssSource.includes('.vn-dialogue-text.is-line-in'), '應有逐句淡入樣式');
  assert.ok(cssSource.includes('prefers-reduced-motion'), '應尊重減少動態');
  assert.ok(waitSource.includes("sceneImg.getAttribute('src')"), '等待背景應沿用目前場景插圖');
  assert.ok(!waitSource.includes("tab.classList.contains('has-scene-image') ||"), '有場景插圖時不應跳過等待畫面');
});

test('故事中沉浸：逐句演出、關鍵詞聯動場景、句尾還原', () => {
  const doc = makeDoc();
  const calls = [];
  globalThis.window = { __storyArt: { applyScenePack: key => calls.push(key) } };
  const immersion = bindStoryImmersion({ doc });
  const tab = doc.getElementById('tab-story');
  const dialogue = doc.getElementById('dialogueText');

  try {
    immersion.onLine('窗外忽然下起細雨，她把書頁合上。');
    assert.equal(tab.classList.contains('story-performing'), true);
    assert.equal(dialogue.classList.contains('is-line-in'), true);
    assert.deepEqual(calls, ['rainy-night']);

    // 同一場景不重複觸發
    immersion.onLine('雨聲仍舊落在窗沿。');
    assert.equal(calls.length, 1);

    immersion.onLine('清晨的陽光灑進閱覽室。');
    assert.deepEqual(calls, ['rainy-night', 'soft-morning']);

    immersion.onFinish();
    assert.equal(tab.classList.contains('story-performing'), false);
    assert.equal(dialogue.classList.contains('is-line-in'), true, 'class 保留給 CSS 動畫，不影響下次重新觸發');
  } finally {
    immersion.dispose();
    delete globalThis.window;
  }
});
