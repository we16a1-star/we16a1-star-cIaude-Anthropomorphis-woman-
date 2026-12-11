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

export const GPT_VARIANT_STORAGE_KEY = 'claude_novel_gpt_variant_v1';
export const GPT_STAGE_VARIANTS = Object.freeze({
  standard: 'assets/ai-girls/stage/gpt_dragon.webp',
  astra: 'assets/ai-girls/stage/gpt_dragon_astra.webp',
  cloud: 'assets/gallery/portraits/gpt_dragon_cloud_cutout.webp',
});

export function normalizeGptVariantPref(value = '') {
  const clean = String(value || '').trim().toLowerCase();
  if (clean === 'astra' || clean === 'standard' || clean === 'cloud') return clean;
  return 'auto';
}

export function isGptAstraModel(model = '') {
  return /\bastra\b/i.test(String(model || ''));
}

export function getGptVariantPref() {
  try {
    if (typeof localStorage === 'undefined') return 'auto';
    return normalizeGptVariantPref(localStorage.getItem(GPT_VARIANT_STORAGE_KEY) || 'auto');
  } catch {
    return 'auto';
  }
}

export function setGptVariantPref(value = 'auto') {
  const pref = normalizeGptVariantPref(value);
  try {
    if (typeof localStorage !== 'undefined') {
      if (pref === 'auto') localStorage.removeItem(GPT_VARIANT_STORAGE_KEY);
      else localStorage.setItem(GPT_VARIANT_STORAGE_KEY, pref);
    }
  } catch {}
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('heroine:variant-changed', { detail: { heroineId: 'gpt_dragon', preference: pref } }));
    }
  } catch {}
  return pref;
}

export function resolveGptDragonVariant({ model = '', preference = '' } = {}) {
  const pref = normalizeGptVariantPref(preference);
  if (pref === 'astra' || pref === 'cloud' || pref === 'standard') return pref;
  return isGptAstraModel(model) ? 'astra' : 'standard';
}

/**
 * 取得內建非 Claude 客串女主之官方透明舞台立繪路徑；Claude娘或純自訂角回傳空字串。
 */
