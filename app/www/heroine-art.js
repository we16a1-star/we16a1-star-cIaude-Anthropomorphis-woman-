// 多女主美術與表情窗解析模組（H1 表情窗跟隨女主＋H3 主題色點綴）
// 純 ES Module，在 Node 測試環境下可安全匯入且無瀏覽器 DOM 副作用。

export const HEROINE_ART = Object.freeze({
  default_claude: Object.freeze({
    id: 'default_claude',
    name: 'Claude娘',
    aliases: Object.freeze(['Claude娘', '克勞德', 'Claude-chan', 'Claude']),
    faceDir: 'assets/expressions/',
    faces: 'all',
    stagePortrait: '',
    themeColor: '',
    isClaudeSet: true,
  }),
  grok_vampaxe: Object.freeze({
    id: 'grok_vampaxe',
    name: 'Grok娘',
    aliases: Object.freeze(['Grok娘', 'Grok']),
    faceDir: 'assets/expressions/heroines/grok_vampaxe/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/grok_vampaxe.webp',
    themeColor: '#D94B64',
    isClaudeSet: false,
  }),
  gpt_dragon: Object.freeze({
    id: 'gpt_dragon',
    name: 'GPT娘',
    aliases: Object.freeze(['GPT娘', 'ChatGPT娘', 'GPT']),
    faceDir: 'assets/expressions/heroines/gpt_dragon/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/gpt_dragon.webp',
    themeColor: '#C9BFE6',
    isClaudeSet: false,
  }),
  deepseek_whale: Object.freeze({
    id: 'deepseek_whale',
    name: 'DeepSeek娘',
    aliases: Object.freeze(['DeepSeek娘', 'DeepSeek']),
    faceDir: 'assets/expressions/heroines/deepseek_whale/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/deepseek_whale.webp',
    themeColor: '#5E8CE6',
    isClaudeSet: false,
  }),
  gemini_starcat: Object.freeze({
    id: 'gemini_starcat',
    name: 'Gemini娘',
    aliases: Object.freeze(['Gemini娘', 'Gemini']),
    faceDir: 'assets/expressions/heroines/gemini_starcat/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/gemini_starcat.webp',
    themeColor: '#9B7EE8',
    isClaudeSet: false,
  }),
  qwen_fan: Object.freeze({
    id: 'qwen_fan',
    name: '千問娘',
    aliases: Object.freeze(['千問娘', '通義千問娘', 'Qwen娘', 'Qwen']),
    faceDir: 'assets/expressions/heroines/qwen_fan/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/qwen_fan.webp',
    themeColor: '#6985DF',
    isClaudeSet: false,
  }),
  kimi_prism: Object.freeze({
    id: 'kimi_prism',
    name: 'Kimi娘',
    aliases: Object.freeze(['Kimi娘', 'Kimi']),
    faceDir: 'assets/expressions/heroines/kimi_prism/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/kimi_prism.webp',
    themeColor: '#A9B6E8',
    isClaudeSet: false,
  }),
  glm_z: Object.freeze({
    id: 'glm_z',
    name: 'GLM娘',
    aliases: Object.freeze(['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘', 'GLM', 'Z.AI']),
    faceDir: 'assets/expressions/heroines/glm_z/',
    faces: Object.freeze(['story-daily', 'happy', 'story-shy', 'surprised']),
    stagePortrait: 'assets/ai-girls/stage/glm_z.webp',
    themeColor: '#7E8CE0',
    isClaudeSet: false,
  }),
});

function findRegistryEntry(name, registry = HEROINE_ART) {
  const clean = String(name || '').trim().toLowerCase();
  if (!clean || !registry) return null;
  for (const entry of Object.values(registry)) {
    if (!entry) continue;
    const aliases = Array.isArray(entry.aliases) ? entry.aliases : [entry.name];
    if (aliases.some((alias) => String(alias || '').trim().toLowerCase() === clean)) {
      return entry;
    }
  }
  return null;
}

/**
 * 判斷角色名稱是否屬於預設女主角 Claude娘（空字串亦視為預設 Claude娘）。
 */
