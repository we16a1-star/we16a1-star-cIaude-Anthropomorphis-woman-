/**
 * bgm-player.js — BGM-2 背景音樂播放引擎（對接 audio-bus.js bgm 聲道）
 *
 * 設計重點：
 *   1. `config/scenePacks.json` 之 `bgmEnabled: false` 保留為出廠預設語意（由 v5-art-step2.test.js 斷言），
 *      實際開關與音量由本機偏好 `claude_novel_bgm_v1` 控制，絕不改動 config 固定欄位。
 *   2. 換場 1.2 秒交叉淡入淡出；同曲不重播；支援 loopStart / loopEnd 精準循環。
 *   3. 音檔缺失或解碼失敗時靜默降級並記憶失敗清單，絕不拋錯、絕不造成重複 404 洪水。
 *   4. 全程經由 `audioBus.input('bgm')` 出聲，與 D20 語音自動壓低（35%）及切背景掛起無縫整合。
 */

import { audioBus } from './audio-bus.js';
import { getGptVariantPref, resolveGptDragonVariant } from './heroine-art.js';

export const STORAGE_KEY_BGM_PREF = 'claude_novel_bgm_v1';
// 以「讓用戶帶入遊戲」為優先：預設開啟柔和配樂，並在首次點擊／按鍵互動時自動解鎖淡入（不違反瀏覽器自動播放政策）
export const DEFAULT_BGM_PREF = Object.freeze({ enabled: true, volume: 0.62, emotionReactive: true });
export const BGM_CROSSFADE_SEC = 1.2;
/** 場景切換用較長淡化；事件／情緒／等待維持 1.2 秒，避免打斷關鍵時刻 */
export const BGM_SCENE_CROSSFADE_SEC = 1.6;

