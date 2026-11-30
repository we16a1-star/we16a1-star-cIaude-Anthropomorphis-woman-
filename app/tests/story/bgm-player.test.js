import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_BGM_PREF,
  STORAGE_KEY_BGM_PREF,
  BGM_CROSSFADE_SEC,
  BGM_SCENE_CROSSFADE_SEC,
  prefersReducedBgmMotion,
  BgmPlayer,
  loadBgmPreference,
  saveBgmPreference
} from '../../www/bgm-player.js';
import {
  resolveAmbienceKind,
  loadAmbiencePreference,
  saveAmbiencePreference
} from '../../www/ambience.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const wwwDir = join(__dirname, '../../www');

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function makeFakeAudioBus() {
  let startCount = 0;
  let stopCount = 0;
  let levels = {};
  const ctx = {
    state: 'running',
    currentTime: 0,
    decodeAudioData: async (ab) => ({ duration: 60, raw: ab }),
    createGain: () => ({
      gain: {
        value: 1,
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        cancelScheduledValues() {}
      },
      connect() {},
      disconnect() {}
    }),
    createBufferSource: () => ({
      buffer: null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      connect() {},
      disconnect() {},
      start() { startCount += 1; },
      stop() { stopCount += 1; }
    })
  };
  return {
    context: ctx,
    unlock() {},
    setActive() {},
    setLevel(ch, v) { levels[ch] = v; },
    input() { return {}; },
    stats: () => ({ startCount, stopCount, levels })
  };
}

test('BGM-2 / BGM-3: scenePacks.json 維持 bgmEnabled:false 且十五首 M4A 配樂全數就位', () => {
  const packs = JSON.parse(readFileSync(join(wwwDir, 'config/scenePacks.json'), 'utf8'));
  assert.equal(packs.version, 'v2.0-placeholder', '保留 version 相容 v5-art-step2.test.js');
  assert.equal(packs.bgmEnabled, false, '保留出廠 bgmEnabled:false 相容既有測試');

  const allTracks = [
    'bgm-title.m4a',
    'bgm-day-default.m4a',
    'bgm-morning-soft.m4a',
    'bgm-evening-reading.m4a',
    'bgm-night-magic.m4a',
    'bgm-rainy-night.m4a',
    'bgm-event-tender.m4a',
    'bgm-event-playful.m4a',
    'bgm-wait.m4a',
    'bgm-letter.m4a',
    'bgm-wonder.m4a',
    'bgm-ending.m4a',
    'bgm-tears.m4a',
    'bgm-oracle.m4a',
    'bgm-daily.m4a'
  ];
  for (const file of allTracks) {
    assert.ok(existsSync(join(wwwDir, 'assets/bgm', file)), `配樂檔存在：${file}`);
  }
});