export function isDefaultClaudeName(name = '') {
  const clean = String(name || '').trim();
  if (!clean) return true;
  const matched = findRegistryEntry(clean, HEROINE_ART);
  return Boolean(matched && matched.id === 'default_claude');
}

/**
 * 取得內建非 Claude 客串女主之官方透明舞台立繪路徑；Claude娘或純自訂角回傳空字串。
 */
export function getHeroineStagePortrait(name = '') {
  const matched = findRegistryEntry(name, HEROINE_ART);
  if (!matched || matched.id === 'default_claude') return '';
  return String(matched.stagePortrait || '');
}

/**
 * 擷取開局（含臨時對話／新存檔）或重開時必須延續之女主角與世界設定欄位，避免開局被洗回 Claude娘。
 */
export function buildHeroineCarryState(src = {}) {
  if (!src || typeof src !== 'object') return {};
  return {
    characterName: src.characterName,
    characterProfile: src.characterProfile,
    characterPortrait: src.characterPortrait,
    customPortraitTransparent: src.customPortraitTransparent === true,
    claudePersonaMode: src.claudePersonaMode,
    worldSetting: src.worldSetting,
    storyTemplate: src.storyTemplate,
    characterSheet: src.characterSheet,
    characterCards: Array.isArray(src.characterCards) ? src.characterCards : [],
    characterCardIds: Array.isArray(src.characterCardIds) ? src.characterCardIds : [],
    worldBook: src.worldBook,
    authorNote: src.authorNote,
    promptTweaks: src.promptTweaks,
  };
}

/**
 * 依女主角名稱產生後端系統身分指令，確保非 Claude 角色不混入 Claude娘身分。
 */
export function buildServerSystemIdentityLine(characterName = 'Claude娘') {
  const safeName = String(characterName || 'Claude娘').trim().slice(0, 60) || 'Claude娘';
  return `扮演沉浸式小說主持人，依設定續寫同一故事；尊重玩家，不代替玩家決定行動或內心。主角是成年女性（she/her）；戀愛／親密關係角色均為成年人。平常以 ${safeName}的身分互動，不主動自稱 AI 或跳出角色；若玩家認真詢問你是否為 AI，誠實回答你是 AI 扮演的 ${safeName}，再依玩家意願回到故事；玩家表示不玩了，就恢復一般說話方式。`;
}

/**
 * 依女主角是否為預設 Claude娘產生後端輸出契約中的 eventFlag 說明段落。
 */
export function buildServerEventNote(isDefaultClaude = true, language = 'zh') {
  if (!isDefaultClaude) {
    return language === 'en' ? ' eventFlag must be null.' : ' eventFlag 一律設為 null。';
  }
  return language === 'en'
    ? ' eventFlag must be null or letter|moon_bird|outing_memory|magic_touch|vow. It is only a proposal; the game enforces gates. letter is repeatable; moon_bird requires affection >=25 and night; outing_memory requires affection >=25; magic_touch requires affection >=50 and night; vow requires affection >=75. Do not reuse completed one-shot flags.'
    : ' eventFlag 必須是 null 或 letter／moon_bird／outing_memory／magic_touch／vow，只是事件提議，由遊戲端驗證條件。letter 可重複；moon_bird 需好感至少25且夜間；outing_memory 需好感至少25；magic_touch 需好感至少50且夜間；vow 需好感至少75。不可重提已完成的一次性事件。';
}

/**
 * 依女主角是否為預設 Claude娘組裝網頁提示詞的 eventFlag 規範段落，避免非 Claude 角色誤觸發 Claude 專屬 CG 旗標。
 */
