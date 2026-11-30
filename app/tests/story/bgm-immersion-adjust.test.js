import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AudioBus, LEVEL_SMOOTH, FOCUS_DUCK_LEVEL } from '../../www/audio-bus.js';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const moduleSource = readFileSync(new URL('../../www/bgm-immersion-adjust.js', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../../www/art-plan.css', import.meta.url), 'utf8');

test('沉浸式 BGM 調整：AudioBus 支援自訂平滑與聚焦 duck', () => {
  assert.equal(LEVEL_SMOOTH, 0.05);
  assert.equal(FOCUS_DUCK_LEVEL, 0.55);
  assert.equal(typeof AudioBus.prototype.setFocus, 'function', '應提供 setFocus');
  assert.ok(/setLevel\(channel, level, smoothSec\)/.test(AudioBus.prototype.setLevel.toString()), 'setLevel 應接受平滑參數');
});

test('沉浸式 BGM 調整：三處滑桿共用聚焦回饋與曲目標籤', () => {
  assert.ok(moduleSource.includes("'vnBgmVolume'"), '應涵蓋設定頁滑桿');
  assert.ok(moduleSource.includes("'vnPopBgmVol'"), '應涵蓋快顯滑桿');
  assert.ok(moduleSource.includes("'vnBgmBoxVol'"), '應涵蓋音樂盒滑桿');
  assert.ok(moduleSource.includes('audioBus.setFocus(active || cinematicFocus)'), '調整或沉浸模式時應聚焦 BGM');
  assert.ok(moduleSource.includes("claudeBus.on('immersion:changed'"), '應監聽全域沉浸模式事件');
  assert.ok(moduleSource.includes('vnPopBgmVolTrack'), '快顯滑桿應顯示目前曲目');
  assert.ok(appSource.includes("from './bgm-immersion-adjust.js'"), 'app.js 應接入模組');
  assert.ok(appSource.includes('bindImmersiveBgmVolume({ audioBus, bgmPlayer })'), 'app.js 應綁定沉浸式調整');
  assert.ok(cssSource.includes('.vn-bgm-now-pill.is-tuning'), '應有曲目膠囊回饋樣式');
  assert.ok(cssSource.includes('.vn-bgm-vol-track'), '應有曲目標籤樣式');
  assert.ok(cssSource.includes('prefers-reduced-motion'), '應尊重減少動態偏好');
});
