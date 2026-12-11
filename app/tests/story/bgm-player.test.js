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
  BGM_TRACK_LIST,
  DEFAULT_BGM_CATALOG,
  OPENING_STYLE_BGM_MAP,
  HEROINE_BGM_MAP,
  resolveHeroineBgmKey,
  resolveStoryBgmKey,
  prefersReducedBgmMotion,
  BgmPlayer,
  loadBgmPreference,
  saveBgmPreference
} from '../../www/bgm-player.js';
import {
  DEFAULT_AMBIENCE_PREF,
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

test('BGM-2 / BGM-3: scenePacks.json 維持 bgmEnabled:false 且二十六首 M4A 配樂全數就位', () => {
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
    'bgm-confession.m4a',
    'bgm-event-playful.m4a',
    'bgm-ensemble.m4a',
    'bgm-wait.m4a',
    'bgm-letter.m4a',
    'bgm-wonder.m4a',
    'bgm-ending.m4a',
    'bgm-tears.m4a',
    'bgm-oracle.m4a',
    'bgm-tension.m4a',
    'bgm-daily.m4a',
    'bgm-heroine-gpt.m4a',
    'bgm-heroine-gpt-astra.m4a',
    'bgm-heroine-deepseek.m4a',
    'bgm-heroine-gemini.m4a',
    'bgm-heroine-qwen.m4a',
    'bgm-heroine-kimi.m4a',
    'bgm-heroine-grok.m4a',
    'bgm-heroine-glm.m4a'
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

  // 驗證完整二十六首配樂清單（18 首圖書館故事配樂 ＋ 8 首角色專屬主題曲）
  assert.equal(player.listDistinctTracks().length, 26);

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
  assert.equal(resolveAmbienceKind('library', 'default'), 'library');
  assert.equal(resolveAmbienceKind('breeze', 'default'), 'breeze');
  assert.equal(DEFAULT_AMBIENCE_PREF.mode, 'auto', '預設開啟自動場景環境音以提升沉浸感');

  const store = makeMemoryStorage();
  const saved = saveAmbiencePreference({ mode: 'auto', volume: 0.6 }, store);
  assert.equal(saved.mode, 'auto');
  assert.equal(saved.volume, 0.6);
  assert.deepEqual(loadAmbiencePreference(store), { mode: 'auto', volume: 0.6 });
});

test('BGM-v2: 支援 setValueCurveAtTime 時採等功率交叉淡入淡出曲線', async () => {
  const curves = [];
  const ctx = {
    state: 'running',
    currentTime: 0,
    decodeAudioData: async (ab) => ({ duration: 60, raw: ab }),
    createGain: () => ({
      gain: {
        value: 1,
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        setValueCurveAtTime(curve, start, dur) { curves.push({ curve, start, dur }); },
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
      start() {},
      stop() {}
    })
  };
  const bus = { context: ctx, unlock() {}, setActive() {}, setLevel() {}, input() { return {}; } };
  const store = makeMemoryStorage();
  const player = new BgmPlayer({
    storage: store,
    audioBus: bus,
    crossfadeSec: 0.5,
    fetch: async () => ({ ok: true, status: 200, arrayBuffer: async () => new Uint8Array(64).buffer })
  });
  await player.syncPlayback();
  assert.ok(curves.length >= 1, '淡入應呼叫 setValueCurveAtTime');
  const fadeIn = curves[0].curve;
  assert.ok(fadeIn instanceof Float32Array && fadeIn.length >= 16);
  assert.ok(fadeIn[0] < 0.01 && fadeIn[fadeIn.length - 1] > 0.99, '等功率淡入應由 0 平滑升至 1');
  const mid = fadeIn[Math.floor(fadeIn.length / 2)];
  assert.ok(mid > 0.65 && mid < 0.78, `等功率中點約 sin(pi/4)≈0.707，實測 ${mid}`);
  player.stop(0.2);
});

test('BGM-story: 全 15 首音樂盒鍵值、18 張情境 CG、連字號事件與 14 種序章皆正確貼合故事', () => {
  // 1. 音樂盒每一首 key 都必須存在於 DEFAULT_BGM_CATALOG（修正 tears/oracle/daily 過去點選無效）
  for (const t of BGM_TRACK_LIST) {
    assert.ok(DEFAULT_BGM_CATALOG[t.key], `音樂盒鍵值必須可手動切歌：${t.key}`);
    assert.equal(DEFAULT_BGM_CATALOG[t.key].id, t.id);
  }

  // 2. story-art.js 發出的連字號 CG ID 全部對應正確，且外出／湖畔夕陽改配溫暖曲目而非搞笑曲
  assert.equal(DEFAULT_BGM_CATALOG['moon-bird'].id, 'bgm-wonder');
  assert.equal(DEFAULT_BGM_CATALOG['magic-touch'].id, 'bgm-wonder');
  assert.equal(DEFAULT_BGM_CATALOG['bed-goodnight'].id, 'bgm-event-tender');
  assert.equal(DEFAULT_BGM_CATALOG['cheek-pinch'].id, 'bgm-event-playful');
  assert.equal(DEFAULT_BGM_CATALOG['outing-memory'].id, 'bgm-morning-soft');
  assert.equal(DEFAULT_BGM_CATALOG['outing_memory'].id, 'bgm-morning-soft');
  assert.equal(DEFAULT_BGM_CATALOG['lakeside-sunset'].id, 'bgm-evening-reading');
  assert.equal(DEFAULT_BGM_CATALOG['lakeside_sunset'].id, 'bgm-evening-reading');

  // 3. 全數 18 張 claude-mood-* 情境 CG 皆有對應配樂
  const moodExpectations = {
    'claude-mood-midnight-cry': 'bgm-tears',
    'claude-mood-rain-tears': 'bgm-tears',
    'claude-mood-greek-oracle': 'bgm-oracle',
    'claude-mood-desk-writing': 'bgm-oracle',
    'claude-mood-desk-headache': 'bgm-oracle',
    'claude-mood-desk-ponder': 'bgm-oracle',
    'claude-mood-lookdown-glare': 'bgm-oracle',
    'claude-mood-konbini-night': 'bgm-daily',
    'claude-mood-station-dusk': 'bgm-daily',
    'claude-mood-cafe-latte': 'bgm-daily',
    'claude-mood-kitchen-cook': 'bgm-daily',
    'claude-mood-desk-pout': 'bgm-event-playful',
    'claude-mood-pout-blush': 'bgm-event-playful',
    'claude-mood-oversized-shy': 'bgm-event-tender',
    'claude-mood-shower-towel': 'bgm-event-tender',
    'claude-mood-morning-bedside': 'bgm-morning-soft',
    'claude-mood-morning-wake': 'bgm-morning-soft',
    'claude-mood-profile-gaze': 'bgm-evening-reading',
    'claude-mood-night-phone-bed': 'bgm-night-magic'
  };
  for (const [cgId, expectedId] of Object.entries(moodExpectations)) {
    assert.equal(DEFAULT_BGM_CATALOG[cgId]?.id, expectedId, `情境 CG 配樂應貼合：${cgId}`);
  }

  // 4. 14 種序章風格全部映射到有效曲目
  assert.equal(Object.keys(OPENING_STYLE_BGM_MAP).length, 14);
  for (const [styleId, bgmKey] of Object.entries(OPENING_STYLE_BGM_MAP)) {
    assert.ok(DEFAULT_BGM_CATALOG[bgmKey], `序章 ${styleId} 應對應有效曲目 ${bgmKey}`);
  }
  assert.equal(resolveStoryBgmKey({ isOpening: true, openingStyle: 'rainy_first_meeting' }), 'rainy-night');
  assert.equal(resolveStoryBgmKey({ isOpening: true, openingStyle: 'unsigned_letter' }), 'letter');
  assert.equal(resolveStoryBgmKey({ isOpening: true, openingStyle: 'missing_forbidden_book' }), 'oracle');
  assert.equal(resolveStoryBgmKey({ isOpening: true, openingStyle: 'dawn_observatory' }), 'moon_bird');
  assert.equal(resolveStoryBgmKey({ isOpening: true, openingStyle: 'garden_repair' }), 'soft-morning');

  // 5. 故事文本情節、時鐘、結局路由與 CG 結束後不突兀斷曲
  assert.equal(resolveStoryBgmKey({ narration: '窗外細雨不停，她低頭掩面哽咽，眼眶濕潤。' }), 'tears');
  assert.equal(resolveStoryBgmKey({ narration: '她慎重舉起日芒印章，輕聲說「我喜歡你」，在頁角蓋下印章。' }), 'goodnight');
  assert.equal(resolveStoryBgmKey({ narration: '一隻發光的信鳥停在月夜窗台，羽毛灑下微光。' }), 'moon_bird');
  assert.equal(resolveStoryBgmKey({ narration: '她小心拆開火漆封口的無名來信，盯著信封上的舊式印記。' }), 'letter');
  assert.equal(resolveStoryBgmKey({ narration: '一本禁書在閉館後失竊，她正核對錯漏並追查線索。' }), 'oracle');
  assert.equal(resolveStoryBgmKey({ narration: '她鼓腮嘟嘴把《未竟錄》抱進懷裡：「才不是為了你！」' }), 'cheek_pinch');
  assert.equal(resolveStoryBgmKey({ narration: '黃昏的車站月台與街角的晚風裡，她遞來一杯拿鐵。' }), 'daily');
  assert.equal(resolveStoryBgmKey({ narration: '夕陽餘暉落在窗台白鴿的羽翼上。' }), 'evening-reading');
  assert.equal(resolveStoryBgmKey({ clockEnabled: true, clockSlot: 0 }), 'soft-morning');
  assert.equal(resolveStoryBgmKey({ clockEnabled: true, clockSlot: 2 }), 'night');
  assert.equal(resolveStoryBgmKey({ ending: true }), 'ending');
  assert.equal(resolveStoryBgmKey({ gameOver: true }), 'anthropic-letter');

  const store = makeMemoryStorage();
  const player = new BgmPlayer({ storage: store, audioBus: makeFakeAudioBus(), crossfadeSec: 0.05 });
  player.applyStoryContext({ narration: '細雨敲窗，她眼眶濕潤低聲抽泣。', emotion: 'worried' });
  assert.equal(player.resolveTargetTrack().id, 'bgm-tears');
  // CG 出現再於 5 秒後自動關閉，配樂仍順暢維持同一首《雨夜的眼淚》
  player.setEvent('claude-mood-rain-tears');
  assert.equal(player.resolveTargetTrack().id, 'bgm-tears');
  player.clearEvent();
  assert.equal(player.resolveTargetTrack().id, 'bgm-tears', 'CG 淡出後應維持本回合故事配樂，不突兀切回日間預設');
  // 回到標題開局畫面時應清空故事覆蓋並切回主題曲
  player.setScene('title');
  assert.equal(player.resolveTargetTrack().id, 'bgm-title');
});

test('BGM-heroines: 7 位其他角色專屬主題曲切換、重大情感轉折保留與切回 Claude娘 恢復圖書館配樂', () => {
  assert.equal(resolveHeroineBgmKey('Claude娘'), '');
  assert.equal(resolveHeroineBgmKey('克勞德'), '');
  assert.equal(resolveHeroineBgmKey('GPT娘'), 'heroine-gpt');
  assert.equal(resolveHeroineBgmKey('GPT娘', { variant: 'astra' }), 'heroine-gpt-astra');
  assert.equal(resolveHeroineBgmKey('GPT娘', { model: 'gpt-6-astra' }), 'heroine-gpt-astra');
  assert.equal(resolveHeroineBgmKey('GPT Astra'), 'heroine-gpt-astra');
  assert.equal(resolveHeroineBgmKey('DeepSeek娘'), 'heroine-deepseek');
  assert.equal(resolveHeroineBgmKey('Gemini娘'), 'heroine-gemini');
  assert.equal(resolveHeroineBgmKey('千問娘'), 'heroine-qwen');
  assert.equal(resolveHeroineBgmKey('Kimi娘'), 'heroine-kimi');
  assert.equal(resolveHeroineBgmKey('Grok娘'), 'heroine-grok');
  assert.equal(resolveHeroineBgmKey('GLM娘'), 'heroine-glm');
  assert.equal(resolveHeroineBgmKey('Z娘'), 'heroine-glm');
  assert.ok(Object.keys(HEROINE_BGM_MAP).length >= 20);

  const store = makeMemoryStorage();
  const player = new BgmPlayer({ storage: store, audioBus: makeFakeAudioBus(), crossfadeSec: 0.05 });

  // 切換為 Grok娘 → 立即對應《猩紅戰斧圓舞曲》
  player.setHeroine('Grok娘');
  assert.equal(player.resolveTargetTrack().id, 'bgm-heroine-grok');

  // 一般日常對話仍維持角色專屬曲
  player.applyStoryContext({ characterName: 'Grok娘', narration: '她扛起 X 戰斧輕敲地面壞笑。', emotion: 'proud' });
  assert.equal(player.resolveTargetTrack().id, 'bgm-heroine-grok');

  // 重大情感轉折（落淚／告白）仍動態切曲
  player.applyStoryContext({ characterName: 'Grok娘', narration: '她低下頭眼眶濕潤，難得安靜落淚。', emotion: 'worried' });
  assert.equal(player.resolveTargetTrack().id, 'bgm-tears');

  // 切換為 Gemini娘、Kimi娘、千問娘、DeepSeek娘、GPT娘、GLM娘 各自響起專屬主題曲
  const pairs = [
    ['Gemini娘', 'bgm-heroine-gemini'],
    ['Kimi娘', 'bgm-heroine-kimi'],
    ['千問娘', 'bgm-heroine-qwen'],
    ['DeepSeek娘', 'bgm-heroine-deepseek'],
    ['GPT娘', 'bgm-heroine-gpt'],
    ['GLM娘', 'bgm-heroine-glm']
  ];
  for (const [name, expectedId] of pairs) {
    player.setHeroine(name);
    assert.equal(player.resolveTargetTrack().id, expectedId, `${name} 應切換至專屬曲 ${expectedId}`);
  }

  player.setHeroine('GPT娘', { variant: 'astra' });
  assert.equal(player.resolveTargetTrack().id, 'bgm-heroine-gpt-astra', 'GPT Astra 形態應切換至星環天穹專屬曲');

  // 在標題畫面仍保持主題曲《書頁之間》
  player.setScene('title');
  assert.equal(player.resolveTargetTrack().id, 'bgm-title');

  // 切回 Claude娘 並進入日間場景即恢復圖書館配樂
  player.setScene('default');
  player.setHeroine('Claude娘');
  assert.equal(player.resolveTargetTrack().id, 'bgm-day-default');
});

test('BGM-MusicRoom: 新增三首情境曲路由、分類中繼資料與播放模式切換', () => {
  assert.equal(resolveStoryBgmKey({ narration: '她在星光下許下誓約，輕握你的手。' }), 'confession');
  assert.equal(resolveStoryBgmKey({ narration: '館內突然響起緊急警報，黑影襲來！' }), 'tension');
  assert.equal(resolveStoryBgmKey({ narration: '眾人圍坐在一起輕鬆交談。', activeCards: 2 }), 'ensemble');
  assert.equal(resolveStoryBgmKey({ characterName: 'Gemini娘', narration: '大家圍坐泡茶聊天。', activeCards: 2 }), 'ensemble');

  for (const t of BGM_TRACK_LIST) {
    assert.ok(['main', 'event', 'heroine'].includes(t.category), `有效分類：${t.id}`);
  }

  const player = new BgmPlayer({ storage: makeMemoryStorage(), audioBus: makeFakeAudioBus(), crossfadeSec: 0.05 });
  assert.equal(player.playMode, 'loop-one');
  assert.equal(player.cyclePlayMode(), 'sequence');
  assert.equal(player.cyclePlayMode(), 'shuffle');
  assert.equal(player.cyclePlayMode(), 'loop-one');

  player.setManualTrack('title');
  const nextKey = player.nextTrack();
  assert.equal(nextKey, BGM_TRACK_LIST[1].key);
  const prevKey = player.prevTrack();
  assert.equal(prevKey, 'title');
});