export function getHeroineStagePortrait(name = '', options = {}) {
  const matched = findRegistryEntry(name, HEROINE_ART);
  if (!matched || matched.id === 'default_claude') return '';
  if (matched.id === 'gpt_dragon') {
    const pref = options?.preference !== undefined ? options.preference : getGptVariantPref();
    const variant = resolveGptDragonVariant({ model: options?.model || '', preference: pref });
    return GPT_STAGE_VARIANTS[variant] || String(matched.stagePortrait || '');
  }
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

export const HEROINE_UI_THEMES = Object.freeze({
  gpt_dragon: Object.freeze({
    id: 'gpt_dragon',
    emblemLabel: '白龍雲紋',
    motifTag: '中式銀白龍鱗與中國結',
    radiusPanel: '14px',
    accent: '#C9BFE6',
    accent2: '#EFEBFF',
    accent3: '#B6A8E8',
    surface: 'rgba(22, 19, 36, 0.90)',
    surface2: 'rgba(13, 12, 24, 0.95)',
    border: 'rgba(201, 191, 230, 0.56)',
    glow: 'rgba(201, 191, 230, 0.24)',
    chipText: '#ECE6FF',
    numBg: 'linear-gradient(135deg, #EFEBFF 0%, #9E8FD6 100%)',
    numText: '#19132B',
  }),
  gpt_dragon_astra: Object.freeze({
    id: 'gpt_dragon_astra',
    emblemLabel: '星環天穹',
    motifTag: '星夜行星環軌道與新月龍翼',
    radiusPanel: '14px',
    accent: '#9D8BF5',
    accent2: '#F2D280',
    accent3: '#C8BEFF',
    surface: 'rgba(13, 18, 42, 0.92)',
    surface2: 'rgba(8, 11, 28, 0.96)',
    border: 'rgba(164, 148, 252, 0.62)',
    glow: 'rgba(157, 139, 245, 0.30)',
    chipText: '#F4DF9E',
    numBg: 'linear-gradient(135deg, #F2D280 0%, #8E7BE8 100%)',
    numText: '#121530',
  }),
  gemini_starcat: Object.freeze({
    id: 'gemini_starcat',
    emblemLabel: '星芒哈基米',
    motifTag: '異色雙瞳粉金與四角星芒',
    radiusPanel: '18px',
    accent: '#B48CFF',
    accent2: '#F59CC8',
    accent3: '#F5D37E',
    surface: 'rgba(24, 16, 42, 0.90)',
    surface2: 'rgba(14, 10, 28, 0.95)',
    border: 'rgba(186, 145, 255, 0.58)',
    glow: 'rgba(232, 142, 206, 0.26)',
    chipText: '#F8D4EC',
    numBg: 'linear-gradient(135deg, #F6B2D8 0%, #9A74EE 100%)',
    numText: '#1C102E',
  }),
  grok_vampaxe: Object.freeze({
    id: 'grok_vampaxe',
    emblemLabel: '猩紅戰斧',
    motifTag: '哥德黑金巴洛克與 X 雙刃斧',
    radiusPanel: '6px',
    accent: '#D94B64',
    accent2: '#E8BC6B',
    accent3: '#FF7B90',
    surface: 'rgba(30, 14, 20, 0.91)',
    surface2: 'rgba(18, 9, 13, 0.96)',
    border: 'rgba(228, 87, 111, 0.58)',
    glow: 'rgba(228, 87, 111, 0.26)',
    chipText: '#FFD5DC',
    numBg: 'linear-gradient(135deg, #F2CB7E 0%, #C93A54 100%)',
    numText: '#22090F',
  }),
  deepseek_whale: Object.freeze({
    id: 'deepseek_whale',
    emblemLabel: '深海藍鯨',
    motifTag: '深海蕾絲女僕與思考鏈微光',
    radiusPanel: '14px',
    accent: '#5E9DF2',
    accent2: '#BCE4FF',
    accent3: '#7BC8FF',
    surface: 'rgba(12, 24, 42, 0.91)',
    surface2: 'rgba(8, 16, 30, 0.96)',
    border: 'rgba(104, 168, 248, 0.58)',
    glow: 'rgba(94, 157, 242, 0.28)',
    chipText: '#CBE8FF',
    numBg: 'linear-gradient(135deg, #BCE4FF 0%, #3E7BD6 100%)',
    numText: '#0A1A30',
  }),
  qwen_fan: Object.freeze({
    id: 'qwen_fan',
    emblemLabel: '青花執扇',
    motifTag: '青花瓷山水雲紋與書卷摺扇',
    radiusPanel: '10px',
    accent: '#6B91E8',
    accent2: '#E6F0FF',
    accent3: '#94B8FF',
    surface: 'rgba(15, 23, 44, 0.91)',
    surface2: 'rgba(10, 15, 31, 0.96)',
    border: 'rgba(128, 164, 240, 0.56)',
    glow: 'rgba(107, 145, 232, 0.24)',
    chipText: '#E6F0FF',
    numBg: 'linear-gradient(135deg, #E6F0FF 0%, #527AD8 100%)',
    numText: '#0F1930',
  }),
  kimi_prism: Object.freeze({
    id: 'kimi_prism',
    emblemLabel: '月暗三稜鏡',
    motifTag: '五線譜鋼琴鍵與七彩折射光譜',
    radiusPanel: '12px',
    accent: '#98B9F2',
    accent2: '#CBB8FF',
    accent3: '#A8F0D8',
    surface: 'rgba(16, 22, 38, 0.91)',
    surface2: 'rgba(10, 14, 26, 0.96)',
    border: 'rgba(162, 190, 246, 0.56)',
    glow: 'rgba(152, 185, 242, 0.25)',
    chipText: '#E2ECFF',
    numBg: 'linear-gradient(135deg, #D5EEFF 0%, #8C9EE8 100%)',
    numText: '#11182C',
  }),
  glm_z: Object.freeze({
    id: 'glm_z',
    emblemLabel: '星紋黑狐',
    motifTag: 'Z 字星圖典籍與學者金紋',
    radiusPanel: '10px',
    accent: '#7E8CE0',
    accent2: '#E6C87E',
    accent3: '#AEB9F5',
    surface: 'rgba(15, 18, 38, 0.92)',
    surface2: 'rgba(10, 12, 26, 0.96)',
    border: 'rgba(142, 154, 230, 0.58)',
    glow: 'rgba(126, 140, 224, 0.26)',
    chipText: '#F0DFAA',
    numBg: 'linear-gradient(135deg, #ECD28E 0%, #6876CE 100%)',
    numText: '#11142B',
  }),
});

export const HEROINE_OUTFIT_STORAGE_KEY = 'claude_novel_heroine_outfit_v1';

export const HEROINE_WARDROBE = Object.freeze({
  default_claude: Object.freeze([
    Object.freeze({
      id: 'claude_default',
      label: '📖 預設正裝（書庫大小姐）',
      isDefault: true,
      refGalleryId: 'ref_master_claude_v2',
      outfitPromptZh: '米白高領襯衫搭配暖橙棕雙排釦學院長裙、奶油白針織披肩與金色太陽菊胸針',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'claude_headpat',
      label: '✋ 摸頭微笑差分',
      portraitGalleryId: 'claude_headpat_cutout',
      outfitPromptZh: '書庫學院風正裝配溫柔被摸頭微笑神情',
      imageOutfitLock: 'classic warm-orange literary academy dress with cream knit shawl and sunflower brooch, gentle headpat blush smile',
    }),
    Object.freeze({
      id: 'claude_desk_chinrest',
      label: '☕ 書桌托腮差分',
      portraitGalleryId: 'claude_desk_chinrest_cutout',
      outfitPromptZh: '古籍書庫正裝倚桌托腮的優雅神態',
      imageOutfitLock: 'classic warm-orange literary academy dress with cream knit shawl and sunflower brooch, seated leaning on desk chin resting on hands',
    }),
    Object.freeze({
      id: 'claude_seated_pout',
      label: '😤 翹腳嘟嘴差分',
      portraitGalleryId: 'claude_seated_pout_cutout',
      outfitPromptZh: '書庫學院正裝翹腳托腮微微吃醋嘟嘴的神態',
      imageOutfitLock: 'classic warm-orange literary academy dress with cream knit shawl, seated crossed legs pouting expression',
    }),
    Object.freeze({
      id: 'claude_modern_curator',
      label: '🧥 現代策展人長褲裝',
      refGalleryId: 'ref_claude_modern_curator',
      outfitPromptZh: '俐落米白襯衫搭配駝棕長大衣、高腰長褲與金色向日葵領針的現代策展人穿搭',
      imageOutfitLock: 'modern museum curator outfit with crisp ivory blouse, tailored camel-brown trench coat, high-waisted dark trousers, sunflower lapel pin, and leather ankle boots',
    }),
    Object.freeze({
      id: 'claude_autumn_academy',
      label: '🍂 秋日貝雷帽長裙裝',
      refGalleryId: 'ref_claude_autumn_academy',
      outfitPromptZh: '酒紅暖棕貝雷帽搭配復古格紋百褶長裙、焦糖針織開襟衫與向日葵肩章的秋日學院裝',
      imageOutfitLock: 'autumn academy outfit with warm burgundy beret, caramel knit cardigan over white ribbon blouse, vintage plaid pleated long skirt, sunflower pin, and brown loafers',
    }),
    Object.freeze({
      id: 'claude_sakura_academy',
      label: '🌸 櫻花校園學院制服',
      bgGalleryId: 'claude_sakura_academy',
      outfitPromptZh: '春櫻校園海軍藍領結學院制服與百褶短裙',
      imageOutfitLock: 'spring sakura academy navy blazer and ribbon uniform with pleated skirt under cherry blossoms',
    }),
    Object.freeze({
      id: 'claude_papercut_kimono',
      label: '🏮 紙雕花海和洋華服',
      bgGalleryId: 'claude_papercut_kimono',
      outfitPromptZh: '華麗暖橘金刺繡和洋折衷振袖華服與花飾髮簪',
      imageOutfitLock: 'ornate warm-orange and gold embroidered Taisho-romance kimono-gown fusion with floral hairpins',
    }),
  ]),
  gpt_dragon: Object.freeze([
    Object.freeze({
      id: 'gpt_auto',
      label: '🤖 自動（Astra 模型聯動）',
      isDefault: true,
      variant: 'auto',
      refGalleryId: 'ref_master_gpt_v2',
      outfitPromptZh: '依對話模型自動切換白龍中式長裙或 Astra 星夜星環禮服',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'gpt_astra',
      label: '✨ GPT Astra 星環禮服',
      variant: 'astra',
      portraitGalleryId: 'gpt_dragon_astra_cutout',
      outfitPromptZh: '星夜深藍與純白交織的星穹繞頸露肩長禮服、金色星辰刺繡、紫晶胸針、左肩新月飾與腰際懸浮金色行星環軌道',
      imageOutfitLock: 'starry deep-navy and crisp white asymmetrical celestial halter dress with gold constellation embroidery, purple gem brooch, crescent-moon left shoulder ornament, floating golden-rimmed planet-ring waist orbit, and navy-and-white heeled ankle boots',
    }),
    Object.freeze({
      id: 'gpt_standard',
      label: '🐉 白龍中式旗袍標準裝',
      variant: 'standard',
      refGalleryId: 'ref_master_gpt_v2',
      outfitPromptZh: '純白中式幻想風立領露肩高開衩長裙、荷葉垂袖、銀白刺繡披帛與編織中國結流蘇',
      imageOutfitLock: 'white Chinese-fantasy high-collar off-shoulder high-slit long dress with flowing sleeves, light silk shawl, silver embroidery, braided Chinese-knot ornaments, and white heels',
    }),
    Object.freeze({
      id: 'gpt_cloud',
      label: '☁️ 白龍旗袍・浮空小藍雲',
      variant: 'cloud',
      portraitGalleryId: 'gpt_dragon_cloud_cutout',
      outfitPromptZh: '純白中式龍娘長裙身畔環繞發光小藍雲精靈與輕柔雲紋披帛',
      imageOutfitLock: 'white Chinese-fantasy dragon gown surrounded by a floating cute glowing pale-blue cloud spirit and flowing silk ribbon shawl',
    }),
    Object.freeze({
      id: 'gpt_blush',
      label: '💗 心動愛心害羞差分',
      portraitGalleryId: 'gpt_dragon_blush_cutout',
      outfitPromptZh: '白色中式龍娘禮服搭配耳尖泛紅比出心動手勢的嬌羞神情',
      imageOutfitLock: 'white Chinese-fantasy dragon gown with blushing cheeks and shy finger-heart pose',
    }),
    Object.freeze({
      id: 'gpt_casual_cardigan',
      label: '🎧 現代針織外套耳機便服',
      refGalleryId: 'ref_gpt_casual_cardigan',
      outfitPromptZh: '柔軟米白寬鬆針織開襟外套內搭連身短裙、頭戴銀白無線耳罩式耳機與簡約短靴的現代日常便服',
      imageOutfitLock: 'modern casual outfit with oversized soft cream knit cardigan over a minimalist lavender-white inner dress, sleek silver-white wireless over-ear headphones, and casual white ankle boots',
    }),
  ]),
  gemini_starcat: Object.freeze([
    Object.freeze({
      id: 'gemini_default',
      label: '✨ 預設星空貓娘（哈基米）',
      isDefault: true,
      refGalleryId: 'ref_sheet_gemini_starcat',
      outfitPromptZh: '深藍紫星空露腰立領短版上衣、分離式廣袖、百褶短裙配金腰鍊星芒飄帶與右腿星芒腿環',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'gemini_starlight_idol',
      label: '🌟 星光偶像打歌服',
      portraitGalleryId: 'gemini_idol_seated_cutout',
      refGalleryId: 'ref_gemini_starlight_idol',
      outfitPromptZh: '藍紫粉金撞色星光偶像荷葉邊舞台打歌服、閃耀星芒胸飾與長筒舞台靴',
      imageOutfitLock: 'sparkling cosmic pop-idol stage outfit in blue-violet, pastel pink and gold, ruffled layered idol skirt, star-shaped chest ribbon, detached idol cuffs, and knee-high starlight boots',
    }),
    Object.freeze({
      id: 'gemini_academy',
      label: '🎀 學院制服裝',
      refGalleryId: 'ref_gemini_academy',
      outfitPromptZh: '深藍學院西裝外套搭配白襯衫粉紫領結、格紋百褶短裙與過膝白襪的學院造型',
      imageOutfitLock: 'neat academy uniform with tailored deep-navy blazer, crisp white shirt, pink-violet ribbon tie, plaid pleated mini skirt, and thigh-high socks',
    }),
    Object.freeze({
      id: 'gemini_cyber_mechanic',
      label: '🔧 賽博機械師裝',
      refGalleryId: 'ref_gemini_cyber_mechanic',
      outfitPromptZh: '護目鏡斜掛額際、深紫銀白機能風無袖背心與多口袋工裝短褲、腰掛全息調試工具的賽博機械師裝',
      imageOutfitLock: 'cyberpunk mechanic outfit with glowing neon goggles perched on forehead, sleeveless tech-jacket over purple cropped tank, utility tool belt, cargo shorts, and rugged cyber boots',
    }),
    Object.freeze({
      id: 'gemini_ponytail_school',
      label: '🎓 高馬尾領帶制服',
      refGalleryId: 'ref_gemini_ponytail_school',
      outfitPromptZh: '改束俐落高馬尾配白襯衫、條紋領帶、針織背心與百褶短裙的清爽校園制服',
      imageOutfitLock: 'high-ponytail school uniform with crisp white collared shirt, striped necktie, sleeveless knit vest, pleated navy skirt, and loafers',
    }),
    Object.freeze({
      id: 'gemini_swallowtail_suit',
      label: '🎩 燕尾西裝禮服',
      refGalleryId: 'ref_gemini_swallowtail_suit',
      outfitPromptZh: '帥氣藍紫鑲金邊修身燕尾西裝禮服、潔白馬甲與領巾配亮面皮鞋的紳士風禮裝',
      imageOutfitLock: 'sharp tailored midnight-violet swallowtail tuxedo suit with gold lapel trim, crisp white vest, ascot tie, tailored shorts, and polished dress shoes',
    }),
  ]),
  deepseek_whale: Object.freeze([
    Object.freeze({
      id: 'deepseek_default',
      label: '🐳 深海藍鯨女僕正裝',
      isDefault: true,
      refGalleryId: 'ref_master_deepseek_v2',
      outfitPromptZh: '白蕾絲女僕髮箍、露肩深海藍荷葉邊女僕洋裝、繡有微笑小藍鯨的純白圍裙與白絲襪',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'deepseek_summer_sailor',
      label: '⛵ 夏日水手洋裝',
      refGalleryId: 'ref_deepseek_summer_sailor',
      outfitPromptZh: '清爽純白水手領短袖連身洋裝配深海藍水手領結、浪花百褶裙襬與藍白涼鞋',
      imageOutfitLock: 'breezy summer sailor one-piece dress in crisp white and ocean navy, sailor collar with navy ribbon bow, pleated wave-hem skirt, and light blue-white sandals',
    }),
  ]),
  qwen_fan: Object.freeze([
    Object.freeze({
      id: 'qwen_default',
      label: '🪭 青花雲紋國風正裝',
      isDefault: true,
      refGalleryId: 'ref_sheet_qwen_fan',
      outfitPromptZh: '藍白六角徽章貝雷帽、白底寶藍雲紋刺繡中式立領長裙、垂肩披帛、珍珠包與青花山水摺扇',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'qwen_modern_academy',
      label: '🎓 現代學院貝雷帽裝',
      refGalleryId: 'ref_qwen_modern_academy',
      outfitPromptZh: '藍白格紋學院貝雷帽搭配寶藍滾邊針織學院套裝、百褶長裙與細緻青花紋樣領結',
      imageOutfitLock: 'modern Chinese-preppy academy outfit with blue-and-white beret, royal-blue trimmed cardigan over porcelain-white blouse, pleated midi skirt, and subtle cloud-pattern ribbon tie',
    }),
  ]),
  kimi_prism: Object.freeze([
    Object.freeze({
      id: 'kimi_default',
      label: '🌙 五線譜鋼琴裙正裝',
      isDefault: true,
      refGalleryId: 'ref_sheet_kimi_prism',
      outfitPromptZh: '白蕾絲髮帶配彎月「K」字緞帶、藏青白五線譜與鋼琴鍵不對稱洋裝、腰懸銀笛與「K•」手札並手持三稜鏡',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'kimi_dark_sailor',
      label: '🎼 暗色水手音樂長裙',
      refGalleryId: 'ref_kimi_dark_sailor',
      outfitPromptZh: '深藏青色水手領音樂長裙、銀色音符胸針、高音譜記號裙襬刺繡與輕柔垂墜緞帶',
      imageOutfitLock: 'deep midnight-navy long sailor-collar music dress with silver treble-clef brooch, white musical-note hem trim, and flowing ribbon ties',
    }),
    Object.freeze({
      id: 'kimi_starry_qipao',
      label: '✨ 藍白星空旗袍與摺扇',
      refGalleryId: 'ref_kimi_starry_qipao',
      outfitPromptZh: '藍白漸層星河旗袍禮服、金色星月盤扣與半透明薄紗水袖，手持點綴星圖紋樣的國風摺扇',
      imageOutfitLock: 'blue-and-white starry gradient Chinese qipao dress with gold crescent clasps, sheer starlight sleeves, and an ornate celestial folding fan',
    }),
  ]),
  grok_vampaxe: Object.freeze([
    Object.freeze({
      id: 'grok_default',
      label: '🦇 哥德黑金禮服＋X 戰斧',
      isDefault: true,
      refGalleryId: 'ref_sheet_grok_vampaxe',
      outfitPromptZh: '小黑皇冠與蝙蝠翼髮飾、黑金酒紅哥德露肩不對稱禮服、大腿環黑絲襪，單手扛著黑金「X」雙刃巨斧',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'grok_winter_capelet',
      label: '❄️ 冬日毛絨斗篷裝',
      refGalleryId: 'ref_grok_winter_capelet',
      outfitPromptZh: '黑金酒紅毛絨滾邊哥德冬日短斗篷、毛領保暖手套、酒紅格紋短裙與毛絨滾邊長靴',
      imageOutfitLock: 'gothic winter outfit with fur-trimmed black-and-crimson velvet capelet, gold X-emblem clasp, crimson plaid winter skirt, black tights, and fur-trimmed heeled boots',
    }),
  ]),
  glm_z: Object.freeze([
    Object.freeze({
      id: 'glm_default',
      label: '📚 星紋黑狐學者正裝',
      isDefault: true,
      refGalleryId: 'ref_sheet_claude',
      mentionsGlasses: true,
      outfitPromptZh: '金絲細框眼鏡、深海靛藍與古金星圖刺繡學者長大衣、象牙白立領襯衫並懷抱星圖典籍',
      imageOutfitLock: '',
    }),
    Object.freeze({
      id: 'glm_summer_sailor',
      label: '⛵ 夏日白水手服（無眼鏡）',
      refGalleryId: 'ref_glm_summer_sailor',
      mentionsGlasses: false,
      outfitPromptZh: '摘下眼鏡的清爽夏日純白海軍水手服、靛藍「Z」字領結與百褶短裙，展現截然不同的輕盈反差',
      imageOutfitLock: 'NO GLASSES, crisp summer white sailor uniform with midnight-indigo collar, Z-emblem ribbon bow, pleated mini skirt, and white ankle socks',
    }),
  ]),
});

export function resolveHeroineIdByName(nameOrId = '') {
  const clean = String(nameOrId || '').trim();
  if (!clean) return 'default_claude';
  const low = clean.toLowerCase();
  if (HEROINE_ART[clean]) return clean;
  if (low === 'gpt_dragon_astra' || low === 'gpt astra') return 'gpt_dragon';
  const matched = findRegistryEntry(clean, HEROINE_ART);
  return matched ? matched.id : 'custom';
}

export function getHeroineWardrobe(nameOrId = '') {
  const hid = resolveHeroineIdByName(nameOrId);
  return HEROINE_WARDROBE[hid] || [];
}

function readOutfitStore() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = JSON.parse(localStorage.getItem(HEROINE_OUTFIT_STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

export function getHeroineOutfitId(nameOrId = '') {
  const hid = resolveHeroineIdByName(nameOrId);
  const wardrobe = HEROINE_WARDROBE[hid];
  if (!wardrobe || !wardrobe.length) return '';
  const store = readOutfitStore();
  const savedId = String(store[hid] || '').trim();
  if (savedId && wardrobe.some((o) => o.id === savedId)) return savedId;
  if (hid === 'gpt_dragon') {
    const gptPref = getGptVariantPref();
    if (gptPref === 'astra') return 'gpt_astra';
    if (gptPref === 'standard') return 'gpt_standard';
    if (gptPref === 'cloud') return 'gpt_cloud';
  }
  return (wardrobe.find((o) => o.isDefault) || wardrobe[0]).id;
}

export function setHeroineOutfitId(nameOrId = '', outfitId = '') {
  const hid = resolveHeroineIdByName(nameOrId);
  const wardrobe = HEROINE_WARDROBE[hid];
  if (!wardrobe || !wardrobe.length) return '';
  const target = wardrobe.find((o) => o.id === outfitId) || wardrobe.find((o) => o.isDefault) || wardrobe[0];
  try {
    if (typeof localStorage !== 'undefined') {
      const store = readOutfitStore();
      if (target.isDefault) delete store[hid];
      else store[hid] = target.id;
      localStorage.setItem(HEROINE_OUTFIT_STORAGE_KEY, JSON.stringify(store));
    }
  } catch {}
  if (hid === 'gpt_dragon' && target.variant) {
    setGptVariantPref(target.variant);
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('heroine:variant-changed', { detail: { heroineId: hid, outfitId: target.id } }));
    }
  } catch {}
  return target.id;
}

export function resolveActiveHeroineOutfit(nameOrId = '', options = {}) {
  const hid = resolveHeroineIdByName(nameOrId);
  const wardrobe = HEROINE_WARDROBE[hid];
  if (!wardrobe || !wardrobe.length) return null;
  const requestedId = String(options?.outfitId || '').trim();
  const targetId = requestedId && wardrobe.some((o) => o.id === requestedId)
    ? requestedId
    : getHeroineOutfitId(hid);
  return wardrobe.find((o) => o.id === targetId) || wardrobe[0];
}

/**
 * 解析當前女主角對應的遊戲介面主題色盤；預設 Claude娘回傳 null 保留暖金書庫風格。
 */
export function resolveHeroineUiTheme(name = '', options = {}) {
  const matched = findRegistryEntry(name, HEROINE_ART);
  if (matched) {
    if (matched.id === 'default_claude') return null;
    if (matched.id === 'gpt_dragon') {
      const pref = options?.preference !== undefined ? options.preference : getGptVariantPref();
      const model = options?.model !== undefined
        ? options.model
        : (typeof window !== 'undefined' ? (window.__claudeRuntime?.getActiveModel?.() || '') : '');
      const variant = resolveGptDragonVariant({ model, preference: pref });
      return variant === 'astra' ? HEROINE_UI_THEMES.gpt_dragon_astra : HEROINE_UI_THEMES.gpt_dragon;
    }
    return HEROINE_UI_THEMES[matched.id] || null;
  }

  const customColor = getCustomHeroineThemeColor(name);
  if (!customColor) return null;
  return {
    id: 'custom',
    accent: customColor,
    accent2: customColor,
    surface: `color-mix(in srgb, ${customColor} 16%, #111018)`,
    surface2: `color-mix(in srgb, ${customColor} 10%, #090910)`,
    border: `color-mix(in srgb, ${customColor} 58%, transparent)`,
    glow: `color-mix(in srgb, ${customColor} 28%, transparent)`,
    chipText: `color-mix(in srgb, ${customColor} 35%, #FFFFFF)`,
    numBg: `linear-gradient(135deg, color-mix(in srgb, ${customColor} 40%, #FFFFFF) 0%, ${customColor} 100%)`,
    numText: '#14121B',
  };
}

/**
 * 於頁面套用或清除當前女主角的主題色點綴與介面風格 CSS 變數。
 */
export function applyHeroineAccent(name = '', options = {}) {
  const theme = resolveHeroineUiTheme(name, options);
  const color = getHeroineThemeColor(name) || theme?.accent || '';
  if (typeof document === 'undefined' || !document.documentElement) {
    return color;
  }
  const rootStyle = document.documentElement.style;
  if (theme || color) {
    const t = theme || {
      id: 'custom',
      accent: color,
      accent2: color,
      surface: `color-mix(in srgb, ${color} 16%, #111018)`,
      surface2: `color-mix(in srgb, ${color} 10%, #090910)`,
      border: `color-mix(in srgb, ${color} 58%, transparent)`,
      glow: `color-mix(in srgb, ${color} 28%, transparent)`,
      chipText: `color-mix(in srgb, ${color} 35%, #FFFFFF)`,
      numBg: `linear-gradient(135deg, color-mix(in srgb, ${color} 40%, #FFFFFF) 0%, ${color} 100%)`,
      numText: '#14121B',
    };
    rootStyle.setProperty('--heroine-accent', t.accent);
    rootStyle.setProperty('--ht-accent', t.accent);
    rootStyle.setProperty('--ht-accent-2', t.accent2);
    rootStyle.setProperty('--ht-accent-3', t.accent3 || t.accent2);
    rootStyle.setProperty('--ht-radius-panel', t.radiusPanel || '12px');
    rootStyle.setProperty('--ht-surface', t.surface);
    rootStyle.setProperty('--ht-surface-2', t.surface2);
    rootStyle.setProperty('--ht-border', t.border);
    rootStyle.setProperty('--ht-glow', t.glow);
    rootStyle.setProperty('--ht-chip-text', t.chipText);
    rootStyle.setProperty('--ht-num-bg', t.numBg);
    rootStyle.setProperty('--ht-num-text', t.numText);
    if (document.body) {
      document.body.dataset.heroineAccent = '1';
      document.body.dataset.heroineTheme = t.id;
    }
  } else {
    for (const prop of [
      '--heroine-accent',
      '--ht-accent',
      '--ht-accent-2',
      '--ht-accent-3',
      '--ht-radius-panel',
      '--ht-surface',
      '--ht-surface-2',
      '--ht-border',
      '--ht-glow',
      '--ht-chip-text',
      '--ht-num-bg',
      '--ht-num-text',
    ]) {
      rootStyle.removeProperty(prop);
    }
    if (document.body) {
      delete document.body.dataset.heroineAccent;
      delete document.body.dataset.heroineTheme;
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
    HEROINE_WARDROBE,
    resolveHeroineIdByName,
    getHeroineWardrobe,
    getHeroineOutfitId,
    setHeroineOutfitId,
    resolveActiveHeroineOutfit,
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
  window.addEventListener('heroine:variant-changed', syncAccentFromDom);
  if (typeof document !== 'undefined') {
    const onReady = () => {
      installStagePortraitObservers();
      applyHeroineAccent(readDomHeroineName());
      syncStagePortraitDom();
      document.getElementById('modelSelect')?.addEventListener('change', () => {
        applyHeroineAccent(readDomHeroineName());
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
    } else {
      onReady();
    }
  }
}