export function buildWebEventClause(isDefaultClaude, uiLanguage, seenFlags = []) {
  if (!isDefaultClaude) return uiLanguage === 'en' ? 'eventFlag must be null.' : 'eventFlag 一律設為 null。';
  if (uiLanguage === 'en') {
    return `eventFlag must be null or letter|moon_bird|outing_memory|magic_touch|vow|goodnight|night_chat_reading|cheek_pinch|lakeside_sunset. It is a proposal only; the game enforces affection/time gates, one-shot history, and cooldowns. Use letter for opening/reading a letter; moon_bird only for the one-time magical bird at night; outing_memory for a one-time outing memory; magic_touch only for the one-time magical panel event at night; vow only for a major confession/pledge milestone; goodnight only when the night winds down and affection is 75 or above (at most once every 7 story days; the game picks 36455 or 36628 from the player's setting); night_chat_reading only for quiet bedtime reading together at night with affection 50 or above; cheek_pinch only when the player actually pinches or teases her cheek in daytime; lakeside_sunset only for a one-time lakeside sunset outing with affection 50 or above. Otherwise null. Already completed one-shot flags: ${seenFlags.join(', ') || 'none'}.`;
  }
  return `eventFlag 必須是 null 或 letter／moon_bird／outing_memory／magic_touch／vow／goodnight／night_chat_reading／cheek_pinch／lakeside_sunset；它只是事件提議，遊戲端會檢查好感、時段、一次性狀態與冷卻。拆信／讀信用 letter；夜間一次性信鳥用 moon_bird；外出回憶用 outing_memory；夜間魔法面板一次性事件用 magic_touch；重大誓約或告白里程碑才用 vow；晚安收尾且好感 75 以上才用 goodnight（每 7 個故事日最多一次；遊戲依玩家設定選 36455 或 36628）；夜間一起蓋被讀書、好感 50 以上用 night_chat_reading；玩家實際在白天捏臉或戳臉頰時才用 cheek_pinch；好感 50 以上的湖畔夕陽一次性外出用 lakeside_sunset；其他情形用 null。已完成的一次性事件：${seenFlags.join('、') || '無'}。`;
}

/**
 * 依目前角色名稱與是否使用自訂立繪，解析對應的表情窗資產設定；無專屬套組時回傳 null 停用表情窗。
 */
export function resolveHeroineFaceDir({
  name = '',
  hasCustomPortrait = false,
  registry = HEROINE_ART,
} = {}) {
  const matched = findRegistryEntry(name, registry);
  if (matched && matched.faceDir) {
    return {
      dir: matched.faceDir,
      faces: matched.faces,
      isClaudeSet: matched.id === 'default_claude' || Boolean(matched.isClaudeSet),
    };
  }

  const claudeEntry = registry?.default_claude || HEROINE_ART.default_claude;
  const isClaudeAlias = Boolean(matched && matched.id === 'default_claude');

  if (!hasCustomPortrait && claudeEntry?.faceDir) {
    return {
      dir: claudeEntry.faceDir,
      faces: claudeEntry.faces,
      isClaudeSet: true,
    };
  }

  if (isClaudeAlias && claudeEntry?.faceDir) {
    return {
      dir: claudeEntry.faceDir,
      faces: claudeEntry.faces,
      isClaudeSet: true,
    };
  }

  return null;
}

/**
 * 依解析結果與情緒／表情檔名組裝完整 URL，不支援之子圖安全退回 story-daily 或 null。
 */
export function resolveHeroineFaceUrl(faceName, resolved) {
  if (!resolved || !resolved.dir) return null;
  const cleanFace = String(faceName || '').trim();
  if (!cleanFace) return null;
  if (resolved.faces === 'all') {
    return `${resolved.dir}${cleanFace}.webp`;
  }
  if (Array.isArray(resolved.faces)) {
    if (resolved.faces.includes(cleanFace)) {
      return `${resolved.dir}${cleanFace}.webp`;
    }
    if (resolved.faces.includes('story-daily')) {
      return `${resolved.dir}story-daily.webp`;
    }
  }
  return null;
}

export const CUSTOM_HEROINE_THEME_KEY = 'claude_novel_custom_heroine_theme_v1';
const customThemeColorMemory = new Map();

function normalizeHexThemeColor(color = '') {
  const clean = String(color || '').trim();
  if (!clean) return '';
  return /^#[0-9a-f]{6}$/i.test(clean) ? clean.toUpperCase() : '';
}

function readCustomThemeStore() {
  const map = new Map(customThemeColorMemory);
  if (typeof localStorage === 'undefined') return map;
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_HEROINE_THEME_KEY) || '{}');
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const [k, v] of Object.entries(raw)) {
        const key = String(k || '').trim().toLowerCase();
        const hex = normalizeHexThemeColor(v);
        if (key && hex) map.set(key, hex);
      }
    }
  } catch {}
  return map;
}