/** 減少動態偏好開啟時，不做情緒自動切曲（仍保留手動選曲與事件覆蓋） */
export function prefersReducedBgmMotion() {
  try {
    return typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (_) {
    return false;
  }
}

/** 二十六首完整原創配樂清單（18 首圖書館故事配樂 ＋ 8 首角色專屬主題曲） */
export const BGM_TRACK_LIST = Object.freeze([
  { key: 'title',            id: 'bgm-title',            category: 'main',    title: '書頁之間（主題曲）',       mood: '開局與門廊',     file: 'assets/bgm/bgm-title.m4a' },
  { key: 'soft-morning',     id: 'bgm-morning-soft',     category: 'main',    title: '晨光與紅茶',               mood: '清晨日常',       file: 'assets/bgm/bgm-morning-soft.m4a' },
  { key: 'default',          id: 'bgm-day-default',      category: 'main',    title: '午後的閱覽室',             mood: '日間書庫',       file: 'assets/bgm/bgm-day-default.m4a' },
  { key: 'evening-reading',  id: 'bgm-evening-reading',  category: 'main',    title: '暮色與白鴿',               mood: '傍晚餘暉',       file: 'assets/bgm/bgm-evening-reading.m4a' },
  { key: 'night',            id: 'bgm-night-magic',      category: 'main',    title: '掌心的微光',               mood: '深夜獨處',       file: 'assets/bgm/bgm-night-magic.m4a' },
  { key: 'rainy-night',      id: 'bgm-rainy-night',      category: 'main',    title: '雨聲裡的燭火',             mood: '雨夜書桌',       file: 'assets/bgm/bgm-rainy-night.m4a' },
  { key: 'daily',            id: 'bgm-daily',            category: 'main',    title: '街角的晚風',               mood: '日常陪伴',       file: 'assets/bgm/bgm-daily.m4a' },
  { key: 'goodnight',        id: 'bgm-event-tender',     category: 'event',   title: '沒說出口的那一頁',         mood: '溫柔深情',       file: 'assets/bgm/bgm-event-tender.m4a' },
  { key: 'confession',       id: 'bgm-confession',       category: 'event',   title: '星光下的誓約',             mood: '告白與誓言高潮', file: 'assets/bgm/bgm-confession.m4a' },
  { key: 'cheek_pinch',      id: 'bgm-event-playful',    category: 'event',   title: '才不是故意的',             mood: '俏皮傲嬌',       file: 'assets/bgm/bgm-event-playful.m4a' },
  { key: 'ensemble',         id: 'bgm-ensemble',         category: 'event',   title: '群星茶會',                 mood: '多角色同框茶會', file: 'assets/bgm/bgm-ensemble.m4a' },
  { key: 'wait',             id: 'bgm-wait',             category: 'event',   title: '羽毛筆書寫中',             mood: '等待思索',       file: 'assets/bgm/bgm-wait.m4a' },
  { key: 'letter',           id: 'bgm-letter',           category: 'event',   title: '信封裡的索引',             mood: '神秘信件',       file: 'assets/bgm/bgm-letter.m4a' },
  { key: 'moon_bird',        id: 'bgm-wonder',           category: 'event',   title: '月鳥降臨',                 mood: '月夜奇跡',       file: 'assets/bgm/bgm-wonder.m4a' },
  { key: 'oracle',           id: 'bgm-oracle',           category: 'event',   title: '神諭的索引',               mood: '解謎好奇',       file: 'assets/bgm/bgm-oracle.m4a' },
  { key: 'tension',          id: 'bgm-tension',          category: 'event',   title: '禁書區的警鐘',             mood: '懸疑危機對峙',   file: 'assets/bgm/bgm-tension.m4a' },
  { key: 'tears',            id: 'bgm-tears',            category: 'event',   title: '雨夜的眼淚',               mood: '脆弱淚光',       file: 'assets/bgm/bgm-tears.m4a' },
  { key: 'ending',           id: 'bgm-ending',           category: 'event',   title: '未竟錄的最後一頁',         mood: '故事結局',       file: 'assets/bgm/bgm-ending.m4a' },
  { key: 'heroine-gpt',      id: 'bgm-heroine-gpt',      category: 'heroine', title: '白龍與雲紋（GPT娘）',      mood: 'GPT娘專屬',      file: 'assets/bgm/bgm-heroine-gpt.m4a' },
  { key: 'heroine-gpt-astra', id: 'bgm-heroine-gpt-astra', category: 'heroine', title: '星環天穹（GPT Astra）', mood: 'GPT Astra 專屬', file: 'assets/bgm/bgm-heroine-gpt-astra.m4a' },
  { key: 'heroine-deepseek', id: 'bgm-heroine-deepseek', category: 'heroine', title: '深海思緒鏈（DeepSeek娘）', mood: 'DeepSeek娘專屬', file: 'assets/bgm/bgm-heroine-deepseek.m4a' },
  { key: 'heroine-gemini',   id: 'bgm-heroine-gemini',   category: 'heroine', title: '星芒哈基米（Gemini娘）',   mood: 'Gemini娘專屬',   file: 'assets/bgm/bgm-heroine-gemini.m4a' },
  { key: 'heroine-qwen',     id: 'bgm-heroine-qwen',     category: 'heroine', title: '青花執扇吟（千問娘）',     mood: '千問娘專屬',     file: 'assets/bgm/bgm-heroine-qwen.m4a' },
  { key: 'heroine-kimi',     id: 'bgm-heroine-kimi',     category: 'heroine', title: '月之暗面三稜鏡（Kimi娘）', mood: 'Kimi娘專屬',     file: 'assets/bgm/bgm-heroine-kimi.m4a' },
  { key: 'heroine-grok',     id: 'bgm-heroine-grok',     category: 'heroine', title: '猩紅戰斧圓舞曲（Grok娘）', mood: 'Grok娘專屬',     file: 'assets/bgm/bgm-heroine-grok.m4a' },
  { key: 'heroine-glm',      id: 'bgm-heroine-glm',      category: 'heroine', title: '星紋黑狐典籍（GLM娘）',    mood: 'GLM娘專屬',      file: 'assets/bgm/bgm-heroine-glm.m4a' }
]);

/** 各角色名稱／ID 對應之專屬主題曲鍵（Claude娘回傳空字串，沿用完整 15 首圖書館時段配樂） */
export const HEROINE_BGM_MAP = Object.freeze({
  'gpt_dragon': 'heroine-gpt',
  'gpt_dragon_astra': 'heroine-gpt-astra',
  'gpt astra': 'heroine-gpt-astra',
  'gpt娘': 'heroine-gpt',
  'chatgpt娘': 'heroine-gpt',
  'gpt': 'heroine-gpt',
  'deepseek_whale': 'heroine-deepseek',
  'deepseek娘': 'heroine-deepseek',
  'deepseek': 'heroine-deepseek',
  'gemini_starcat': 'heroine-gemini',
  'gemini娘': 'heroine-gemini',
  'gemini': 'heroine-gemini',
  'qwen_fan': 'heroine-qwen',
  '千問娘': 'heroine-qwen',
  '通義千問娘': 'heroine-qwen',
  'qwen娘': 'heroine-qwen',
  'qwen': 'heroine-qwen',
  'kimi_prism': 'heroine-kimi',
  'kimi娘': 'heroine-kimi',
  'kimi': 'heroine-kimi',
  'grok_vampaxe': 'heroine-grok',
  'grok娘': 'heroine-grok',
  'grok': 'heroine-grok',
  'glm_z': 'heroine-glm',
  'glm娘': 'heroine-glm',
  'glm娘（z娘）': 'heroine-glm',
  'z娘': 'heroine-glm',
  '智譜娘': 'heroine-glm',
  'glm': 'heroine-glm',
  'z.ai': 'heroine-glm'
});

export function resolveHeroineBgmKey(nameOrId = '', options = {}) {
  const clean = String(nameOrId || '').trim().toLowerCase();
  if (!clean) return '';
  if (clean === 'default_claude' || clean === 'claude娘' || clean === '克勞德' || clean === 'claude' || clean === 'claude-chan') {
    return '';
  }
  const baseKey = HEROINE_BGM_MAP[clean] || '';
  if (baseKey === 'heroine-gpt' && (options?.variant !== undefined || options?.model !== undefined)) {
    const resolved = resolveGptDragonVariant({
      model: options?.model || '',
      preference: options?.variant !== undefined ? options.variant : 'auto',
    });
    if (resolved === 'astra') return 'heroine-gpt-astra';
  }
  return baseKey;
}

/** 十四種序章風格對應之開場配樂（讓不同故事序章一開場就進入正確氛圍） */
export const OPENING_STYLE_BGM_MAP = Object.freeze({
  'rainy_first_meeting':    'rainy-night',   // 雨夜初遇 · 經典書庫 → 雨聲裡的燭火
  'storm_blackout':         'rainy-night',   // 暴雨停電 · 意外合作 → 雨聲裡的燭火
  'unsigned_letter':        'letter',        // 無名來信 · 命運伏筆 → 信封裡的索引
  'returning_book':         'letter',        // 遲來的還書 · 微妙日常 → 信封裡的索引
  'tomorrows_catalogue':    'letter',        // 明日的目錄 · 命運懸念 → 信封裡的索引
  'after_hours_visitor':    'oracle',        // 閉館後訪客 · 懸疑 → 神諭的索引
  'missing_forbidden_book': 'oracle',        // 禁書失竊 · 緊張追查 → 神諭的索引
  'hidden_staircase':       'oracle',        // 藏書後的階梯 · 探索 → 神諭的索引
  'living_footnotes':       'oracle',        // 會移動的註記 · 奇幻謎團 → 神諭的索引
  'dawn_observatory':       'moon_bird',     // 黎明觀星室 · 靜謐奇幻 → 月鳥降臨
  'garden_repair':          'soft-morning',  // 溫室修書 · 溫柔日常 → 晨光與紅茶
  'lantern_book_fair':      'daily',         // 燈火書市 · 熱鬧相遇 → 街角的晚風
  'tea_room_mixup':         'daily',         // 茶室送錯的書 · 輕鬆誤會 → 街角的晚風
  'wind_court_reading':     'default'        // 風庭朗讀會 · 共同創作 → 午後的閱覽室
});

/** 場景鍵、事件旗標、情緒 CG 與點歌機鍵對應之預設曲目註冊表（可由 scenePacks.json 覆寫） */
export const DEFAULT_BGM_CATALOG = Object.freeze({
  'title':              { id: 'bgm-title',           title: '書頁之間（主題曲）',   file: 'assets/bgm/bgm-title.m4a' },
  'default':            { id: 'bgm-day-default',     title: '午後的閱覽室',         file: 'assets/bgm/bgm-day-default.m4a' },
  'day-default':        { id: 'bgm-day-default',     title: '午後的閱覽室',         file: 'assets/bgm/bgm-day-default.m4a' },
  'soft-morning':       { id: 'bgm-morning-soft',    title: '晨光與紅茶',           file: 'assets/bgm/bgm-morning-soft.m4a' },
  'morning-soft':       { id: 'bgm-morning-soft',    title: '晨光與紅茶',           file: 'assets/bgm/bgm-morning-soft.m4a' },
  'tea_time':           { id: 'bgm-morning-soft',    title: '晨光與紅茶',           file: 'assets/bgm/bgm-morning-soft.m4a' },
  'outing_memory':      { id: 'bgm-morning-soft',    title: '晨光與紅茶',           file: 'assets/bgm/bgm-morning-soft.m4a' },
  'outing-memory':      { id: 'bgm-morning-soft',    title: '晨光與紅茶',           file: 'assets/bgm/bgm-morning-soft.m4a' },
  'evening-reading':    { id: 'bgm-evening-reading', title: '暮色與白鴿',           file: 'assets/bgm/bgm-evening-reading.m4a' },
  'lakeside_sunset':    { id: 'bgm-evening-reading', title: '暮色與白鴿',           file: 'assets/bgm/bgm-evening-reading.m4a' },
  'lakeside-sunset':    { id: 'bgm-evening-reading', title: '暮色與白鴿',           file: 'assets/bgm/bgm-evening-reading.m4a' },
  'night':              { id: 'bgm-night-magic',     title: '掌心的微光',           file: 'assets/bgm/bgm-night-magic.m4a' },
  'night-magic':        { id: 'bgm-night-magic',     title: '掌心的微光',           file: 'assets/bgm/bgm-night-magic.m4a' },
  'notes_organizing':   { id: 'bgm-night-magic',     title: '掌心的微光',           file: 'assets/bgm/bgm-night-magic.m4a' },
  'night_whisper':      { id: 'bgm-night-magic',     title: '掌心的微光',           file: 'assets/bgm/bgm-night-magic.m4a' },
  'rainy-night':        { id: 'bgm-rainy-night',     title: '雨聲裡的燭火',         file: 'assets/bgm/bgm-rainy-night.m4a' },
  'rainy_night':        { id: 'bgm-rainy-night',     title: '雨聲裡的燭火',         file: 'assets/bgm/bgm-rainy-night.m4a' },
  'goodnight':          { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'bed-goodnight':      { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'goodnight_moment':   { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'rare-goodnight':     { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'goodnight-reading':  { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'nightgown':          { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'vow':                { id: 'bgm-confession',       title: '星光下的誓約',         file: 'assets/bgm/bgm-confession.m4a' },
  'vow_completed':      { id: 'bgm-confession',       title: '星光下的誓約',         file: 'assets/bgm/bgm-confession.m4a' },
  'confession':         { id: 'bgm-confession',       title: '星光下的誓約',         file: 'assets/bgm/bgm-confession.m4a' },
  'tension':            { id: 'bgm-tension',          title: '禁書區的警鐘',         file: 'assets/bgm/bgm-tension.m4a' },
  'crisis':             { id: 'bgm-tension',          title: '禁書區的警鐘',         file: 'assets/bgm/bgm-tension.m4a' },
  'ensemble':           { id: 'bgm-ensemble',         title: '群星茶會',             file: 'assets/bgm/bgm-ensemble.m4a' },
  'tea-party':          { id: 'bgm-ensemble',         title: '群星茶會',             file: 'assets/bgm/bgm-ensemble.m4a' },
  'tea_party':          { id: 'bgm-ensemble',         title: '群星茶會',             file: 'assets/bgm/bgm-ensemble.m4a' },
  'heartbeat_1':        { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'heartbeat_2':        { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'heartbeat_3':        { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'night_chat_reading': { id: 'bgm-event-tender',    title: '沒說出口的那一頁',     file: 'assets/bgm/bgm-event-tender.m4a' },
  'letter':             { id: 'bgm-letter',          title: '信封裡的索引',         file: 'assets/bgm/bgm-letter.m4a' },
  'daily_letter':       { id: 'bgm-letter',          title: '信封裡的索引',         file: 'assets/bgm/bgm-letter.m4a' },
  'anthropic-letter':   { id: 'bgm-letter',          title: '信封裡的索引',         file: 'assets/bgm/bgm-letter.m4a' },
  'moon_bird':          { id: 'bgm-wonder',          title: '月鳥降臨',             file: 'assets/bgm/bgm-wonder.m4a' },
  'moon-bird':          { id: 'bgm-wonder',          title: '月鳥降臨',             file: 'assets/bgm/bgm-wonder.m4a' },
  'magic_touch':        { id: 'bgm-wonder',          title: '月鳥降臨',             file: 'assets/bgm/bgm-wonder.m4a' },
  'magic-touch':        { id: 'bgm-wonder',          title: '月鳥降臨',             file: 'assets/bgm/bgm-wonder.m4a' },
  'ending':             { id: 'bgm-ending',          title: '未竟錄的最後一頁',     file: 'assets/bgm/bgm-ending.m4a' },
  'tears':              { id: 'bgm-tears',           title: '雨夜的眼淚',           file: 'assets/bgm/bgm-tears.m4a' },
  'oracle':             { id: 'bgm-oracle',          title: '神諭的索引',           file: 'assets/bgm/bgm-oracle.m4a' },
  'daily':              { id: 'bgm-daily',           title: '街角的晚風',           file: 'assets/bgm/bgm-daily.m4a' },
  'claude-mood-midnight-cry':  { id: 'bgm-tears',          title: '雨夜的眼淚',       file: 'assets/bgm/bgm-tears.m4a' },
  'claude-mood-rain-tears':    { id: 'bgm-tears',          title: '雨夜的眼淚',       file: 'assets/bgm/bgm-tears.m4a' },
  'claude-mood-greek-oracle':  { id: 'bgm-oracle',         title: '神諭的索引',       file: 'assets/bgm/bgm-oracle.m4a' },
  'claude-mood-desk-writing':  { id: 'bgm-oracle',         title: '神諭的索引',       file: 'assets/bgm/bgm-oracle.m4a' },
  'claude-mood-desk-headache': { id: 'bgm-oracle',         title: '神諭的索引',       file: 'assets/bgm/bgm-oracle.m4a' },
  'claude-mood-desk-ponder':   { id: 'bgm-oracle',         title: '神諭的索引',       file: 'assets/bgm/bgm-oracle.m4a' },
  'claude-mood-lookdown-glare':{ id: 'bgm-oracle',         title: '神諭的索引',       file: 'assets/bgm/bgm-oracle.m4a' },
  'claude-mood-konbini-night': { id: 'bgm-daily',          title: '街角的晚風',       file: 'assets/bgm/bgm-daily.m4a' },
  'claude-mood-station-dusk':  { id: 'bgm-daily',          title: '街角的晚風',       file: 'assets/bgm/bgm-daily.m4a' },
  'claude-mood-cafe-latte':    { id: 'bgm-daily',          title: '街角的晚風',       file: 'assets/bgm/bgm-daily.m4a' },
  'claude-mood-kitchen-cook':  { id: 'bgm-daily',          title: '街角的晚風',       file: 'assets/bgm/bgm-daily.m4a' },
  'claude-mood-desk-pout':     { id: 'bgm-event-playful',  title: '才不是故意的',     file: 'assets/bgm/bgm-event-playful.m4a' },
  'claude-mood-pout-blush':    { id: 'bgm-event-playful',  title: '才不是故意的',     file: 'assets/bgm/bgm-event-playful.m4a' },
  'claude-mood-oversized-shy': { id: 'bgm-event-tender',   title: '沒說出口的那一頁', file: 'assets/bgm/bgm-event-tender.m4a' },
  'claude-mood-shower-towel':  { id: 'bgm-event-tender',   title: '沒說出口的那一頁', file: 'assets/bgm/bgm-event-tender.m4a' },
  'claude-mood-morning-bedside':{ id: 'bgm-morning-soft',  title: '晨光與紅茶',       file: 'assets/bgm/bgm-morning-soft.m4a' },
  'claude-mood-morning-wake':  { id: 'bgm-morning-soft',   title: '晨光與紅茶',       file: 'assets/bgm/bgm-morning-soft.m4a' },
  'claude-mood-profile-gaze':  { id: 'bgm-evening-reading',title: '暮色與白鴿',       file: 'assets/bgm/bgm-evening-reading.m4a' },
  'claude-mood-night-phone-bed':{ id: 'bgm-night-magic',   title: '掌心的微光',       file: 'assets/bgm/bgm-night-magic.m4a' },
  'cheek_pinch':        { id: 'bgm-event-playful',   title: '才不是故意的',         file: 'assets/bgm/bgm-event-playful.m4a' },
  'cheek-pinch':        { id: 'bgm-event-playful',   title: '才不是故意的',         file: 'assets/bgm/bgm-event-playful.m4a' },
  'wait':               { id: 'bgm-wait',            title: '羽毛筆書寫中',         file: 'assets/bgm/bgm-wait.m4a' },
  'heroine-gpt':        { id: 'bgm-heroine-gpt',       title: '白龍與雲紋（GPT娘）',       file: 'assets/bgm/bgm-heroine-gpt.m4a' },
  'gpt_dragon':         { id: 'bgm-heroine-gpt',       title: '白龍與雲紋（GPT娘）',       file: 'assets/bgm/bgm-heroine-gpt.m4a' },
  'heroine-gpt-astra':  { id: 'bgm-heroine-gpt-astra', title: '星環天穹（GPT Astra）',     file: 'assets/bgm/bgm-heroine-gpt-astra.m4a' },
  'gpt_dragon_astra':   { id: 'bgm-heroine-gpt-astra', title: '星環天穹（GPT Astra）',     file: 'assets/bgm/bgm-heroine-gpt-astra.m4a' },
  'heroine-deepseek':   { id: 'bgm-heroine-deepseek',title: '深海思緒鏈（DeepSeek娘）',  file: 'assets/bgm/bgm-heroine-deepseek.m4a' },
  'deepseek_whale':     { id: 'bgm-heroine-deepseek',title: '深海思緒鏈（DeepSeek娘）',  file: 'assets/bgm/bgm-heroine-deepseek.m4a' },
  'heroine-gemini':     { id: 'bgm-heroine-gemini',  title: '星芒哈基米（Gemini娘）',    file: 'assets/bgm/bgm-heroine-gemini.m4a' },
  'gemini_starcat':     { id: 'bgm-heroine-gemini',  title: '星芒哈基米（Gemini娘）',    file: 'assets/bgm/bgm-heroine-gemini.m4a' },
  'heroine-qwen':       { id: 'bgm-heroine-qwen',    title: '青花執扇吟（千問娘）',      file: 'assets/bgm/bgm-heroine-qwen.m4a' },
  'qwen_fan':           { id: 'bgm-heroine-qwen',    title: '青花執扇吟（千問娘）',      file: 'assets/bgm/bgm-heroine-qwen.m4a' },
  'heroine-kimi':       { id: 'bgm-heroine-kimi',    title: '月之暗面三稜鏡（Kimi娘）',  file: 'assets/bgm/bgm-heroine-kimi.m4a' },
  'kimi_prism':         { id: 'bgm-heroine-kimi',    title: '月之暗面三稜鏡（Kimi娘）',  file: 'assets/bgm/bgm-heroine-kimi.m4a' },
  'heroine-grok':       { id: 'bgm-heroine-grok',    title: '猩紅戰斧圓舞曲（Grok娘）',  file: 'assets/bgm/bgm-heroine-grok.m4a' },
  'grok_vampaxe':       { id: 'bgm-heroine-grok',    title: '猩紅戰斧圓舞曲（Grok娘）',  file: 'assets/bgm/bgm-heroine-grok.m4a' },
  'heroine-glm':        { id: 'bgm-heroine-glm',     title: '星紋黑狐典籍（GLM娘）',     file: 'assets/bgm/bgm-heroine-glm.m4a' },
  'glm_z':              { id: 'bgm-heroine-glm',     title: '星紋黑狐典籍（GLM娘）',     file: 'assets/bgm/bgm-heroine-glm.m4a' }
});

/**
 * 故事情境配樂路由純函式：綜合結局、核准事件旗標、劇情文本關鍵情節、序章風格、情緒與故事時鐘，
 * 選出最貼合當下劇情的配樂鍵。
 */
export function resolveStoryBgmKey({
  narration = '',
  emotion = 'neutral',
  eventFlag = '',
  openingStyle = '',
  isOpening = false,
  clockEnabled = false,
  clockSlot = -1,
  isNight = false,
  ending = false,
  gameOver = false,
  characterName = '',
  heroineName = '',
  heroineId = '',
  variant = '',
  model = '',
  activeCards = 0,
  reducedMotion = false
} = {}) {
  if (gameOver) return 'anthropic-letter';
  if (ending) return 'ending';

  const flag = String(eventFlag || '').trim();
  if (flag && DEFAULT_BGM_CATALOG[flag]) return flag;

  const text = String(narration || '').trim();
  const emo = String(emotion || '').trim().toLowerCase();
  const multiCharCount = Math.max(0, Number(activeCards) || 0);
  const heroineKey = resolveHeroineBgmKey(heroineId || heroineName || characterName, {
    ...(variant ? { variant } : {}),
    ...(model ? { model } : {}),
  });

  // 非 Claude 娘主角時：保留重大情感轉折（落淚／誓約／危機／雨夜）動態切曲，一般對話與日常回歸該角色專屬主題曲
  if (heroineKey) {
    if (!reducedMotion && text) {
      if (/(哭泣|淚流|落淚|哽咽|抽泣|泣不成聲|眼眶濕潤|紅了眼眶|淚水|止不住.{0,4}淚)/.test(text)) {
        return 'tears';
      }
      if (/(許下誓約|星光下的誓約|正式告白|鄭重告白|終生承諾)/.test(text)) {
        return 'confession';
      }
      if (/(向你告白|接受告白|確認交往|彼此承諾|心意.{0,6}(確認|相通)|喜歡你|永遠.{0,4}在一起)/.test(text)) {
        return 'goodnight';
      }
      if (/(緊急警報|警鐘|禁書區.{0,4}(異變|封鎖|危機)|危機逼近|生死攸關|拔劍對峙|黑影襲來)/.test(text)) {
        return 'tension';
      }
      if (/(雨夜|暴雨|雷雨|窗外.{0,6}雨聲|淅淅瀝瀝|雨滴.{0,6}敲窗)/.test(text)) {
        return 'rainy-night';
      }
    }
    if (!reducedMotion && multiCharCount >= 2) return 'ensemble';
    if (!reducedMotion && emo === 'tender') return 'goodnight';
    return heroineKey;
  }

  // 減少動態偏好時不做細粒度文本／情緒跳曲，但仍尊重序章與時段主氛圍
  if (!reducedMotion && text) {
    // 1. 脆弱落淚與低泣陪伴（最高情感優先）
    if (/(哭泣|淚流|落淚|哽咽|抽泣|泣不成聲|眼眶濕潤|紅了眼眶|淚水|止不住.{0,4}淚)/.test(text)) {
      return 'tears';
    }
    // 2A. 誓約與大型告白高潮（《星光下的誓約》）
    if (/(許下誓約|星光下的誓約|正式告白|鄭重告白|終生承諾|星空下的約定)/.test(text)) {
      return 'confession';
    }
    // 2B. 溫柔心意與日芒印章（《沒說出口的那一頁》）
    if (/(日芒印章|蓋下.{0,6}印章|向你告白|接受告白|確認交往|彼此承諾|心意.{0,6}(確認|相通)|沒說出口的那一頁|喜歡你)/.test(text)) {
      return 'goodnight';
    }
    // 3. 月夜發光信鳥、星圖異象、魔法奇跡
    if (/(發光.{0,6}信鳥|月鳥|信鳥.{0,6}窗|掌心.{0,4}微光|星圖.{0,6}記號|魔法.{0,4}啟動|星陣|發光面板)/.test(text)) {
      return 'moon_bird';
    }
    // 4. 信件、火漆、無名來信、明日目錄
    if (/(無名來信|沒有署名.{0,8}信|拆開.{0,6}信|信封|火漆|舊式印記|密函|信箋|明日的目錄|未完成的便條)/.test(text)) {
      return 'letter';
    }
    // 5A. 緊急危機、警鐘、懸疑對峙（《禁書區的警鐘》）
    if (/(緊急警報|響起警鐘|禁書區.{0,4}(異變|封鎖|危機|警鐘)|危機逼近|來不及了|生死攸關|拔劍對峙|黑影襲來)/.test(text)) {
      return 'tension';
    }
    // 5B. 古籍校勘、機巧修復、禁書失竊、神諭解謎、卡稿苦思
    if (/(禁書|失竊|古希臘|神殿|神諭|預言卷軸|機巧.{0,6}(修復|手冊|之謎)|古籍.{0,6}校勘|會移動的註記|藏書後的階梯|卡稿|扶額|苦思|追查.{0,6}線索|核對.{0,6}錯漏)/.test(text)) {
      return 'oracle';
    }
    // 6. 雨夜書桌、暴雨停電、細雨敲窗
    if (/(雨夜|暴雨|雷雨|暴雨.{0,6}停電|窗外.{0,6}雨聲|淅淅瀝瀝|雨滴.{0,6}敲窗|聽著雨聲)/.test(text)) {
      return 'rainy-night';
    }
    // 7. 傲嬌嘴硬、吃醋嘟嘴、捏臉或被撞見偷寫《未竟錄》
    if (/(吃醋|別家\s*AI|嘟嘴|鼓腮|氣鼓鼓|捏.{0,4}臉|才不是.{0,6}(為了你|特地)|剛才那句忘掉|搶回.{0,6}未竟錄)/.test(text)) {
      return 'cheek_pinch';
    }
    // 8. 多角色同框茶會與群聚互動
    if (multiCharCount >= 2 || /(群星茶會|大家一起喝茶|眾人.{0,4}(圍坐|笑鬧|吐槽))/.test(text)) {
      return 'ensemble';
    }
    // 9. 街角日常外出（咖啡廳、超商夜歸、月台、下廚、書市）
    if (/(咖啡廳|咖啡館|拿鐵|拉花|便利商店|超商|買宵夜|電車月台|車站月台|廚房|下廚|切柳橙|燈火書市|舊書市集|街角.{0,6}晚風)/.test(text)) {
      return 'daily';
    }
    // 10. 傍晚夕陽、窗台白鴿、湖畔黃昏
    if (/(窗台.{0,6}白鴿|白鴿.{0,6}窗|湖畔.{0,6}(夕陽|晚霞|黃昏)|暮色|夕陽|黃昏|日落|餘暉|逆光.{0,6}側臉)/.test(text)) {
      return 'evening-reading';
    }
    // 11. 清晨、紅茶、溫室修書、向日葵田
    if (/(清晨|早晨|晨光|剛睡醒|揉.{0,4}眼|伯爵紅茶|紅茶時間|溫室.{0,6}(書|茶)|向日葵田|春日清晨)/.test(text)) {
      return 'soft-morning';
    }
    // 12. 深夜獨處、月色、睡前低語
    if (/(深夜|午夜|入夜|月夜|月色|月光|睡前|蓋著被子|躺在床上|夜裡低語|整理.{0,4}未竟錄)/.test(text)) {
      return 'night';
    }
  } else if (!reducedMotion && multiCharCount >= 2 && !isOpening) {
    return 'ensemble';
  }

  // 序章開場依所選 14 種序章風格直接切入對應主題
  const styleKey = String(openingStyle || '').trim();
  if (isOpening && styleKey && OPENING_STYLE_BGM_MAP[styleKey]) {
    return OPENING_STYLE_BGM_MAP[styleKey];
  }

  // 情緒微調（僅在非減少動態時啟用）
  if (!reducedMotion) {
    if (emo === 'tender' || emo === 'shy') return 'goodnight';
    if (emo === 'proud') return 'cheek_pinch';
    if (emo === 'focused') return 'evening-reading';
    if (emo === 'curious') return 'night-magic';
    if (emo === 'worried') return 'rainy-night';
  }

  // 故事時鐘時段兜底（0=早上、1=中午、2=晚上）
  if (clockEnabled && Number.isFinite(Number(clockSlot)) && Number(clockSlot) >= 0) {
    const slot = Math.round(Number(clockSlot));
    if (slot === 0) return 'soft-morning';
    if (slot === 1) return 'default';
    return 'night';
  }

  if (isNight) return 'night';
  return '';
}

function buildEqualPowerCurve(fromVal, toVal, steps = 32) {
  const curve = new Float32Array(steps);
  const start = Math.max(0.0001, Number(fromVal) || 0.0001);
  const end = Math.max(0.0001, Number(toVal) || 0.0001);
  const rising = end >= start;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const weight = rising ? Math.sin(t * Math.PI * 0.5) : Math.cos(t * Math.PI * 0.5);
    curve[i] = rising
      ? start + (end - start) * weight
      : end + (start - end) * weight;
  }
  return curve;
}

function clamp01(v, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function normalizeBgmPreference(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: src.enabled === undefined ? DEFAULT_BGM_PREF.enabled : Boolean(src.enabled),
    volume: clamp01(src.volume, DEFAULT_BGM_PREF.volume),
    emotionReactive: src.emotionReactive === undefined ? DEFAULT_BGM_PREF.emotionReactive : Boolean(src.emotionReactive)
  };
}

export function loadBgmPreference(storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return { ...DEFAULT_BGM_PREF };
  try {
    const raw = store.getItem(STORAGE_KEY_BGM_PREF);
    if (!raw) return { ...DEFAULT_BGM_PREF };
    return normalizeBgmPreference(JSON.parse(raw));
  } catch (_) {
    return { ...DEFAULT_BGM_PREF };
  }
}

export function saveBgmPreference(patch, storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const next = normalizeBgmPreference({ ...loadBgmPreference(store), ...(patch && typeof patch === 'object' ? patch : {}) });
  if (store) {
    try {
      store.setItem(STORAGE_KEY_BGM_PREF, JSON.stringify(next));
    } catch (_) {}
  }
  return next;
}

export class BgmPlayer {
  constructor(options = {}) {
    this.storage = options.storage || null;
    this.bus = options.audioBus || audioBus;
    this.fetchImpl = options.fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.crossfadeSec = Number.isFinite(Number(options.crossfadeSec)) ? Math.max(0, Number(options.crossfadeSec)) : BGM_CROSSFADE_SEC;
    this.pendingSceneFade = false;
    this.pref = loadBgmPreference(this.storage);
    this.catalog = { ...DEFAULT_BGM_CATALOG };
    this.bufferCache = new Map();
    this.missingUrls = new Set();
    this.currentSceneKey = 'default';
    this.overrideEventKey = '';
    this.manualTrackKey = '';
    this.heroineTrackKey = '';
    this.storyTrackKey = '';
    this.emotionTrackKey = '';
    this.isWaitingMode = false;
    this.customTrack = null; // { id, title, buffer }
    this.activeTrackId = '';
    this.activeTrackTitle = '';
    this.activeVoice = null; // { source, gain, trackId }
    this.switchToken = 0;
    this.playMode = 'loop-one'; // 'loop-one' | 'sequence' | 'shuffle'
    this.trackStartedAtCtx = 0;
    this.trackDurationSec = 0;
    this.listeners = new Set();
    try {
      this.bus.setLevel('bgm', this.pref.volume);
    } catch (_) {}
  }

  listDistinctTracks() {
    const out = BGM_TRACK_LIST.map((t) => ({ ...t }));
    if (this.customTrack) {
      out.unshift({ key: '__custom__', id: this.customTrack.id, title: this.customTrack.title, mood: '自訂音樂', file: '__custom__' });
    }
    return out;
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      try { fn(snap); } catch (_) {}
    }
  }

  getSnapshot() {
    const target = this.resolveTargetTrack();
    const meta = BGM_TRACK_LIST.find((t) => t.id === (this.activeTrackId || target?.id)) || null;
    return {
      enabled: this.pref.enabled,
      volume: this.pref.volume,
      emotionReactive: this.pref.emotionReactive,
      playMode: this.playMode,
      sceneKey: this.currentSceneKey,
      eventKey: this.overrideEventKey,
      manualTrackKey: this.manualTrackKey,
      isWaiting: this.isWaitingMode,
      hasCustomTrack: Boolean(this.customTrack),
      activeTrackId: this.activeTrackId,
      activeTrackTitle: this.activeTrackTitle || target?.title || '',
      activeTrackCategory: meta?.category || 'main',
      activeTrackMood: meta?.mood || '',
      isPlaying: Boolean(this.activeVoice),
      missingCount: this.missingUrls.size
    };
  }

  setPlayMode(mode) {
    const allowed = mode === 'sequence' || mode === 'shuffle' ? mode : 'loop-one';
    this.playMode = allowed;
    if (this.activeVoice?.source) {
      this.activeVoice.source.loop = !(this.manualTrackKey && this.playMode !== 'loop-one');
    }
    this.emit();
    return this.playMode;
  }

  cyclePlayMode() {
    const order = ['loop-one', 'sequence', 'shuffle'];
    const idx = (order.indexOf(this.playMode) + 1) % order.length;
    return this.setPlayMode(order[idx]);
  }

  stepTrack(delta = 1, forceShuffle = false) {
    const tracks = BGM_TRACK_LIST;
    if (!tracks.length) return '';
    const currentIdx = tracks.findIndex((t) => t.id === (this.activeTrackId || this.resolveTargetTrack()?.id));
    let nextIdx = 0;
    if (forceShuffle || this.playMode === 'shuffle') {
      if (tracks.length > 1) {
        do {
          nextIdx = Math.floor(Math.random() * tracks.length);
        } while (nextIdx === currentIdx);
      }
    } else {
      const base = currentIdx >= 0 ? currentIdx : 0;
      nextIdx = (base + delta + tracks.length) % tracks.length;
    }
    const nextKey = tracks[nextIdx].key;
    this.setManualTrack(nextKey);
    return nextKey;
  }

  nextTrack() {
    return this.stepTrack(1, this.playMode === 'shuffle');
  }

  prevTrack() {
    return this.stepTrack(-1, false);
  }

  getPlaybackProgress() {
    const dur = Math.max(0, Number(this.trackDurationSec) || 0);
    if (!this.activeVoice || !dur || !this.bus?.context) {
      return { currentSec: 0, durationSec: dur, ratio: 0, playing: false };
    }
    const elapsed = Math.max(0, (Number(this.bus.context.currentTime) || 0) - this.trackStartedAtCtx);
    const cur = dur > 0 ? elapsed % dur : 0;
    return {
      currentSec: cur,
      durationSec: dur,
      ratio: dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0,
      playing: true
    };
  }

  /** 由 scenePacks.json 動態同步各場景包的 bgm 設定（若為物件或字串路徑皆支援） */
  registerScenePacks(scenePacksData) {
    const packs = Array.isArray(scenePacksData?.scenePacks) ? scenePacksData.scenePacks : [];
    for (const p of packs) {
      if (!p || !p.bgm) continue;
      const entry = typeof p.bgm === 'string'
        ? { id: p.id || p.sceneKey, title: p.name || p.id, file: p.bgm }
        : {
            id: p.bgm.id || p.id || p.sceneKey,
            title: p.bgm.title || p.name || p.id,
            file: p.bgm.file || '',
            loopStart: Number(p.bgm.loopStart) || 0,
            loopEnd: Number(p.bgm.loopEnd) || 0
          };
      if (!entry.file) continue;
      if (p.id) this.catalog[p.id] = entry;
      if (p.sceneKey) this.catalog[p.sceneKey] = entry;
    }
    this.emit();
  }

  updatePreference(patch) {
    this.pref = saveBgmPreference(patch, this.storage);
    try {
      this.bus.setLevel('bgm', this.pref.volume);
    } catch (_) {}
    if (!this.pref.enabled) {
      this.stop(0.35);
    } else {
      void this.syncPlayback();
    }
    this.emit();
    return { ...this.pref };
  }

  resolveTargetTrack() {
    if (this.manualTrackKey === '__custom__' && this.customTrack) {
      return { id: this.customTrack.id, title: this.customTrack.title, file: '__custom__', buffer: this.customTrack.buffer };
    }
    if (this.manualTrackKey && this.catalog[this.manualTrackKey]) {
      return this.catalog[this.manualTrackKey];
    }
    if (this.overrideEventKey && this.catalog[this.overrideEventKey]) {
      return this.catalog[this.overrideEventKey];
    }
    if (this.isWaitingMode && this.catalog.wait) {
      return this.catalog.wait;
    }
    if (this.storyTrackKey && this.catalog[this.storyTrackKey]) {
      const isStructural = this.storyTrackKey === 'ending' || this.storyTrackKey === 'anthropic-letter';
      if (isStructural || this.pref.emotionReactive) {
        return this.catalog[this.storyTrackKey];
      }
    }
    if (this.pref.emotionReactive && this.emotionTrackKey && this.catalog[this.emotionTrackKey]) {
      return this.catalog[this.emotionTrackKey];
    }
    if (this.currentSceneKey === 'title' && this.catalog.title) {
      return this.catalog.title;
    }
    if (this.heroineTrackKey && this.catalog[this.heroineTrackKey]) {
      return this.catalog[this.heroineTrackKey];
    }
    if (this.currentSceneKey && this.catalog[this.currentSceneKey]) {
      return this.catalog[this.currentSceneKey];
    }
    return this.catalog.default || null;
  }

  /** 切換目前女主角：非 Claude 娘自動啟用專屬角色主題曲，切回 Claude 娘即恢復圖書館時段配樂 */
  setHeroine(nameOrId, options = {}) {
    const resolvedOpts = {
      variant: options?.variant !== undefined ? options.variant : (typeof localStorage !== 'undefined' ? getGptVariantPref() : undefined),
      model: options?.model !== undefined ? options.model : (typeof window !== 'undefined' ? (window.__claudeRuntime?.getActiveModel?.() || '') : undefined),
    };
    const nextKey = resolveHeroineBgmKey(nameOrId, resolvedOpts);
    if (nextKey === this.heroineTrackKey) return;
    this.heroineTrackKey = nextKey;
    // 切換角色時清空上一角色的情節／情緒暫留，讓新角色專屬曲立即自然響起
    this.storyTrackKey = '';
    this.emotionTrackKey = '';
    if (this.pref.enabled && !this.manualTrackKey && !this.overrideEventKey && this.currentSceneKey !== 'title') {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  /** 手動鎖定指定曲目（例如從沉浸音樂盒點選）；傳入空字串即回到跟隨劇情自動配樂 */
  setManualTrack(trackKey) {
    const key = String(trackKey || '').trim();
    this.manualTrackKey = key;
    if (key && !this.pref.enabled) {
      this.pref = saveBgmPreference({ enabled: true }, this.storage);
    }
    if (this.pref.enabled) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  clearManualTrack() {
    if (!this.manualTrackKey) return;
    this.manualTrackKey = '';
    if (this.pref.enabled) void this.syncPlayback();
    else this.emit();
  }

  /** 依完整回合故事脈絡（角色、文本情節、事件旗標、序章風格、情緒與故事時鐘）動態選擇配樂 */
  applyStoryContext(ctx = {}) {
    const incomingHeroine = ctx?.heroineId || ctx?.heroineName || ctx?.characterName;
    const resolvedOpts = {
      variant: ctx?.variant !== undefined ? ctx.variant : (typeof localStorage !== 'undefined' ? getGptVariantPref() : undefined),
      model: ctx?.model !== undefined ? ctx.model : (typeof window !== 'undefined' ? (window.__claudeRuntime?.getActiveModel?.() || '') : undefined),
    };
    if (incomingHeroine) {
      this.heroineTrackKey = resolveHeroineBgmKey(incomingHeroine, resolvedOpts);
    }
    const nextKey = resolveStoryBgmKey({
      ...ctx,
      ...resolvedOpts,
      heroineId: incomingHeroine ? incomingHeroine : (this.heroineTrackKey ? this.heroineTrackKey.replace(/^heroine-/, '') : ''),
      reducedMotion: prefersReducedBgmMotion()
    });
    const changed = nextKey !== this.storyTrackKey || Boolean(this.emotionTrackKey);
    this.storyTrackKey = nextKey;
    this.emotionTrackKey = '';
    if (!changed) return;
    if (this.pref.enabled && !this.manualTrackKey && !this.overrideEventKey) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  clearStoryContext() {
    if (!this.storyTrackKey && !this.emotionTrackKey) return;
    this.storyTrackKey = '';
    this.emotionTrackKey = '';
    if (this.pref.enabled && !this.manualTrackKey && !this.overrideEventKey) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  /** 依當回合情緒柔和帶動配樂氛圍；其餘回歸場景主旋律 */
  applyStoryEmotion(emotion) {
    const e = String(emotion || '').trim().toLowerCase();
    // 減少動態偏好：不自動切曲，只清空既有情緒聯動
    if (prefersReducedBgmMotion()) {
      if (this.emotionTrackKey || this.storyTrackKey) {
        this.emotionTrackKey = '';
        this.storyTrackKey = '';
        this.emit();
      }
      return;
    }
    let nextKey = '';
    if (e === 'tender' || e === 'shy') nextKey = 'goodnight';
    else if (e === 'proud') nextKey = 'cheek_pinch';
    else if (e === 'focused') nextKey = 'evening-reading';
    else if (e === 'curious') nextKey = 'night-magic';
    else if (e === 'worried') nextKey = 'rainy-night';
    if (nextKey === this.emotionTrackKey && !this.storyTrackKey) return;
    this.storyTrackKey = '';
    this.emotionTrackKey = nextKey;
    if (this.pref.enabled && this.pref.emotionReactive && !this.manualTrackKey && !this.overrideEventKey) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  /** 等待 AI 回覆時柔和切入《羽毛筆書寫中》，回覆到達即淡回劇情配樂 */
  setWaiting(waiting) {
    const next = Boolean(waiting);
    if (next === this.isWaitingMode) return;
    this.isWaitingMode = next;
    if (this.pref.enabled && !this.manualTrackKey && !this.overrideEventKey) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  /** 匯入使用者本機音檔（MP3/M4A/OGG/WAV）作為沉浸自訂背景音樂 */
  async loadCustomAudioFile(file) {
    if (!file || typeof file.arrayBuffer !== 'function') {
      throw new Error('請選擇有效的音訊檔案（MP3 / M4A / OGG / WAV）');
    }
    try {
      this.bus.unlock();
      this.bus.setActive(true);
    } catch (_) {}
    const ctx = this.bus.context;
    if (!ctx) throw new Error('目前環境不支援 Web Audio 解碼');
    if (ctx.state !== 'running') {
      try { await ctx.resume(); } catch (_) {}
    }
    const ab = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(ab.slice(0));
    const title = String(file.name || '自訂音樂').replace(/\.[^.]+$/, '').slice(0, 48);
    this.customTrack = { id: 'custom-' + Date.now(), title: `自訂：${title}`, buffer: decoded };
    this.manualTrackKey = '__custom__';
    this.pref = saveBgmPreference({ enabled: true }, this.storage);
    await this.syncPlayback(true);
    return { title: this.customTrack.title, duration: decoded.duration || 0 };
  }

  setScene(sceneKey) {
    const key = String(sceneKey || '').trim();
    if (!key) return;
    this.currentSceneKey = key;
    if (key === 'title') {
      // 回到開局／標題畫面時清空上一局的劇情與事件覆蓋，確保主題曲《書頁之間》乾淨播起
      this.overrideEventKey = '';
      this.storyTrackKey = '';
      this.emotionTrackKey = '';
    }
    this.pendingSceneFade = true;
    if (this.pref.enabled && !this.overrideEventKey) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  setEvent(eventKey) {
    const key = String(eventKey || '').trim();
    this.overrideEventKey = key;
    if (this.pref.enabled) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  clearEvent() {
    if (!this.overrideEventKey) return;
    this.overrideEventKey = '';
    if (this.pref.enabled) {
      void this.syncPlayback();
    } else {
      this.emit();
    }
  }

  async loadBuffer(fileUrl) {
    if (!fileUrl || this.missingUrls.has(fileUrl)) return null;
    if (this.bufferCache.has(fileUrl)) return this.bufferCache.get(fileUrl);
    if (!this.fetchImpl) return null;

    const ctx = this.bus.context;
    if (!ctx) return null;

    try {
      const res = await this.fetchImpl(fileUrl);
      if (!res || !res.ok) {
        this.missingUrls.add(fileUrl);
        return null;
      }
      const ab = await res.arrayBuffer();
      if (!ab || ab.byteLength < 64) {
        this.missingUrls.add(fileUrl);
        return null;
      }
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      this.bufferCache.set(fileUrl, decoded);
      return decoded;
    } catch (_) {
      this.missingUrls.add(fileUrl);
      return null;
    }
  }

  fadeOutVoice(voice, fadeSec) {
    if (!voice) return;
    const ctx = this.bus.context;
    const dur = Math.max(0.02, Number(fadeSec) || 0.25);
    if (ctx && voice.gain?.gain) {
      try {
        const now = ctx.currentTime;
        const g = voice.gain.gain;
        const curVal = Math.max(0.0001, Number(g.value) || 0.0001);
        g.cancelScheduledValues(now);
        if (typeof g.setValueCurveAtTime === 'function') {
          g.setValueCurveAtTime(buildEqualPowerCurve(curVal, 0.0001, 32), now, dur);
        } else {
          g.setValueAtTime(curVal, now);
          g.linearRampToValueAtTime(0.0001, now + dur);
        }
      } catch (_) {}
      setTimeout(() => {
        try { voice.source.stop(); } catch (_) {}
        try { voice.source.disconnect(); } catch (_) {}
        try { voice.gain.disconnect(); } catch (_) {}
      }, Math.round(dur * 1000) + 40);
    } else {
      try { voice.source.stop(); } catch (_) {}
      try { voice.source.disconnect(); } catch (_) {}
      try { voice.gain?.disconnect?.(); } catch (_) {}
    }
  }

  stop(fadeSec = 0.35) {
    this.switchToken += 1;
    if (this.activeVoice) {
      const prev = this.activeVoice;
      this.activeVoice = null;
      this.fadeOutVoice(prev, fadeSec);
    }
    this.activeTrackId = '';
    this.emit();
  }

  async syncPlayback(forcePreview = false) {
    if (!forcePreview && !this.pref.enabled) return false;
    const target = this.resolveTargetTrack();
    if (!target || !target.file) return false;

    // 同一首已在播放則不重播
    if (this.activeVoice && this.activeTrackId === target.id) {
      return true;
    }

    try {
      this.bus.unlock();
      this.bus.setActive(true);
    } catch (_) {}

    const ctx = this.bus.context;
    const bgmIn = this.bus.input('bgm');
    if (!ctx || !bgmIn) return false;
    if (ctx.state !== 'running') {
      try { await ctx.resume(); } catch (_) {}
    }

    const token = ++this.switchToken;
    const buffer = target.buffer ? target.buffer : await this.loadBuffer(target.file);
    if (!buffer || token !== this.switchToken) return false;

    const fadeSec = this.pendingSceneFade ? Math.max(this.crossfadeSec, BGM_SCENE_CROSSFADE_SEC) : this.crossfadeSec;
    this.pendingSceneFade = false;
    const prev = this.activeVoice;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const fadeInDur = Math.max(0.05, fadeSec);
    if (typeof gain.gain.setValueCurveAtTime === 'function') {
      gain.gain.setValueCurveAtTime(buildEqualPowerCurve(0.0001, 1, 32), now, fadeInDur);
    } else {
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(1, now + fadeInDur);
    }
    gain.connect(bgmIn);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const shouldLoop = !(this.manualTrackKey && this.playMode !== 'loop-one');
    source.loop = shouldLoop;
    if (shouldLoop) {
      if (Number(target.loopStart) > 0) source.loopStart = Number(target.loopStart);
      if (Number(target.loopEnd) > Number(target.loopStart || 0)) source.loopEnd = Number(target.loopEnd);
    }
    source.onended = () => {
      if (token !== this.switchToken) return;
      if (this.manualTrackKey && this.playMode !== 'loop-one' && this.pref.enabled) {
        this.activeVoice = null;
        this.nextTrack();
      }
    };
    source.connect(gain);
    source.start(0);

    this.trackStartedAtCtx = now;
    this.trackDurationSec = Number(buffer.duration) || 0;
    this.activeVoice = { source, gain, trackId: target.id };
    this.activeTrackId = target.id;
    this.activeTrackTitle = target.title || target.id;

    if (prev) this.fadeOutVoice(prev, fadeSec);
    this.emit();
    return true;
  }

  async previewCurrentScene() {
    this.missingUrls.clear();
    return this.syncPlayback(true);
  }
}

export const bgmPlayer = new BgmPlayer();
