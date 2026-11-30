import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createImmersionController } from '../../www/vn-immersion.js';
import { claudeBus } from '../../www/event-bus.js';

const source = readFileSync(new URL('../../www/vn-immersion.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../../www/art-plan.css', import.meta.url), 'utf8');

class ClassList {
  constructor() { this.s = new Set(); }
  add(c) { this.s.add(c); }
  remove(c) { this.s.delete(c); }
  contains(c) { return this.s.has(c); }
  toggle(c, on) { if (on === undefined) on = !this.s.has(c); on ? this.s.add(c) : this.s.delete(c); return on; }
}
class El {
  constructor(tag) { this.tag = tag; this.classList = new ClassList(); this.children = []; this.hidden = true; this.attrs = {}; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener() {}
  querySelector(sel) { const t = sel.replace(/^\./, ''); return this.children.find(c => c.classList.contains(t) || c.id === t) || null; }
}

function makeDoc() {
  const tab = new El('div'); tab.id = 'tab-story';
  const stage = new El('div'); stage.className = 'vn-stage';
  tab.appendChild(stage);
  const body = new El('body');
  const quickBar = new El('div'); quickBar.id = 'vnQuickBar';
  const hideBtn = new El('button'); hideBtn.id = 'vnQuickHideUi'; quickBar.appendChild(hideBtn);
  const cineBtn = new El('button'); cineBtn.id = 'vnQuickCinematic'; quickBar.appendChild(cineBtn);
  const ids = { 'tab-story': tab, vnQuickBar: quickBar, vnQuickHideUi: hideBtn, vnQuickCinematic: cineBtn };
  return {
    body,
    documentElement: new El('html'),
    getElementById: id => ids[id] || null,
    querySelector: sel => sel === '.vn-stage' ? stage : null,
    createElement: tag => new El(tag),
    addEventListener() {}
  };
}

test('全域沉浸模式：原始碼契約（開關、事件、持久化、快捷鍵、音景聯動）', () => {
  assert.ok(source.includes('CINEMATIC_STORAGE_KEY'), '應有持久化 key');
  assert.ok(source.includes("claudeBus.emit('immersion:changed'"), '應廣播 immersion:changed');
  assert.ok(source.includes('export function createImmersionController'), '控制器仍可獨立測試');
  assert.ok(source.includes('vnQuickCinematic'), '快速列應有沉浸鈕');
  assert.ok(source.includes("e.key === 'm' || e.key === 'M'"), '應有 M 快捷鍵');
  assert.ok(source.includes('setCinematicMode'), '應有對外 API');
  assert.ok(css.includes('body.cinematic-mode #sgPhonePanel'), '應補齊 body 層手機面板');
  assert.ok(css.includes('.vn-cinematic-pill'), '應有沉浸中標籤樣式');
});

test('全域沉浸模式：開關切換、事件 payload、V 鍵退出連動與持久化', () => {
  const doc = makeDoc();
  const tab = doc.getElementById('tab-story');
  const quickBtn = doc.getElementById('vnQuickCinematic');
  const events = [];
  const off = claudeBus.on('immersion:changed', p => events.push({ ...p }));
  const controller = createImmersionController({ doc, isStoryActive: () => true });

  try {
    assert.equal(controller.isCinematicMode(), false);
    controller.setCinematicMode(true, 'test');
    assert.equal(controller.isCinematicMode(), true);
    assert.equal(controller.isUiHidden(), true);
    assert.equal(tab.classList.contains('cinematic-mode'), true);
    assert.equal(doc.body.classList.contains('cinematic-mode'), true);
    assert.equal(quickBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(events.at(-1)?.enabled, true);
    assert.equal(events.at(-1)?.source, 'test');

    // V／還原介面應連帶退出沉浸並寫回偏好
    controller.setUiHidden(false, 'test-exit');
    assert.equal(controller.isCinematicMode(), false);
    assert.equal(tab.classList.contains('cinematic-mode'), false);
    assert.equal(events.at(-1)?.enabled, false);

    // 再開一次並用 toggle 關閉
    controller.toggleCinematicMode('test-toggle');
    assert.equal(controller.isCinematicMode(), true);
    controller.toggleCinematicMode('test-toggle');
    assert.equal(controller.isCinematicMode(), false);
    assert.ok(events.length >= 4);
  } finally {
    off();
  }
});
