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
    faceDir: '',
    faces: null,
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

/**
 * 取得指定女主角的主視覺點綴色（Claude娘為預設不額外覆寫，回傳空字串）。
 */
export function getHeroineThemeColor(name = '') {
  const matched = findRegistryEntry(name, HEROINE_ART);
  return matched?.themeColor ? String(matched.themeColor) : '';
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
  const saved = readStageOverride();
  if (!saved) return;
  const activeName = readDomHeroineName();
  if (!activeName || activeName !== saved.name) {
    clearStagePortraitOverride();
    return;
  }
  applyingStageDom = true;
  try {
    const storyImg = document.getElementById('storyPortrait');
    const profileImg = document.getElementById('profilePortrait');
    const tab = document.getElementById('tab-story');
    const badge = document.getElementById('customPortraitBadge');
    if (storyImg && storyImg.getAttribute('src') !== saved.src) {
      storyImg.src = saved.src;
      storyImg.alt = activeName;
    }
    if (profileImg && profileImg.getAttribute('src') !== saved.src) {
      profileImg.src = saved.src;
      profileImg.alt = activeName;
    }
    if (tab) {
      if (!tab.classList.contains('has-custom-portrait')) tab.classList.add('has-custom-portrait');
      const isTransparent = /\.(?:webp|png)(?:$|[?#])/i.test(saved.src);
      if (tab.classList.contains('is-transparent-portrait') !== isTransparent) {
        tab.classList.toggle('is-transparent-portrait', isTransparent);
      }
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
    resolveHeroineFaceDir,
    resolveHeroineFaceUrl,
    getHeroineThemeColor,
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
