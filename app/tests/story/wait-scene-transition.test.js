import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const waitSource = readFileSync(new URL('../../www/wait-interlude.js', import.meta.url), 'utf8');

test('等待中介與插圖換場協調：換場期間加鎖並讓等待圖立即讓位', () => {
  // app.js：換場開始就加鎖，unfade 或例外路徑都解鎖。
  assert.ok(appSource.includes('scene-image-swapping'), 'app.js 應設定換場鎖 class');
  assert.ok(appSource.includes('function setSceneSwapping(on)'), '應有統一的加鎖/解鎖函式');
  assert.ok(appSource.includes('setSceneSwapping(true)'), '換場開始應加鎖');
  assert.ok(appSource.includes('setSceneSwapping(false)'), '換場結束應解鎖');
  assert.ok(appSource.includes('if(!handedOff)setSceneSwapping(false)'), '讀取 Blob 失敗時也要解鎖，避免卡住');
  assert.ok(appSource.includes('setSceneSwapping(true); try{'), 'loadSceneImage 應從一開始就加鎖，涵蓋非同步讀取空檔');

  // wait-interlude.js：認鎖、不在空檔閃現、換場時跳過 minVisible 立即淡出。
  assert.ok(waitSource.includes("tab.classList.contains('scene-image-swapping')"), 'blocked() 應認換場鎖');
  assert.ok(waitSource.includes('const swapping = tab.classList.contains(\'scene-image-swapping\')'), '應判斷是否正在換場');
  assert.ok(waitSource.includes('const wait = swapping ? 0 :'), '換場時應立即讓位，不受 minVisible 節流');
});
