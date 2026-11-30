import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const moduleSource = readFileSync(new URL('../../www/vn-quick-volume.js', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../../www/art-plan.css', import.meta.url), 'utf8');

test('音量調節：故事中聲音快顯選單提供主音量與音樂音量滑桿', () => {
  assert.ok(appSource.includes('vnPopMasterVol'), '應有主音量滑桿 ID');
  assert.ok(appSource.includes('vnPopBgmVol'), '應有音樂音量滑桿 ID');
  assert.ok(appSource.includes("from './vn-quick-volume.js'"), 'app.js 應接入音量模組');
  assert.ok(moduleSource.includes('export function bindQuickVolume'), '音量模組應提供綁定函式');
  assert.ok(moduleSource.includes('export function syncQuickVolume'), '音量模組應提供同步函式');
  assert.ok(cssSource.includes('.vn-audio-pop-vol'), '應有滑桿版面樣式');
});
