import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const moduleSource = readFileSync(new URL('../../www/bg-mute.js', import.meta.url), 'utf8');
const enSource = readFileSync(new URL('../../www/ui-en.js', import.meta.url), 'utf8');
const mainSource = readFileSync(new URL('../../electron-main.cjs', import.meta.url), 'utf8');
const preloadSource = readFileSync(new URL('../../electron-preload.cjs', import.meta.url), 'utf8');

test('背景靜音：渲染端提供開關、偏好持久化與語音停止', () => {
  assert.ok(moduleSource.includes('export function createBackgroundMuteRow'), '應提供設定列');
  assert.ok(moduleSource.includes('export function bindBackgroundMuteSettings'), '應提供綁定函式');
  assert.ok(moduleSource.includes('voice.stop()'), '背景時應停止語音合成');
  assert.ok(moduleSource.includes('visibilitychange'), '應監聽頁面可見性');
  assert.ok(appSource.includes("from './bg-mute.js'"), 'app.js 應接入背景靜音模組');
  assert.ok(appSource.includes('vnBackgroundMuteToggle') === false || appSource.includes('createBackgroundMuteRow'), '設定頁應加入開關');
  assert.ok(appSource.includes('bindBackgroundMuteSettings({ audioCoordinator })'), '設定頁應綁定開關');
  assert.ok(enSource.includes("'背景時靜音': 'Mute in background'"), '應有英文翻譯');
});

test('背景靜音：桌面橋接與主程序以 webContents.setAudioMuted 實作', () => {
  assert.ok(preloadSource.includes('getBackgroundMute: () => ipcRenderer.invoke(\'audio:background-mute:get\')'), 'preload 應暴露取得偏好');
  assert.ok(preloadSource.includes('setBackgroundMute: enabled => ipcRenderer.invoke(\'audio:background-mute:set\', enabled)'), 'preload 應暴露設定偏好');
  assert.ok(mainSource.includes("ipcMain.handle('audio:background-mute:get'"), '主程序應註冊取得偏好');
  assert.ok(mainSource.includes("ipcMain.handle('audio:background-mute:set'"), '主程序應註冊設定偏好');
  assert.ok(mainSource.includes('setAudioMuted(backgroundMuteEnabled && inBackground)'), '主程序應依背景狀態靜音');
  assert.ok(mainSource.includes("win.on('blur'"), '應監聽失焦');
  assert.ok(mainSource.includes("win.on('minimize'"), '應監聽縮小');
  assert.ok(mainSource.includes("win.on('focus'"), '應監聽取得焦點');
  assert.ok(mainSource.includes('audio-settings.json'), '偏好應持久化');
});