function writeCustomThemeStore(map) {
  customThemeColorMemory.clear();
  for (const [k, v] of map) customThemeColorMemory.set(k, v);
  if (typeof localStorage === 'undefined') return;
  try {
    const obj = {};
    for (const [k, v] of map) obj[k] = v;
    localStorage.setItem(CUSTOM_HEROINE_THEME_KEY, JSON.stringify(obj));
  } catch {}
}

/**
 * 設定或清除自訂女主角之專屬主題色（僅接受 #RRGGBB；留空即清除）。
 */
export function setCustomHeroineThemeColor(name = '', color = '') {
  const cleanName = String(name || '').trim().toLowerCase();
  if (!cleanName || isDefaultClaudeName(cleanName)) return '';
  const hex = normalizeHexThemeColor(color);
  const store = readCustomThemeStore();
  if (!hex) store.delete(cleanName);
  else store.set(cleanName, hex);
  writeCustomThemeStore(store);
  return hex;
}

export function getCustomHeroineThemeColor(name = '') {
  const cleanName = String(name || '').trim().toLowerCase();
  if (!cleanName || isDefaultClaudeName(cleanName)) return '';
  return readCustomThemeStore().get(cleanName) || '';
}

export function clearCustomHeroineThemeColor(name = '') {
  return setCustomHeroineThemeColor(name, '');
}

/**
 * 取得指定女主角的主視覺點綴色（Claude娘為預設不額外覆寫，回傳空字串）。
 */
export function getHeroineThemeColor(name = '') {
  const matched = findRegistryEntry(name, HEROINE_ART);
  if (matched) return matched.themeColor ? String(matched.themeColor) : '';
  return getCustomHeroineThemeColor(name);
}

/**
 * 於頁面套用或清除當前女主角的主題色點綴 CSS 變數。
 */
export function applyHeroineAccent(name = '') {
  const color = getHeroineThemeColor(name);
  if (typeof document === 'undefined' || !document.documentElement) {
    return color;
  }
  if (color) {
    document.documentElement.style.setProperty('--heroine-accent', color);
    if (document.body) {
      document.body.dataset.heroineAccent = '1';
    }
  } else {
    document.documentElement.style.removeProperty('--heroine-accent');
    if (document.body) {
      delete document.body.dataset.heroineAccent;
    }
  }
  return color;
}

function readDomHeroineName() {
  if (typeof document === 'undefined') return 'Claude娘';
  return (
    document.getElementById('profileCharacterName')?.textContent?.trim() ||
    document.getElementById('profileCharacterNameInput')?.value?.trim() ||
    'Claude娘'
  );
}

function getCurrentHeroineFaceSet() {
  if (typeof document === 'undefined') {
    return resolveHeroineFaceDir({ name: 'Claude娘', hasCustomPortrait: false });
  }
  const name = readDomHeroineName();
  const tab = document.getElementById('tab-story');
  const hasCustomPortrait = Boolean(tab?.classList?.contains('has-custom-portrait'));
  return resolveHeroineFaceDir({ name, hasCustomPortrait });
}

const STAGE_OVERRIDE_STORAGE_KEY = 'claude_novel_heroine_stage_override_v1';
let applyingStageDom = false;
let suppressManualClear = false;

function readStageOverride() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STAGE_OVERRIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.src !== 'string' || !parsed.src) return null;
    return { name: String(parsed.name || ''), src: parsed.src };
  } catch {
    return null;
  }
}

export function setStagePortraitOverride(name, src) {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!src) {
      localStorage.removeItem(STAGE_OVERRIDE_STORAGE_KEY);
    } else {
      localStorage.setItem(STAGE_OVERRIDE_STORAGE_KEY, JSON.stringify({ name: String(name || ''), src: String(src) }));
    }
  } catch {}
  if (typeof document !== 'undefined') syncStagePortraitDom();
}

export function clearStagePortraitOverride() {
  setStagePortraitOverride('', '');
}