test('BGM-C: 場景淡化 1.6s、事件維持 1.2s，減少動態時不做情緒自動切曲', () => {
  assert.equal(BGM_CROSSFADE_SEC, 1.2);
  assert.equal(BGM_SCENE_CROSSFADE_SEC, 1.6);

  const originalWindow = globalThis.window;
  try {
    globalThis.window = { matchMedia: () => ({ matches: true }) };
    assert.equal(prefersReducedBgmMotion(), true);
    const store = makeMemoryStorage();
    const player = new BgmPlayer({ storage: store, audioBus: makeFakeAudioBus(), crossfadeSec: 0.05 });
    player.currentSceneKey = 'default';
    player.applyStoryEmotion('tender');
    assert.equal(player.emotionTrackKey, '', '減少動態時不自動切曲');
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test('BGM-2: 偏好持久化、預設開啟帶入、情緒／等待切歌、手動鎖定與缺檔靜默降級', async () => {
  const store = makeMemoryStorage();
  assert.deepEqual(loadBgmPreference(store), DEFAULT_BGM_PREF);
  assert.equal(DEFAULT_BGM_PREF.enabled, true, 'BGM 預設開啟以讓玩家首次互動即自然帶入遊戲');
  assert.equal(DEFAULT_BGM_PREF.emotionReactive, true, '預設開啟隨劇情情緒微調配樂');
  assert.equal(BGM_CROSSFADE_SEC, 1.2, '預設 1.2 秒交叉淡入淡出');

  const saved = saveBgmPreference({ enabled: true, volume: 0.8 }, store);
  assert.equal(saved.enabled, true);
  assert.equal(saved.volume, 0.8);
  assert.ok(store.getItem(STORAGE_KEY_BGM_PREF));

  let fetchCalls = 0;
  const fakeBus = makeFakeAudioBus();
  const player = new BgmPlayer({
    storage: store,
    audioBus: fakeBus,
    crossfadeSec: 0.05,
    fetch: async (url) => {
      fetchCalls += 1;
      if (url.includes('missing')) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(128).buffer };
    }
  });

  // 驗證完整九首配樂清單
  assert.equal(player.listDistinctTracks().length, 15);

  // 第一次播放 day-default
  const ok1 = await player.syncPlayback();
  assert.equal(ok1, true);
  assert.equal(fakeBus.stats().startCount, 1);
  assert.equal(fetchCalls, 1);

  // 同曲不重播
  const ok2 = await player.syncPlayback();
  assert.equal(ok2, true);
  assert.equal(fakeBus.stats().startCount, 1, '同曲不重播');

  // 缺檔靜默降級且記憶失敗避免 404 洪水
  player.catalog['broken-scene'] = { id: 'broken', title: 'broken', file: 'assets/bgm/missing.m4a' };
  player.currentSceneKey = 'broken-scene';
  const okMiss1 = await player.syncPlayback();
  const okMiss2 = await player.syncPlayback();
  assert.equal(okMiss1, false);
  assert.equal(okMiss2, false);
  assert.equal(fetchCalls, 2, '缺檔只請求一次即快取失敗，不再重複 404');

  // 情緒轉 tender 自動對應《沒說出口的那一頁》
  player.currentSceneKey = 'default';
  player.applyStoryEmotion('tender');
  assert.equal(player.resolveTargetTrack().id, 'bgm-event-tender');

  // 等待模式自動對應《羽毛筆書寫中》，結束即回原曲
  player.setWaiting(true);
  assert.equal(player.resolveTargetTrack().id, 'bgm-wait');
  player.setWaiting(false);
  assert.equal(player.resolveTargetTrack().id, 'bgm-event-tender');

  // 手動鎖定曲目優先於情緒與場景，解除後恢復自動
  player.setManualTrack('rainy-night');
  assert.equal(player.resolveTargetTrack().id, 'bgm-rainy-night');
  player.clearManualTrack();
  player.applyStoryEmotion('neutral');
  assert.equal(player.resolveTargetTrack().id, 'bgm-day-default');

  // 事件旗標映射：letter→新曲《信封裡的索引》、moon_bird／magic_touch→新曲《月鳥降臨》
  player.setEvent('letter');
  assert.equal(player.resolveTargetTrack().id, 'bgm-letter');
  player.setEvent('moon_bird');
  assert.equal(player.resolveTargetTrack().id, 'bgm-wonder');
  player.setEvent('magic_touch');
  assert.equal(player.resolveTargetTrack().id, 'bgm-wonder');
  player.setEvent('ending');
  assert.equal(player.resolveTargetTrack().id, 'bgm-ending');
  player.setEvent('claude-mood-rain-tears');
  assert.equal(player.resolveTargetTrack().id, 'bgm-tears');
  player.setEvent('claude-mood-greek-oracle');
  assert.equal(player.resolveTargetTrack().id, 'bgm-oracle');
  player.setEvent('claude-mood-cafe-latte');
  assert.equal(player.resolveTargetTrack().id, 'bgm-daily');
  player.clearEvent();

  // 情緒聯動補足：focused／curious／worried 各有對應曲，neutral 回歸場景
  player.applyStoryEmotion('focused');
  assert.equal(player.resolveTargetTrack().id, 'bgm-evening-reading');
  player.applyStoryEmotion('curious');
  assert.equal(player.resolveTargetTrack().id, 'bgm-night-magic');
  player.applyStoryEmotion('worried');
  assert.equal(player.resolveTargetTrack().id, 'bgm-rainy-night');
  player.applyStoryEmotion('neutral');
  assert.equal(player.resolveTargetTrack().id, 'bgm-day-default');

  player.stop(0.02);
});

test('BGM-2 環境音: 自動跟隨場景映射與偏好存取', () => {
  assert.equal(resolveAmbienceKind('off', 'rainy-night'), 'off');
  assert.equal(resolveAmbienceKind('auto', 'rainy-night'), 'rain');
  assert.equal(resolveAmbienceKind('auto', 'night'), 'fireplace');
  assert.equal(resolveAmbienceKind('auto', 'default'), 'off');
  assert.equal(resolveAmbienceKind('rain', 'default'), 'rain');

  const store = makeMemoryStorage();
  const saved = saveAmbiencePreference({ mode: 'auto', volume: 0.6 }, store);
  assert.equal(saved.mode, 'auto');
  assert.equal(saved.volume, 0.6);
  assert.deepEqual(loadAmbiencePreference(store), { mode: 'auto', volume: 0.6 });
});
