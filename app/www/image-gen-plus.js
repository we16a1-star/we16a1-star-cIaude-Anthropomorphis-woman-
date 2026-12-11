// API 圖片生成增強模組：支援多女主切換連動（預設 Claude娘＋Grok娘等 AI 娘＋自建卡）、
// 可選參考立繪多模態一致性鎖定、免金鑰 Pollinations、NovelAI、人物／純背景模式、負向提示詞與 8 格紀錄列。
// 獨立於 app.bundle.js / app.js / image-gen.js，保留既有測試與匯出介面 100% 相容。

import { buildEnhancedImagePrompt, dataUrlToImageFile } from './image-gen.js';
import { getGptVariantPref, getHeroineOutfitId, resolveActiveHeroineOutfit, resolveGptDragonVariant } from './heroine-art.js';

export const STORAGE_KEY_IMAGE_GEN_PLUS = 'claude_novel_image_gen_plus_v1';
export const STORAGE_KEY_IMAGE_HISTORY = 'claude_novel_image_gen_history_v1';
const GALLERY_PORTRAIT_STORAGE_KEY = 'claude_novel_gallery_portrait_v1';

export const DEFAULT_NEGATIVE_PROMPT =
  'nsfw, blurry, lowres, watermark, signature, extra fingers, deformed hands, glasses, spectacles, split screen, collage, duplicate character';

export const EXTRA_IMAGE_PROVIDERS = Object.freeze([
  {
    id: 'pollinations',
    label: 'Pollinations（免費 Flux / 免金鑰）',
    defaultModel: 'flux',
    hint: '免 API Key 直接生成，適合快速測試背景與場景靈感（約 5–15 秒）。',
  },
  {
    id: 'novelai',
    label: 'NovelAI（Diffusion V5 / 支援中轉站）',
    defaultModel: 'nai-diffusion-5-curated',
    hint: '支援官方 NOVELAI_API_KEY 或填入相容中轉站網址，支援 V5 角色參考圖與日系 CG。',
  },
]);