function syncStagePortraitDom() {
  if (applyingStageDom || typeof document === 'undefined') return;
  const activeName = readDomHeroineName();
  const saved = readStageOverride();
  const builtinStage = getHeroineStagePortrait(activeName);
  let targetSrc = '';
  if (saved && activeName && activeName === saved.name) {
    targetSrc = saved.src;
  } else if (builtinStage) {
    // 跨存檔切換或重載後，內建 7 位 AI 娘仍依名稱自動套用官方透明舞台立繪（不因單一全域 key 失效而退化）
    const storyImg = document.getElementById('storyPortrait');
    const curSrc = storyImg?.getAttribute('src') || '';
    const isManualUpload = /^data:image\//i.test(curSrc) && !saved;
    if (!isManualUpload) targetSrc = builtinStage;
  }
  if (!targetSrc) return;
  applyingStageDom = true;
  try {
    const storyImg = document.getElementById('storyPortrait');
    const profileImg = document.getElementById('profilePortrait');
    const tab = document.getElementById('tab-story');
    const badge = document.getElementById('customPortraitBadge');
    if (storyImg && storyImg.getAttribute('src') !== targetSrc) {
      storyImg.src = targetSrc;
      storyImg.alt = activeName;
    }
    if (profileImg && profileImg.getAttribute('src') !== targetSrc) {
      profileImg.src = targetSrc;
      profileImg.alt = activeName;
    }
    if (tab) {
      if (!tab.classList.contains('has-custom-portrait')) tab.classList.add('has-custom-portrait');
      const isTransparent = /\.(?:webp|png)(?:$|[?#])/i.test(targetSrc);
      if (tab.classList.contains('is-transparent-portrait') !== isTransparent) {
        tab.classList.toggle('is-transparent-portrait', isTransparent);
      }
      if (tab.classList.contains('no-custom-portrait-image')) tab.classList.remove('no-custom-portrait-image');
    }
    if (badge) badge.hidden = false;
  } finally {
    applyingStageDom = false;
  }
}

function installStagePortraitObservers() {
  if (typeof document === 'undefined' || document.documentElement.dataset.heroineStageObs === '1') return;
  document.documentElement.dataset.heroineStageObs = '1';

  const tab = document.getElementById('tab-story');
  const storyImg = document.getElementById('storyPortrait');
  const fileInput = document.getElementById('characterPortraitInput');
  const resetBtn = document.getElementById('resetCharacterPortraitBtn');

  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => {
      if (!applyingStageDom && readStageOverride()) {
        syncStagePortraitDom();
      }
    });
    if (tab) obs.observe(tab, { attributes: true, attributeFilter: ['class'] });
    if (storyImg) obs.observe(storyImg, { attributes: true, attributeFilter: ['src'] });
  }
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      if (!suppressManualClear && fileInput.files && fileInput.files.length > 0) {
        clearStagePortraitOverride();
      }
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!suppressManualClear) clearStagePortraitOverride();
    });
  }
}

if (typeof window !== 'undefined') {
  window.__heroineArt = {
    HEROINE_ART,
    isDefaultClaudeName,
    getHeroineStagePortrait,
    buildHeroineCarryState,
    resolveHeroineFaceDir,
    resolveHeroineFaceUrl,
    getHeroineThemeColor,
    setCustomHeroineThemeColor,
    getCustomHeroineThemeColor,
    clearCustomHeroineThemeColor,
    applyHeroineAccent,
    setStagePortraitOverride,
    clearStagePortraitOverride,
    setSuppressManualClear(flag) { suppressManualClear = Boolean(flag); },
    current() {
      return getCurrentHeroineFaceSet();
    },
  };

  const syncAccentFromDom = (ev) => {
    const evName = ev?.detail?.name;
    applyHeroineAccent(typeof evName === 'string' && evName ? evName : readDomHeroineName());
    syncStagePortraitDom();
  };

  window.addEventListener('heroine:changed', syncAccentFromDom);
  if (typeof document !== 'undefined') {
    const onReady = () => {
      installStagePortraitObservers();
      applyHeroineAccent(readDomHeroineName());
      syncStagePortraitDom();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
    } else {
      onReady();
    }
  }
}