export const IMAGE_MODEL_PRESETS = {
  gemini: [
    { id: 'gemini-nano-banana-3', label: 'Nano Banana 3（最新旗艦）' },
    { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1（穩定主力・多圖參考）' },
    { id: 'gemini-3-pro-image', label: 'Nano Banana Pro（高階構圖）' },
    { id: 'gemini-3.1-flash-lite-image', label: 'Nano Banana 2 Lite（輕量極速）' },
    { id: 'gemini-3.1-flash-image', label: 'Gemini 3.1 Flash Image（相容保留）' },
  ],
  openai: [
    { id: 'gpt-image-2.6-flare', label: 'GPT-Image 2.6 Flare（快速）' },
    { id: 'gpt-image-2.6-sunburst', label: 'GPT-Image 2.6 Sunburst（精細）' },
    { id: 'gpt-image-2', label: 'GPT-Image 2' },
    { id: 'gpt-image-1', label: 'GPT-Image 1' },
  ],
  novelai: [
    { id: 'nai-diffusion-5-curated', label: 'NovelAI Diffusion V5 Curated（推薦）' },
    { id: 'nai-diffusion-5-full', label: 'NovelAI Diffusion V5 Full' },
    { id: 'nai-diffusion-5-full-medium', label: 'NovelAI Diffusion V5 Full Medium' },
    { id: 'nai-diffusion-4-5-curated', label: 'NovelAI Diffusion V4.5 Curated' },
    { id: 'nai-diffusion-4-5-full', label: 'NovelAI Diffusion V4.5 Full' },
  ],
  pollinations: [
    { id: 'flux', label: 'Flux（標準免費）' },
    { id: 'flux-anime', label: 'Flux Anime（日系動漫）' },
    { id: 'flux-realism', label: 'Flux Realism（寫實光影）' },
    { id: 'gptimage', label: 'GPTImage（Pollinations）' },
    { id: 'turbo', label: 'Turbo（極速）' },
    { id: 'kontext', label: 'Kontext（一致性）' },
  ],
  compatible: [
    { id: 'flux', label: 'Flux（相容端點預設）' },
  ],
};

export const EXTRA_IMAGE_SIZES = Object.freeze([
  { id: '1536x864', label: '16:9 寬螢幕舞台（1536×864）' },
]);

export const HEROINE_DESIGN_LOCKS = Object.freeze([
  {
    id: 'default_claude',
    name: 'Claude娘',
    aliases: Object.freeze(['Claude娘', '克勞德', 'Claude-chan', 'Claude']),
    isDefault: true,
    shortTag: '奶油白披肩＋太陽菊頭飾＋無眼鏡',
    avatarPath: 'assets/ai-girls/claude-sunflower.jpg',
    designLock: '',
  },
  {
    id: 'grok_vampaxe',
    name: 'Grok娘',
    aliases: Object.freeze(['Grok娘', 'Grok']),
    isDefault: false,
    shortTag: '金髮雙馬尾＋哥德黑金禮服＋巨型 X 戰斧',
    avatarPath: 'assets/ai-girls/grok-vampaxe.jpg',
    designLock:
      'Refined Japanese visual-novel anime illustration with crisp delicate lineart and luminous soft cel shading. ' +
      'Character Grok-chan (adult gothic vampire heroine, cheeky playful fang smirk): ' +
      'voluminous golden-blonde wavy long twin-tails with top ahoge, tiny black-and-gold slashed-ring crown, ' +
      'black silk ribbon bows and left black bat-wing hairclip, vivid cobalt-blue eyes, pointed elf ears, single cute canine fang, NO GLASSES, ' +
      'off-shoulder black-and-gold asymmetric gothic gown with deep crimson inner lining, gold baroque embroidery and slashed-ring chain ornaments, ' +
      'black thigh garter with gold emblem, sheer dark stockings, black-and-gold heeled shoes, ' +
      'holding an oversized black-and-gold double-headed battle axe featuring a bold "X" emblem.',
  },
  {
    id: 'gpt_dragon',
    name: 'GPT娘',
    aliases: Object.freeze(['GPT娘', 'ChatGPT娘', 'GPT']),
    isDefault: false,
    shortTag: '銀白淡紫長髮＋象牙白龍角翼尾＋白色中式長裙',
    avatarPath: 'assets/ai-girls/gpt-dragon.jpg',
    designLock:
      'Refined Japanese visual-novel anime illustration with ultra-fine delicate lineart and luminous soft watercolor-cel shading. ' +
      'Character GPT-chan (adult cool-elegant dragon maiden): ' +
      'waist-length silky silver-white wavy hair with subtle pale lavender-gray gradient and ahoge, narrow cool pale-violet eyes, serene slightly sleepy poised expression, NO GLASSES, ' +
      'curved ivory-white segmented dragon horns, pointed elf ears with silver Chinese-knot tassel earrings, ' +
      'large translucent pale-lavender-white dragon wings and slender silver-white scaled dragon tail, ' +
      'white Chinese-fantasy high-collar off-shoulder high-slit long dress with flowing sleeves, light silk shawl, silver embroidery, braided Chinese-knot ornaments, and white heels.',
  },
  {
    id: 'deepseek_whale',
    name: 'DeepSeek娘',
    aliases: Object.freeze(['DeepSeek娘', 'DeepSeek']),
    isDefault: false,
    shortTag: '海藍長髮＋深海藍鯨尾＋小藍鯨白圍裙女僕裝',
    avatarPath: 'assets/ai-girls/deepseek-whale.jpg',
    designLock:
      'Refined Japanese visual-novel anime illustration with crisp lineart and luminous soft cel shading. ' +
      'Character DeepSeek-chan (adult friendly earnest whale-maid heroine): ' +
      'sea-blue long wavy hair with top ahoge, white lace maid headband, deep-blue whale ear-fins and sleek deep-ocean-blue whale tail, bright sapphire eyes, NO GLASSES, ' +
      'off-shoulder deep-navy long-sleeve ruffled maid dress, crisp white apron embroidered with a cute smiling little blue whale emblem and star trim, ' +
      'white thigh-high stockings and dark-blue Mary Jane shoes.',
  },
  {
    id: 'gemini_starcat',
    name: 'Gemini娘',
    aliases: Object.freeze(['Gemini娘', 'Gemini']),
    isDefault: false,
    shortTag: '藍紫粉漸層異色瞳貓娘＋四角星星空短裙',
    avatarPath: 'assets/ai-girls/gemini-starcat.jpg',
    designLock:
      'Refined Japanese visual-novel anime illustration with crisp lineart and luminous starry cel shading. ' +
      'Character Gemini-chan (adult lively cosmic catgirl heroine): ' +
      'blue-violet fading to soft pastel-pink wavy long hair, small side hair buns with ahoge and a four-pointed star hairclip on the left, ' +
      'fluffy blue-violet cat ears with light-pink inner ears and fluffy gradient cat tail, sparkling heterochromia eyes (pink right eye, golden-amber left eye), NO GLASSES, ' +
      'cosmic deep navy-indigo and white cropped stand-collar top, detached wide sleeves, ruffled pleated mini skirt with golden waist chain and starlight ribbons, ' +
      'star thigh ring, white loose socks, and iridescent platform shoes.',
  },
  {
    id: 'qwen_fan',
    name: '千問娘',
    aliases: Object.freeze(['千問娘', '通義千問娘', 'Qwen娘', 'Qwen']),
    isDefault: false,
    shortTag: '藍紫長髮麻花辮＋藍白貝雷帽＋青花摺扇國風長裙',
    avatarPath: 'assets/ai-girls/qwen-fan.jpg',
    designLock:
      'Refined Japanese visual-novel anime illustration with delicate ink-and-watercolor cel shading. ' +
      'Character Qwen-chan (adult poised Chinese-style scholar lady): ' +
      'silky blue-violet long hair with a side braid, blue-and-white beret with hexagonal emblem, composed gentle eyes, NO GLASSES, ' +
      'white and royal-blue cloud-embroidered Chinese stand-collar long dress with flowing shoulder shawl, Chinese-knot tassels, and pearl handbag, ' +
      'holding an open blue-and-white porcelain landscape folding fan.',
  },
  {
    id: 'kimi_prism',
    name: 'Kimi娘',
    aliases: Object.freeze(['Kimi娘', 'Kimi']),
    isDefault: false,
    shortTag: '銀白微青長髮＋五線譜鋼琴裙＋晶透三稜鏡',
    avatarPath: 'assets/ai-girls/kimi-prism.jpg',
    designLock:
      'Refined Japanese visual-novel anime illustration with crisp delicate lineart and crystalline light shading. ' +
      'Character Kimi-chan (adult serene Moonshot archivist maiden): ' +
      'silver-white long hair with subtle pale cyan-blue gradient, white lace headband and crescent-moon "K" ribbon clip, clear calm eyes, NO GLASSES, ' +
      'navy-and-white asymmetric dress patterned with musical staff lines and piano keys, silver flute and "K•" notebook at her waist, ' +
      'holding a clear glass triangular prism refracting rainbow light.',
  },
  {
    id: 'glm_z',
    name: 'GLM娘',
    aliases: Object.freeze(['GLM娘', 'Z娘', 'GLM', 'Z.ai娘']),
    isDefault: false,
    shortTag: '黑狐耳星紋＋金絲眼鏡＋星圖典籍學者服',
    avatarPath: 'assets/ai-girls/glm-z.jpg',
    mentionsGlasses: true,
    designLock:
      'Refined Japanese visual-novel anime illustration with crisp lineart and luminous midnight-indigo cel shading. ' +
      'Character GLM-chan (adult composed star-chart archivist fox heroine): ' +
      'jet-black sleek long hair with subtle indigo highlights, fluffy black fox ears with gold star-pattern inner trim and black fox tail, ' +
      'sharp amber-gold eyes with delicate gold-rimmed spectacles, ' +
      'dark navy-and-gold astronomical scholar coat over a crisp ivory blouse with constellation embroidery and an antique celestial astrolabe tome.',
  },
]);

function extractCustomAppearanceExcerpt(profile = '') {
  let text = String(profile || '').trim();
  if (!text) return '';
  const appearanceTag = text.match(/【外貌】([\s\S]*?)(?=【[^】]+】|$)/);
  if (appearanceTag && appearanceTag[1]?.trim()) {
    text = appearanceTag[1].trim();
  } else {
    const combinedTag = text.match(/【外觀與性格】([\s\S]*?)(?=【[^】]+】|$)/);
    if (combinedTag && combinedTag[1]?.trim()) {
      text = combinedTag[1].trim();
    } else {
      text = text.replace(/^你是「[^」]+」，[^。\n]*。\s*/u, '').trim();
    }
  }
  return text.replace(/\s+/g, ' ').slice(0, 420);
}

const GPT_ASTRA_VISUAL_OVERRIDE = Object.freeze({
  shortTag: '銀白龍角翼尾＋星夜藍白星環禮服（GPT Astra）',
  avatarPath: 'assets/ai-girls/gpt-dragon-astra.jpg',
  designLock:
    'Refined Japanese visual-novel anime illustration with ultra-fine delicate lineart and luminous celestial cel-watercolor shading. ' +
    'Character GPT-chan (Astra celestial dragon maiden, adult cool-elegant heroine): ' +
    'waist-length silky silver-white wavy hair with subtle pale lavender-gray gradient, ahoge, white Chinese-knot hair ornament, cool violet eyes, NO GLASSES, ' +
    'curved ivory-white segmented dragon horns, pointed elf ears, translucent pale-lavender-white dragon wings and scaled white dragon tail, ' +
    'starry deep-navy and crisp white asymmetrical celestial halter dress with gold constellation embroidery, purple gem brooch, crescent-moon left shoulder ornament, ' +
    'floating golden-rimmed planet-ring waist orbit, and navy-and-white heeled ankle boots.',
});

/**
 * 依目前女主角名稱與人設文字，解析對應的外觀鎖定描述、標籤與預設參考頭像。
 */
export function resolveHeroineVisualSpec({ name = '', profile = '', model = '', gptVariant = '', outfitId = '' } = {}) {
  const cleanName = String(name || '').trim() || 'Claude娘';
  const normalizedLower = cleanName.toLowerCase();

  for (const preset of HEROINE_DESIGN_LOCKS) {
    if (preset.aliases.some((alias) => alias.toLowerCase() === normalizedLower)) {
      const useAstra = preset.id === 'gpt_dragon'
        && resolveGptDragonVariant({ model, preference: gptVariant }) === 'astra';
      const activeOutfit = resolveActiveHeroineOutfit(preset.id, { outfitId });
      const hasCustomOutfit = Boolean(activeOutfit && !activeOutfit.isDefault && activeOutfit.imageOutfitLock && !useAstra);
      let designLock = useAstra ? GPT_ASTRA_VISUAL_OVERRIDE.designLock : preset.designLock;
      let shortTag = useAstra ? GPT_ASTRA_VISUAL_OVERRIDE.shortTag : preset.shortTag;
      let isDefault = Boolean(preset.isDefault);
      if (hasCustomOutfit) {
        shortTag = `${preset.name}｜${activeOutfit.label}`;
        if (preset.isDefault) {
          isDefault = false;
          designLock =
            'Refined Japanese visual-novel anime illustration with crisp delicate lineart and luminous soft cel shading. ' +
            'Character Claude-chan (adult literary library heroine, warm wavy orange-terracotta long hair, bright amber-gold eyes, sunflower hairclip, NO GLASSES): ' +
            `wearing ${activeOutfit.imageOutfitLock}.`;
        } else {
          designLock = `${preset.designLock} Active costume swap (keep exact face, hair, eyes, ears, horns/wings/tail; replace outfit with): ${activeOutfit.imageOutfitLock}.`;
        }
      }
      const mentionsGlasses = activeOutfit && activeOutfit.mentionsGlasses !== undefined
        ? Boolean(activeOutfit.mentionsGlasses)
        : Boolean(preset.mentionsGlasses);
      return {
        id: preset.id,
        name: preset.isDefault ? 'Claude娘' : preset.name,
        isDefault,
        isPreset: true,
        shortTag,
        avatarPath: useAstra ? GPT_ASTRA_VISUAL_OVERRIDE.avatarPath : preset.avatarPath,
        designLock,
        mentionsGlasses,
      };
    }
  }

  const cleanProfile = String(profile || '').trim();
  const excerpt = extractCustomAppearanceExcerpt(cleanProfile);
  const mentionsGlasses = /(?:眼鏡|細框|鏡框|glasses|spectacles|eyewear)/i.test(cleanProfile);
  const designLock =
    'Refined Japanese visual-novel anime illustration with crisp delicate lineart and luminous soft cel-watercolor shading. ' +
    `Main heroine "${cleanName}" (adult young woman): follow this exact character appearance and outfit closely: ` +
    `${excerpt || `${cleanName}, distinct anime visual-novel heroine design`}. Keep consistent face, hairstyle, and costume across the scene.`;

  return {
    id: 'custom',
    name: cleanName,
    isDefault: false,
    isPreset: false,
    shortTag: '依目前自訂角色設定檔自動鎖定',
    avatarPath: '',
    designLock,
    mentionsGlasses,
  };
}

function stripGlassesFromNegativePrompt(negPrompt = '') {
  const tokens = String(negPrompt || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !/^(?:glasses|spectacles|eyeglasses|eyewear)$/i.test(s));
  return tokens.join(', ');
}

function extractSceneContextText(rawPrompt = '') {
  const text = String(rawPrompt || '').trim();
  if (!text) return '';
  const zhIdx = text.lastIndexOf('故事情境：');
  if (zhIdx >= 0) {
    return text.slice(zhIdx + '故事情境：'.length).trim();
  }
  const enIdx = text.lastIndexOf('Story scene:');
  if (enIdx >= 0) {
    return text.slice(enIdx + 'Story scene:'.length).trim();
  }
  return text;
}

/**
 * 依生圖模式（「人物演出」或「純背景／空鏡」）與當前女主角組合最終正向與負向提示詞。
 */
export function composeModeAwareImagePrompt(
  scenePrompt,
  {
    mode = 'character',
    lockCharacterDesign = true,
    extraCharNames = [],
    negativePrompt = DEFAULT_NEGATIVE_PROMPT,
    heroineName = '',
    heroineProfile = '',
    model = '',
    gptVariant = '',
    outfitId = '',
    useReferenceImage = false,
  } = {},
) {
  const normalizedMode = mode === 'background' ? 'background' : 'character';
  const raw = String(scenePrompt || '').trim() || '雨夜古老圖書閱覽室，溫暖油燈與窗外微雨光影';
  const negBase = String(negativePrompt ?? DEFAULT_NEGATIVE_PROMPT).trim();
  const heroine = resolveHeroineVisualSpec({ name: heroineName, profile: heroineProfile, model, gptVariant, outfitId });

  if (normalizedMode === 'background') {
    const bgPrompt =
      `Visual novel empty background scenery artwork (no humans, no characters, no person), ${raw}, ` +
      'rich atmospheric architectural details, painterly anime background illustration, ' +
      'clean unobstructed composition, delicate ambient lighting.';
    const antiChar = 'person, girl, boy, character, portrait, humans, solo, crowd';
    const mergedNeg = negBase
      ? (/\b(person|character|humans)\b/i.test(negBase) ? negBase : `${negBase}, ${antiChar}`)
      : antiChar;
    return {
      mode: 'background',
      prompt: bgPrompt,
      negativePrompt: mergedNeg,
      heroine,
    };
  }

  const filteredExtra = Array.isArray(extraCharNames)
    ? extraCharNames
        .map((x) => String(x || '').trim())
        .filter((x) => x && x.toLowerCase() !== heroine.name.toLowerCase())
    : [];

  if (heroine.isDefault) {
    let prompt = buildEnhancedImagePrompt(raw, {
      lockCharacterDesign,
      extraCharNames: filteredExtra,
    });
    if (useReferenceImage && prompt) {
      prompt = prompt.replace(
        '\nScene & mood:',
        '\nMatch the exact face, hairstyle, eye color, accessories, and outfit shown in the attached reference portrait.\nScene & mood:',
      );
    }
    return {
      mode: 'character',
      prompt,
      negativePrompt: negBase,
      heroine,
    };
  }

  const bits = [];
  if (lockCharacterDesign && heroine.designLock) {
    bits.push(heroine.designLock);
  }
  if (useReferenceImage) {
    bits.push('Match the exact face, hairstyle, eye color, accessories, and outfit shown in the attached reference portrait.');
  }
  if (filteredExtra.length > 0) {
    bits.push(`Co-starring characters present if mentioned: ${filteredExtra.join(', ')}.`);
  }
  bits.push(`Scene & mood: ${raw}`);
  bits.push('No text, no speech bubbles, no UI, no watermarks.');

  const adjustedNeg = heroine.mentionsGlasses ? stripGlassesFromNegativePrompt(negBase) : negBase;

  return {
    mode: 'character',
    prompt: bits.join('\n'),
    negativePrompt: adjustedNeg,
    heroine,
  };
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

/**
 * 本機最多 8 筆的生圖歷史紀錄管理，支援儲存空間不足時自動淘汰最舊項目。
 */
export class ImageHistoryStore {
  constructor({ storage, maxItems = 8, storageKey = STORAGE_KEY_IMAGE_HISTORY } = {}) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());
    this.maxItems = Math.max(1, Number(maxItems) || 8);
    this.storageKey = storageKey;
  }

  list() {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && typeof item.dataUrl === 'string' && item.dataUrl.startsWith('data:image/'))
        .slice(0, this.maxItems)
        .map((item) => ({ ...item }));
    } catch {
      return [];
    }
  }

  _persist(items) {
    const next = items.slice(0, this.maxItems);
    while (next.length >= 0) {
      try {
        if (next.length === 0) {
          this.storage.removeItem(this.storageKey);
        } else {
          this.storage.setItem(this.storageKey, JSON.stringify(next));
        }
        return next;
      } catch {
        if (next.length <= 1) {
          try { this.storage.removeItem(this.storageKey); } catch {}
          return [];
        }
        next.pop();
      }
    }
    return [];
  }

  add(entry) {
    if (!entry || typeof entry.dataUrl !== 'string' || !entry.dataUrl.startsWith('data:image/')) {
      return this.list();
    }
    const item = {
      id: String(entry.id || `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
      dataUrl: entry.dataUrl,
      prompt: String(entry.prompt || '').slice(0, 240),
      mode: entry.mode === 'background' ? 'background' : 'character',
      provider: String(entry.provider || 'api'),
      size: String(entry.size || '1536x864'),
      heroineName: String(entry.heroineName || '').trim().slice(0, 60),
      createdAt: Number(entry.createdAt || Date.now()),
    };
    const prev = this.list().filter((x) => x.dataUrl !== item.dataUrl);
    return this._persist([item, ...prev].slice(0, this.maxItems));
  }

  remove(id) {
    const next = this.list().filter((x) => x.id !== id);
    return this._persist(next);
  }

  clear() {
    try { this.storage.removeItem(this.storageKey); } catch {}
    return [];
  }
}

export const imageHistoryStore = new ImageHistoryStore();

function readPlusConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_IMAGE_GEN_PLUS);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      provider: EXTRA_IMAGE_PROVIDERS.some((p) => p.id === parsed?.provider) ? parsed.provider : '',
      model: typeof parsed?.model === 'string' ? parsed.model : '',
      size: EXTRA_IMAGE_SIZES.some((s) => s.id === parsed?.size) ? parsed.size : '',
      mode: parsed?.mode === 'background' ? 'background' : 'character',
      negativePrompt: typeof parsed?.negativePrompt === 'string' ? parsed.negativePrompt : DEFAULT_NEGATIVE_PROMPT,
      useReferenceImage: typeof parsed?.useReferenceImage === 'boolean' ? parsed.useReferenceImage : true,
    };
  } catch {
    return {
      provider: '',
      model: '',
      size: '',
      mode: 'character',
      negativePrompt: DEFAULT_NEGATIVE_PROMPT,
      useReferenceImage: true,
    };
  }
}

function writePlusConfig(patch) {
  try {
    const next = { ...readPlusConfig(), ...patch };
    localStorage.setItem(STORAGE_KEY_IMAGE_GEN_PLUS, JSON.stringify(next));
    return next;
  } catch {
    return readPlusConfig();
  }
}

function resolveApiBaseUrl() {
  try {
    const qs = new URLSearchParams(location.search).get('apiBase');
    if (qs) return qs.replace(/\/+$/, '');
    const customInput = document.getElementById('apiBase')?.value?.trim();
    if (customInput && /^https?:\/\//i.test(customInput)) return customInput.replace(/\/+$/, '');
    return location.protocol === 'file:' ? 'http://127.0.0.1:8787' : location.origin;
  } catch {
    return 'http://127.0.0.1:8787';
  }
}

function buildDesktopHeaders(apiBase) {
  try {
    const token = new URLSearchParams(location.search).get('apiToken');
    if (!token) return {};
    const defaultOrigin = location.protocol === 'file:' ? 'http://127.0.0.1:8787' : location.origin;
    if (new URL(apiBase).origin === new URL(defaultOrigin).origin) {
      return { 'X-Desktop-Token': token };
    }
  } catch {}
  return {};
}

function detectActiveHeroineFromDom() {
  if (typeof document === 'undefined') {
    return {
      ...resolveHeroineVisualSpec({ name: 'Claude娘', profile: '' }),
      portraitSrc: 'assets/ai-girls/claude-sunflower.jpg',
    };
  }
  const name =
    document.getElementById('profileCharacterName')?.textContent?.trim() ||
    document.getElementById('profileCharacterNameInput')?.value?.trim() ||
    'Claude娘';
  const profile = document.getElementById('profileCharacterProfile')?.value || '';
  const activeModel = typeof window !== 'undefined'
    ? (window.__claudeRuntime?.getActiveModel?.() || document.getElementById('modelSelect')?.value || '')
    : '';
  const spec = resolveHeroineVisualSpec({
    name,
    profile,
    model: activeModel,
    gptVariant: getGptVariantPref(),
    outfitId: getHeroineOutfitId(name),
  });

  const storySrc = document.getElementById('storyPortrait')?.getAttribute('src')?.trim() || '';
  const profileSrc = document.getElementById('profilePortrait')?.getAttribute('src')?.trim() || '';
  let portraitSrc = '';
  if (storySrc.startsWith('data:image/')) {
    portraitSrc = storySrc;
  } else if (profileSrc.startsWith('data:image/')) {
    portraitSrc = profileSrc;
  } else if (spec.avatarPath) {
    portraitSrc = spec.avatarPath;
  } else {
    portraitSrc = storySrc || profileSrc || 'assets/portrait.webp';
  }

  return { ...spec, portraitSrc };
}

function deriveContextScenePrompt() {
  const input = document.getElementById('apiImagePromptInput')?.value?.trim();
  if (input) return input;
  const dlg = document.getElementById('dialogueText')?.textContent?.trim();
  if (dlg) return `視覺小說場景氛圍：${dlg.slice(0, 140)}`;
  return '溫暖燭光與雨夜彩繪玻璃相映的古典書庫，細膩日系手繪質感';
}

/**
 * 將當前女主立繪壓縮編碼為 <= 768px JPEG Data URL，作為多模態生圖參考圖。
 */
async function encodeReferenceImageDataUrl(src, maxSide = 768) {
  if (!src || typeof document === 'undefined' || typeof Image !== 'function') return '';
  return await new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w0 = img.naturalWidth || img.width || 0;
        const h0 = img.naturalHeight || img.height || 0;
        if (!w0 || !h0) {
          resolve(src.startsWith('data:image/') && src.length <= 350000 ? src : '');
          return;
        }
        const scale = Math.min(1, maxSide / Math.max(w0, h0));
        const w = Math.max(1, Math.round(w0 * scale));
        const h = Math.max(1, Math.round(h0 * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src.startsWith('data:image/') && src.length <= 350000 ? src : '');
          return;
        }
        // 為去背透明立繪鋪上中性暖紙底色，避免轉 JPEG 時背景變黑影響模型辨識服裝輪廓
        ctx.fillStyle = '#F7F3EB';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(src.startsWith('data:image/') && src.length <= 350000 ? src : '');
      }
    };
    img.onerror = () => resolve(src.startsWith('data:image/') && src.length <= 350000 ? src : '');
    img.src = src;
  });
}

function applyDataUrlToStage(dataUrl, label = '已套用生圖作品') {
  if (!dataUrl || typeof dataUrl !== 'string') return false;
  const fileInput = document.getElementById('sceneImageFile');
  if (fileInput && typeof DataTransfer === 'function') {
    try {
      const file = dataUrlToImageFile(dataUrl, `claude-scene-${Date.now()}.png`);
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      const st = document.getElementById('apiImageGenStatus');
      if (st) st.textContent = label;
      return true;
    } catch {}
  }
  const genImg = document.getElementById('sceneGeneratedImage');
  if (genImg) {
    genImg.src = dataUrl;
    genImg.hidden = false;
    const st = document.getElementById('apiImageGenStatus');
    if (st) st.textContent = label;
    return true;
  }
  return false;
}

async function applyDataUrlAsHeroinePortrait(dataUrl, heroineName = '') {
  if (!dataUrl || typeof dataUrl !== 'string') return false;
  try {
    localStorage.removeItem(GALLERY_PORTRAIT_STORAGE_KEY);
  } catch {}
  const st = document.getElementById('apiImageGenStatus');
  if (typeof window !== 'undefined' && typeof window.__multiCharStudio?.applyPortraitViaNativeInput === 'function') {
    const ok = await window.__multiCharStudio.applyPortraitViaNativeInput(dataUrl, `generated-${heroineName || 'heroine'}`);
    if (ok && st) st.textContent = `✨ 已將生成圖設為「${heroineName || '目前女主'}」的主舞台立繪`;
    return ok;
  }
  const input = document.getElementById('characterPortraitInput');
  if (input && typeof DataTransfer === 'function') {
    try {
      const file = dataUrlToImageFile(dataUrl, `generated-portrait-${Date.now()}.png`);
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      if (st) st.textContent = `✨ 已將生成圖設為「${heroineName || '目前女主'}」的主舞台立繪`;
      return true;
    } catch {}
  }
  return false;
}

function readLiveImageConfig(runtimeGen = null) {
  const baseCfg = runtimeGen?.getConfig ? runtimeGen.getConfig() : {};
  const plus = readPlusConfig();
  const provEl = typeof document !== 'undefined' ? document.getElementById('apiImageProvider') : null;
  const modelEl = typeof document !== 'undefined' ? document.getElementById('apiImageModel') : null;
  const sizeEl = typeof document !== 'undefined' ? document.getElementById('apiImageSize') : null;
  const baseEl = typeof document !== 'undefined' ? document.getElementById('apiImageBaseUrl') : null;
  const lockEl = typeof document !== 'undefined' ? document.getElementById('apiImageLockDesign') : null;
  const modeEl = typeof document !== 'undefined' ? document.getElementById('apiImageModeSelect') : null;
  const negEl = typeof document !== 'undefined' ? document.getElementById('apiImageNegativeInput') : null;
  const refEl = typeof document !== 'undefined' ? document.getElementById('apiImageUseRefPortrait') : null;

  return {
    provider: String(provEl?.value || plus.provider || baseCfg.provider || 'gemini').trim().toLowerCase(),
    model: String(modelEl?.value || plus.model || baseCfg.model || 'gemini-nano-banana-3').trim(),
    size: String(sizeEl?.value || plus.size || baseCfg.size || '1536x864').trim(),
    baseUrl: String(baseEl?.value ?? baseCfg.baseUrl ?? '').trim(),
    lockCharacterDesign: lockEl ? Boolean(lockEl.checked) : (baseCfg.lockCharacterDesign ?? true),
    mode: modeEl ? (modeEl.value === 'background' ? 'background' : 'character') : plus.mode,
    negativePrompt: String(negEl?.value ?? plus.negativePrompt ?? DEFAULT_NEGATIVE_PROMPT).trim(),
    useReferenceImage: refEl ? Boolean(refEl.checked) : plus.useReferenceImage,
  };
}

function resolveGeneratorStatusFn(onStatus) {
  return (msg) => {
    if (typeof onStatus === 'function') onStatus(msg);
    if (typeof document !== 'undefined') {
      const boxStatus = document.getElementById('apiImageGenStatus');
      if (boxStatus) boxStatus.textContent = msg;
      const mainStatus = document.getElementById('sceneImageStatus');
      if (mainStatus) mainStatus.textContent = msg;
    }
  };
}

function renderHistoryStrip(stripEl) {
  if (!stripEl) return;
  const items = imageHistoryStore.list();
  const clearBtn = stripEl.querySelector('#apiImageHistoryClearBtn');
  const grid = stripEl.querySelector('#apiImageHistoryGrid');
  if (!grid) return;

  if (clearBtn) clearBtn.hidden = items.length === 0;
  grid.innerHTML = '';
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'api-img-history-empty';
    empty.textContent = '尚無生圖紀錄，生成圖片後會自動保留最近 8 張。';
    grid.appendChild(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement('div');
    card.className = 'api-img-history-card';
    card.dataset.historyId = item.id;

    const thumb = document.createElement('img');
    thumb.src = item.dataUrl;
    thumb.alt = item.prompt || '生成紀錄';
    thumb.loading = 'lazy';
    thumb.onclick = () => applyDataUrlToStage(item.dataUrl, '✨ 已從紀錄套用插圖至目前舞台');

    const meta = document.createElement('div');
    meta.className = 'api-img-history-meta';
    const roleLabel = item.mode === 'background' ? '空鏡' : (item.heroineName || '人物');
    meta.textContent = `${roleLabel} · ${item.provider}`;

    const btns = document.createElement('div');
    btns.className = 'api-img-history-actions';

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.textContent = '套用';
    applyBtn.onclick = () => applyDataUrlToStage(item.dataUrl, '✨ 已從紀錄套用插圖至目前舞台');

    const portraitBtn = document.createElement('button');
    portraitBtn.type = 'button';
    portraitBtn.className = 'is-portrait';
    portraitBtn.title = '設為目前女主角舞台立繪';
    portraitBtn.textContent = '立繪';
    portraitBtn.onclick = () => {
      const active = detectActiveHeroineFromDom();
      void applyDataUrlAsHeroinePortrait(item.dataUrl, item.heroineName || active.name);
    };

    const dlBtn = document.createElement('a');
    dlBtn.href = item.dataUrl;
    dlBtn.download = `claude-scene-${item.mode}-${item.createdAt}.png`;
    dlBtn.textContent = '下載';

    const rmBtn = document.createElement('button');
    rmBtn.type = 'button';
    rmBtn.className = 'is-remove';
    rmBtn.setAttribute('aria-label', '刪除紀錄');
    rmBtn.textContent = '✕';
    rmBtn.onclick = () => {
      imageHistoryStore.remove(item.id);
      renderHistoryStrip(stripEl);
    };

    btns.append(applyBtn, portraitBtn, dlBtn, rmBtn);
    card.append(thumb, meta, btns);
    grid.appendChild(card);
  }
}

/**
 * 掛鉤 window.__claudeRuntime.imageGen.generateAndImport，讓按鈕手動生圖與 VN <image:...> 自動生圖
 * 皆能統一依目前女主角、生圖模式、負向詞與參考立繪執行生成。
 */
export function patchRuntimeImageGenerator() {
  if (typeof window === 'undefined') return false;
  const runtimeGen = window.__claudeRuntime?.imageGen;
  if (!runtimeGen || typeof runtimeGen.generateAndImport !== 'function') return false;
  if (runtimeGen.__heroinePatched) return true;

  runtimeGen.__heroinePatched = true;
  runtimeGen.generateAndImport = async function heroineAwareGenerateAndImport({
    prompt = '',
    apiBase = '',
    headers = {},
    accountProfile = '',
    extraCharNames = [],
    importFile = null,
    onStatus = null,
    fetchImpl = null,
    dedupeKey = '',
  } = {}) {
    if (this.busy) {
      return { ok: false, skipped: true, error: '目前已有圖片正在生成中，請稍候。' };
    }
    if (dedupeKey && dedupeKey === this.lastPromptKey) {
      return { ok: true, skipped: true };
    }

    const cfg = readLiveImageConfig(this);
    const heroine = detectActiveHeroineFromDom();
    const manualInput = typeof document !== 'undefined'
      ? String(document.getElementById('apiImagePromptInput')?.value || '').trim()
      : '';
    let sceneInput = String(prompt || '').trim();
    if (cfg.mode === 'background' && !manualInput) {
      sceneInput = extractSceneContextText(sceneInput) || deriveContextScenePrompt();
    }
    if (!sceneInput) {
      sceneInput = deriveContextScenePrompt();
    }

    const composed = composeModeAwareImagePrompt(sceneInput, {
      mode: cfg.mode,
      lockCharacterDesign: cfg.lockCharacterDesign,
      extraCharNames,
      negativePrompt: cfg.negativePrompt,
      heroineName: heroine.name,
      heroineProfile: typeof document !== 'undefined'
        ? (document.getElementById('profileCharacterProfile')?.value || '')
        : '',
      useReferenceImage: cfg.useReferenceImage,
    });

    if (!composed.prompt) {
      return { ok: false, error: '缺少圖片生成提示詞' };
    }

    const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetcher) return { ok: false, error: '目前環境不支援 fetch' };

    const setStatus = resolveGeneratorStatusFn(onStatus);
    const resolvedBase = String(apiBase || resolveApiBaseUrl()).replace(/\/+$/, '');
    const mergedHeaders = {
      'Content-Type': 'application/json',
      ...(Object.keys(headers || {}).length ? headers : buildDesktopHeaders(resolvedBase)),
    };

    const canSendReference =
      cfg.mode === 'character' &&
      cfg.useReferenceImage &&
      (cfg.provider === 'gemini' || cfg.provider === 'openai' || cfg.provider === 'novelai');
    const referenceImage = canSendReference
      ? await encodeReferenceImageDataUrl(heroine.portraitSrc)
      : '';

    const url = `${resolvedBase}/api/image`;
    this.busy = true;
    const modeLabel = cfg.mode === 'background' ? '純背景' : `${heroine.name} 場景`;
    setStatus(`正在透過 ${cfg.provider} (${cfg.model}) 生成${modeLabel}插圖…`);

    try {
      const bodyPayload = {
        provider: cfg.provider,
        model: cfg.model,
        size: cfg.size,
        baseUrl: (cfg.provider === 'compatible' || cfg.provider === 'novelai') ? cfg.baseUrl : '',
        accountProfile,
        prompt: composed.prompt,
        ...(composed.negativePrompt ? { negativePrompt: composed.negativePrompt } : {}),
        ...(referenceImage ? { referenceImage } : {}),
      };

      const res = await fetcher(url, {
        method: 'POST',
        headers: mergedHeaders,
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.dataUrl) {
        const msg = data?.error || `圖片生成 API 回傳 HTTP ${res.status}`;
        setStatus(`API 生圖失敗：${msg}`);
        this.bus?.emit?.('image:error', { provider: cfg.provider, message: msg });
        return { ok: false, error: msg };
      }

      const file = dataUrlToImageFile(data.dataUrl, `api-scene-${Date.now()}.png`);
      if (typeof importFile === 'function') {
        await importFile(file, 'api');
      } else {
        applyDataUrlToStage(data.dataUrl);
      }

      imageHistoryStore.add({
        dataUrl: data.dataUrl,
        prompt: manualInput || extractSceneContextText(sceneInput),
        mode: cfg.mode,
        provider: data.provider || cfg.provider,
        size: cfg.size,
        heroineName: cfg.mode === 'background' ? '' : heroine.name,
      });
      const stripEl = typeof document !== 'undefined' ? document.getElementById('apiImageHistoryWrap') : null;
      if (stripEl) renderHistoryStrip(stripEl);

      if (dedupeKey) this.lastPromptKey = dedupeKey;
      const msg = `已完成「${cfg.mode === 'background' ? '純背景' : heroine.name}」API 生圖並匯入舞台（${data.provider || cfg.provider}/${data.model || cfg.model}，${data.latencyMs || 0} ms）`;
      setStatus(msg);
      this.bus?.emit?.('image:generated', {
        provider: data.provider || cfg.provider,
        model: data.model || cfg.model,
        mode: cfg.mode,
        heroineName: heroine.name,
        hasReferenceImage: Boolean(referenceImage),
        historyRecorded: true,
        latencyMs: data.latencyMs || 0,
        size: cfg.size,
      });
      return { ok: true, file, dataUrl: data.dataUrl, latencyMs: data.latencyMs || 0, message: msg };
    } catch (err) {
      const msg = String(err?.message || err);
      setStatus(`API 生圖連線錯誤：${msg}`);
      this.bus?.emit?.('image:error', { provider: cfg.provider, message: msg });
      return { ok: false, error: msg };
    } finally {
      this.busy = false;
    }
  };

  return true;
}

function enhanceApiImageBox() {
  if (typeof document === 'undefined') return false;
  const box = document.getElementById('apiImageGenBox');
  if (!box) return false;

  patchRuntimeImageGenerator();

  if (box.dataset.plusEnhanced === '1') {
    box.__syncHeroineUi?.();
    return true;
  }
  box.dataset.plusEnhanced = '1';

  const provEl = box.querySelector('#apiImageProvider');
  const modelEl = box.querySelector('#apiImageModel');
  const baseRow = box.querySelector('#apiImageBaseUrlRow');
  const sizeEl = box.querySelector('#apiImageSize');
  const promptEl = box.querySelector('#apiImagePromptInput');
  const lockCheckEl = box.querySelector('#apiImageLockDesign');
  const genBtn = box.querySelector('#apiImageGenerateBtn');
  const statusEl = box.querySelector('#apiImageGenStatus');

  // 1. 補齊 Pollinations / NovelAI 供應商選項
  if (provEl) {
    for (const p of EXTRA_IMAGE_PROVIDERS) {
      if (!provEl.querySelector(`option[value="${p.id}"]`)) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.label;
        provEl.appendChild(opt);
      }
    }
  }

  // 2. 補齊 16:9 寬螢幕舞台解析度選項
  if (sizeEl) {
    for (const s of EXTRA_IMAGE_SIZES) {
      if (!sizeEl.querySelector(`option[value="${s.id}"]`)) {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.label;
        sizeEl.insertBefore(opt, sizeEl.firstChild);
      }
    }
  }

  const saved = readPlusConfig();
  if (provEl && saved.provider) {
    provEl.value = saved.provider;
    if (baseRow) baseRow.hidden = saved.provider !== 'compatible' && saved.provider !== 'novelai';
  }
  if (modelEl && saved.provider && saved.model) {
    modelEl.value = saved.model;
  }
  if (sizeEl && saved.size) {
    sizeEl.value = saved.size;
  }

  // 2.5 掛載快速模型選單與更新按鈕，與自由輸入框雙向同步
  let modelPresetEl = box.querySelector('#apiImageModelPreset');
  let refreshModelsBtn = box.querySelector('#apiImageRefreshModelsBtn');
  if (modelEl && !modelPresetEl) {
    const presetRow = document.createElement('div');
    presetRow.className = 'api-img-model-preset-row';
    modelPresetEl = document.createElement('select');
    modelPresetEl.id = 'apiImageModelPreset';
    modelPresetEl.setAttribute('aria-label', '快速選擇生圖模型');
    refreshModelsBtn = document.createElement('button');
    refreshModelsBtn.id = 'apiImageRefreshModelsBtn';
    refreshModelsBtn.type = 'button';
    refreshModelsBtn.className = 'api-img-mini-btn';
    refreshModelsBtn.textContent = '🔄 更新模型';
    presetRow.append(modelPresetEl, refreshModelsBtn);
    modelEl.parentNode?.insertBefore(presetRow, modelEl);
  }

  const syncModelPresetOptions = () => {
    if (!modelPresetEl) return;
    const pId = provEl?.value || 'gemini';
    const list = IMAGE_MODEL_PRESETS[pId] || IMAGE_MODEL_PRESETS.compatible || [];
    const current = String(modelEl?.value || '').trim();
    modelPresetEl.replaceChildren();
    for (const item of list) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.label || item.id;
      if (item.id === current) opt.selected = true;
      modelPresetEl.appendChild(opt);
    }
    if (current && !list.some((item) => item.id === current)) {
      const customOpt = document.createElement('option');
      customOpt.value = current;
      customOpt.textContent = `自訂：${current}`;
      customOpt.selected = true;
      modelPresetEl.appendChild(customOpt);
    }
  };
  box.__syncModelPresetOptions = syncModelPresetOptions;
  syncModelPresetOptions();

  modelPresetEl?.addEventListener('change', () => {
    if (modelEl && modelPresetEl.value) {
      modelEl.value = modelPresetEl.value;
      modelEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  refreshModelsBtn?.addEventListener('click', async () => {
    refreshModelsBtn.disabled = true;
    try {
      if (window.__modelCatalog?.syncModelCatalog) {
        await window.__modelCatalog.syncModelCatalog({ force: true });
      }
      syncModelPresetOptions();
    } finally {
      refreshModelsBtn.disabled = false;
    }
  });

  // 3. 安裝目前女主角連動橫幅、參考立繪開關、生圖模式（人物 vs 純背景）、負向提示詞與歷史紀錄列
  const plusWrap = document.createElement('div');
  plusWrap.id = 'apiImagePlusControls';
  plusWrap.className = 'api-img-plus-controls';
  plusWrap.innerHTML = `
    <div id="apiImageHeroineBanner" class="api-img-heroine-banner">
      <img id="apiImageHeroineThumb" class="api-img-heroine-thumb" src="assets/ai-girls/claude-sunflower.jpg" alt="目前女主角">
      <div class="api-img-heroine-meta">
        <b id="apiImageHeroineLabel">目前生圖主角：Claude娘</b>
        <small id="apiImageHeroineSub">將依目前切換的女主角人設與立繪生圖</small>
      </div>
      <button id="apiImageSwitchHeroineBtn" type="button" class="api-img-mini-btn">切換女主</button>
    </div>
    <p id="apiImagePlusHint" class="api-img-plus-hint" hidden></p>
    <label class="api-img-check" id="apiImageRefRow"><input id="apiImageUseRefPortrait" type="checkbox"${saved.useReferenceImage ? ' checked' : ''}><span>附帶目前女主立繪作為參考圖（Gemini / GPT-Image / NovelAI V5 一致性強化）</span></label>
    <label class="api-img-field">生成模式
      <select id="apiImageModeSelect">
        <option value="character"${saved.mode === 'character' ? ' selected' : ''}>人物演出插圖（自動鎖定目前女主外觀）</option>
        <option value="background"${saved.mode === 'background' ? ' selected' : ''}>純背景 / 空鏡場景（無人物、適合對話舞台）</option>
      </select>
    </label>
    <div class="api-img-field">
      <div class="api-img-neg-head">
        <span>負向提示詞（Negative Prompt）</span>
        <button id="apiImageNegResetBtn" type="button" class="api-img-mini-btn">還原預設</button>
      </div>
      <textarea id="apiImageNegativeInput" rows="2" maxlength="1200" placeholder="選填：不想出現在畫面中的元素"></textarea>
    </div>
  `;

  const actionRow = genBtn?.closest('.bg-adjust-row');
  if (actionRow && actionRow.parentNode === box) {
    box.insertBefore(plusWrap, actionRow);
  } else {
    box.appendChild(plusWrap);
  }

  const historyWrap = document.createElement('div');
  historyWrap.id = 'apiImageHistoryWrap';
  historyWrap.className = 'api-img-history-wrap';
  historyWrap.innerHTML = `
    <div class="api-img-history-head">
      <b>🗂 最近生成紀錄（本機最多 8 張）</b>
      <button id="apiImageHistoryClearBtn" type="button" class="api-img-mini-btn" hidden>清空紀錄</button>
    </div>
    <div id="apiImageHistoryGrid" class="api-img-history-grid"></div>
  `;
  box.appendChild(historyWrap);

  const hintEl = plusWrap.querySelector('#apiImagePlusHint');
  const modeEl = plusWrap.querySelector('#apiImageModeSelect');
  const negEl = plusWrap.querySelector('#apiImageNegativeInput');
  const negResetBtn = plusWrap.querySelector('#apiImageNegResetBtn');
  const refCheckEl = plusWrap.querySelector('#apiImageUseRefPortrait');
  const refRow = plusWrap.querySelector('#apiImageRefRow');
  const heroineThumb = plusWrap.querySelector('#apiImageHeroineThumb');
  const heroineLabel = plusWrap.querySelector('#apiImageHeroineLabel');
  const heroineSub = plusWrap.querySelector('#apiImageHeroineSub');
  const switchHeroineBtn = plusWrap.querySelector('#apiImageSwitchHeroineBtn');
  if (negEl) negEl.value = saved.negativePrompt;

  const syncHeroineUi = () => {
    const heroine = detectActiveHeroineFromDom();
    if (heroineThumb && heroine.portraitSrc) {
      heroineThumb.src = heroine.portraitSrc;
      heroineThumb.alt = heroine.name;
    }
    if (heroineLabel) {
      heroineLabel.textContent = `目前生圖主角：${heroine.name}${heroine.isDefault ? '（預設）' : ''}`;
    }
    if (heroineSub) {
      heroineSub.textContent = heroine.shortTag;
    }
    const charOpt = modeEl?.querySelector('option[value="character"]');
    if (charOpt) {
      charOpt.textContent = `人物演出插圖（自動鎖定「${heroine.name}」外觀）`;
    }
    const lockSpan = lockCheckEl?.closest('.api-img-check')?.querySelector('span');
    if (lockSpan) {
      lockSpan.textContent = `鎖定目前女主外觀（${heroine.name}｜${heroine.shortTag}）`;
    }
    if (promptEl) {
      promptEl.placeholder = `例如：雨夜古籍閱覽室，${heroine.name}提著煤油燈望向窗外`;
    }
  };
  box.__syncHeroineUi = syncHeroineUi;

  const syncUiState = () => {
    const pId = provEl?.value || 'gemini';
    const extra = EXTRA_IMAGE_PROVIDERS.find((p) => p.id === pId);
    if (hintEl) {
      hintEl.textContent = extra ? extra.hint : '';
      hintEl.hidden = !extra;
    }
    const baseInput = baseRow?.querySelector('#apiImageBaseUrl');
    if (baseRow) {
      baseRow.hidden = pId !== 'compatible' && pId !== 'novelai';
      if (baseInput) {
        baseInput.placeholder = pId === 'novelai'
          ? '留空＝官方 image.novelai.net；或填 NovelAI 中轉站網址'
          : 'http://127.0.0.1:7860/sdapi/v1/txt2img 或 https://.../v1';
      }
    }
    const isBg = modeEl?.value === 'background';
    const lockRow = lockCheckEl?.closest('.api-img-check');
    if (lockRow) lockRow.classList.toggle('is-muted', isBg);
    if (refRow) {
      const supportsRef = pId === 'gemini' || pId === 'openai' || pId === 'novelai';
      refRow.classList.toggle('is-muted', isBg || !supportsRef);
    }
    syncModelPresetOptions();
    syncHeroineUi();
  };
  syncUiState();

  switchHeroineBtn?.addEventListener('click', () => {
    document.getElementById('gameMenuCloseBtn')?.click();
    const profileTabBtn = document.querySelector('[data-tab="profile"], [data-go="profile"], button[aria-controls="tab-profile"]');
    if (profileTabBtn) {
      profileTabBtn.click();
    }
    setTimeout(() => {
      const panel = document.getElementById('heroineSwitcherPanel');
      panel?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }, 60);
  });

  provEl?.addEventListener('change', () => {
    const pId = provEl.value;
    const extra = EXTRA_IMAGE_PROVIDERS.find((p) => p.id === pId);
    if (extra && modelEl) modelEl.value = extra.defaultModel;
    writePlusConfig({
      provider: extra ? pId : '',
      model: extra && modelEl ? modelEl.value : '',
    });
    syncUiState();
  });

  modelEl?.addEventListener('change', () => {
    const pId = provEl?.value || '';
    if (EXTRA_IMAGE_PROVIDERS.some((p) => p.id === pId)) {
      writePlusConfig({ provider: pId, model: modelEl.value });
    }
  });

  sizeEl?.addEventListener('change', () => {
    writePlusConfig({
      size: EXTRA_IMAGE_SIZES.some((s) => s.id === sizeEl.value) ? sizeEl.value : '',
    });
  });

  modeEl?.addEventListener('change', () => {
    writePlusConfig({ mode: modeEl.value === 'background' ? 'background' : 'character' });
    syncUiState();
  });

  refCheckEl?.addEventListener('change', () => {
    writePlusConfig({ useReferenceImage: Boolean(refCheckEl.checked) });
  });

  negEl?.addEventListener('input', () => {
    writePlusConfig({ negativePrompt: negEl.value });
  });

  negResetBtn?.addEventListener('click', () => {
    if (negEl) negEl.value = DEFAULT_NEGATIVE_PROMPT;
    writePlusConfig({ negativePrompt: DEFAULT_NEGATIVE_PROMPT });
  });

  historyWrap.querySelector('#apiImageHistoryClearBtn')?.addEventListener('click', () => {
    imageHistoryStore.clear();
    renderHistoryStrip(historyWrap);
  });

  renderHistoryStrip(historyWrap);

  // 4. 監聽女主角切換／名字／人設／立繪異動，即時更新生圖面板狀態
  if (typeof window !== 'undefined' && box.dataset.heroineSyncBound !== '1') {
    box.dataset.heroineSyncBound = '1';
    window.addEventListener('heroine:changed', () => syncHeroineUi());
    if (typeof MutationObserver === 'function') {
      const profileTitle = document.getElementById('profileCharacterName');
      const storyImg = document.getElementById('storyPortrait');
      const profileImg = document.getElementById('profilePortrait');
      const obs = new MutationObserver(() => syncHeroineUi());
      if (profileTitle) obs.observe(profileTitle, { childList: true, characterData: true, subtree: true });
      if (storyImg) obs.observe(storyImg, { attributes: true, attributeFilter: ['src'] });
      if (profileImg) obs.observe(profileImg, { attributes: true, attributeFilter: ['src'] });
    }
    document.addEventListener('change', (ev) => {
      const id = ev?.target?.id;
      if (id === 'profileCharacterNameInput' || id === 'profileCharacterProfile') {
        syncHeroineUi();
      }
    });
  }

  // 5. 若無 runtime imageGen（例如獨立 DOM 測試），保留備援點擊通道；正常狀況統一由 patchRuntimeImageGenerator() 處理
  if (genBtn) {
    genBtn.addEventListener(
      'click',
      async (e) => {
        if (window.__claudeRuntime?.imageGen?.__heroinePatched) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        genBtn.disabled = true;
        const cfg = readLiveImageConfig(null);
        const heroine = detectActiveHeroineFromDom();
        const rawPrompt = deriveContextScenePrompt();
        const composed = composeModeAwareImagePrompt(rawPrompt, {
          mode: cfg.mode,
          lockCharacterDesign: cfg.lockCharacterDesign,
          negativePrompt: cfg.negativePrompt,
          heroineName: heroine.name,
          heroineProfile: document.getElementById('profileCharacterProfile')?.value || '',
          useReferenceImage: cfg.useReferenceImage,
        });

        const setStatus = resolveGeneratorStatusFn((msg) => {
          if (statusEl) statusEl.textContent = msg;
        });
        setStatus(`正在透過 ${cfg.provider} 生成${cfg.mode === 'background' ? '純背景' : heroine.name}插圖…`);

        try {
          const apiBase = resolveApiBaseUrl();
          const canSendRef =
            cfg.mode === 'character' &&
            cfg.useReferenceImage &&
            (cfg.provider === 'gemini' || cfg.provider === 'openai' || cfg.provider === 'novelai');
          const referenceImage = canSendRef ? await encodeReferenceImageDataUrl(heroine.portraitSrc) : '';
          const res = await fetch(`${apiBase}/api/image`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...buildDesktopHeaders(apiBase),
            },
            body: JSON.stringify({
              provider: cfg.provider,
              model: cfg.model,
              size: cfg.size,
              baseUrl: cfg.baseUrl,
              prompt: composed.prompt,
              negativePrompt: composed.negativePrompt,
              ...(referenceImage ? { referenceImage } : {}),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.dataUrl) {
            throw new Error(data?.error || `HTTP ${res.status}`);
          }
          imageHistoryStore.add({
            dataUrl: data.dataUrl,
            prompt: rawPrompt,
            mode: cfg.mode,
            provider: cfg.provider,
            size: cfg.size,
            heroineName: cfg.mode === 'background' ? '' : heroine.name,
          });
          renderHistoryStrip(historyWrap);
          applyDataUrlToStage(
            data.dataUrl,
            `✨ 已生成並匯入${cfg.mode === 'background' ? '純背景' : heroine.name}插圖（${cfg.provider}）`,
          );
          if (window.__claudeBus?.emit) {
            window.__claudeBus.emit('image:generated', {
              provider: cfg.provider,
              model: cfg.model,
              mode: cfg.mode,
              heroineName: heroine.name,
              historyRecorded: true,
              latencyMs: data.latencyMs || 0,
            });
          }
        } catch (err) {
          setStatus(`生圖失敗：${err?.message || '請確認後端服務與設定'}`);
        } finally {
          genBtn.disabled = false;
        }
      },
      true,
    );
  }

  // 6. 備援：若有未經由 patched runtime 的外部生圖事件，才補記至紀錄列
  if (window.__claudeBus?.on && box.dataset.busHistoryBound !== '1') {
    box.dataset.busHistoryBound = '1';
    window.__claudeBus.on('image:generated', (info) => {
      if (info?.historyRecorded) return;
      setTimeout(() => {
        const genImg = document.getElementById('sceneGeneratedImage');
        const src = genImg?.getAttribute('src') || '';
        if (src.startsWith('data:image/')) {
          const heroine = detectActiveHeroineFromDom();
          imageHistoryStore.add({
            dataUrl: src,
            prompt: deriveContextScenePrompt(),
            mode: info?.mode || 'character',
            provider: info?.provider || provEl?.value || 'api',
            size: sizeEl?.value || '1536x864',
            heroineName: info?.mode === 'background' ? '' : (info?.heroineName || heroine.name),
          });
          renderHistoryStrip(historyWrap);
        }
      }, 120);
    });
  }

  return true;
}

function initDom() {
  if (typeof document === 'undefined') return;
  patchRuntimeImageGenerator();
  if (!enhanceApiImageBox() && typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => {
      patchRuntimeImageGenerator();
      if (enhanceApiImageBox()) obs.disconnect();
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDom, { once: true });
  } else {
    initDom();
  }
}

export function updateImageModelCatalog(imageCatalog = {}) {
  if (!imageCatalog || typeof imageCatalog !== 'object') return;
  for (const [provider, list] of Object.entries(imageCatalog)) {
    if (!Array.isArray(list) || list.length === 0) continue;
    const merged = [];
    const seen = new Set();
    for (const item of list) {
      const id = String(item?.id || item || '').trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      merged.push({ id, label: String(item?.label || id).trim() || id });
    }
    for (const fallback of (IMAGE_MODEL_PRESETS[provider] || [])) {
      if (seen.has(fallback.id)) continue;
      seen.add(fallback.id);
      merged.push(fallback);
    }
    IMAGE_MODEL_PRESETS[provider] = merged;
  }
  if (typeof document !== 'undefined') {
    document.getElementById('apiImageGenBox')?.__syncModelPresetOptions?.();
  }
}

if (typeof window !== 'undefined') {
  window.__imageGenPlus = {
    HEROINE_DESIGN_LOCKS,
    IMAGE_MODEL_PRESETS,
    resolveHeroineVisualSpec,
    composeModeAwareImagePrompt,
    historyStore: imageHistoryStore,
    enhanceApiImageBox,
    patchRuntimeImageGenerator,
    updateModelCatalog: updateImageModelCatalog,
  };
}
