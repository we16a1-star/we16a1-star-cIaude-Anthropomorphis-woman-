/**
 * model-catalog-helper.mjs — 各 AI 與生圖供應商的模型清單自動同步與快取核心（純 ESM）
 *
 * 職責：
 * 1. 維護最新的內建精選模型清單（對話模型與生圖模型），作為離線或未設定金鑰時的保底清單。
 * 2. 透過各供應商唯讀 `/models` 端點即時拉取最新模型，過濾非對話／非生圖模型（語音、嵌入、審核等）。
 * 3. 提供具 TTL 的記憶體快取與 force 強制更新，並於單一供應商失敗時安全退回保底清單。
 */

import crypto from 'node:crypto';

const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_TTL_MS = 10 * 60 * 1000;

export const CURATED_CHAT_MODELS = Object.freeze({
  anthropic: Object.freeze([
    { id: 'claude-fable-5', label: 'Claude Fable 5' },
    { id: 'claude-opus-5', label: 'Claude Opus 5' },
    { id: 'claude-sonnet-5', label: 'Claude Sonnet 5' },
    { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5' },
  ]),
  openai: Object.freeze([
    { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra · 最新旗艦' },
    { id: 'gpt-6-astra', label: 'GPT-6 Astra · 旗艦' },
    { id: 'gpt-6-sol', label: 'GPT-6 Sol · 均衡推理' },
    { id: 'gpt-6-luna', label: 'GPT-6 Luna · 較快' },
    { id: 'gpt-5.6-sol', label: 'GPT-5.6 Sol · 旗艦' },
    { id: 'gpt-5.6-terra', label: 'GPT-5.6 Terra · 均衡' },
    { id: 'gpt-5.6-luna', label: 'GPT-5.6 Luna · 較快' },
  ]),
  gemini: Object.freeze([
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen · 最新主力' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon · 旗艦高速' },
    { id: 'gemini-4-argon', label: 'Gemini 4 Argon · 均衡推理' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon · 深度推理' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite · 免費輕量' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  ]),
  deepseek: Object.freeze([
    { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
    { id: 'deepseek-flash', label: 'DeepSeek Flash · 最新' },
    { id: 'deepseek-chat', label: 'DeepSeek Chat' },
    { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner' },
  ]),
  openrouter: Object.freeze([
    { id: 'openai/gpt-6.1-terra', label: 'OpenRouter · GPT-6.1 Terra' },
    { id: 'anthropic/claude-sonnet-5', label: 'OpenRouter · Claude Sonnet 5' },
    { id: 'google/gemini-3.8-flash', label: 'OpenRouter · Gemini 3.8 Flash' },
    { id: 'deepseek/deepseek-v4-pro', label: 'OpenRouter · DeepSeek V4 Pro' },
  ]),
  qwen: Object.freeze([
    { id: 'qwen3.8-max', label: 'Qwen 3.8 Max' },
    { id: 'qwen3.8-flash', label: 'Qwen 3.8 Flash' },
  ]),
  mistral: Object.freeze([
    { id: 'mistral-large-latest', label: 'Mistral Large' },
    { id: 'mistral-medium-latest', label: 'Mistral Medium' },
  ]),
  groq: Object.freeze([
    { id: 'openai/gpt-oss-120b', label: 'Groq · GPT OSS 120B' },
    { id: 'qwen/qwen3.8-27b', label: 'Groq · Qwen 3.8 27B' },
  ]),
  xai: Object.freeze([
    { id: 'grok-4.7', label: 'Grok 4.7' },
  ]),
});

export const CURATED_IMAGE_MODELS = Object.freeze({
  gemini: Object.freeze([
    { id: 'gemini-nano-banana-3', label: 'Nano Banana 3（最新旗艦）' },
    { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1（穩定主力・多圖參考）' },
    { id: 'gemini-3-pro-image', label: 'Nano Banana Pro（高階構圖）' },
    { id: 'gemini-3.1-flash-lite-image', label: 'Nano Banana 2 Lite（輕量極速）' },
    { id: 'gemini-3.1-flash-image', label: 'Gemini 3.1 Flash Image（相容保留）' },
  ]),
  openai: Object.freeze([
    { id: 'gpt-image-2.6-flare', label: 'GPT-Image 2.6 Flare（快速）' },
    { id: 'gpt-image-2.6-sunburst', label: 'GPT-Image 2.6 Sunburst（精細）' },
    { id: 'gpt-image-2', label: 'GPT-Image 2' },
    { id: 'gpt-image-1', label: 'GPT-Image 1' },
  ]),
  novelai: Object.freeze([
    { id: 'nai-diffusion-5-curated', label: 'NovelAI Diffusion V5 Curated（推薦）' },
    { id: 'nai-diffusion-5-full', label: 'NovelAI Diffusion V5 Full' },
    { id: 'nai-diffusion-5-full-medium', label: 'NovelAI Diffusion V5 Full Medium' },
    { id: 'nai-diffusion-4-5-curated', label: 'NovelAI Diffusion V4.5 Curated' },
    { id: 'nai-diffusion-4-5-full', label: 'NovelAI Diffusion V4.5 Full' },
  ]),
  pollinations: Object.freeze([
    { id: 'flux', label: 'Flux（標準免費）' },
    { id: 'flux-anime', label: 'Flux Anime（日系動漫）' },
    { id: 'flux-realism', label: 'Flux Realism（寫實光影）' },
    { id: 'gptimage', label: 'GPTImage（Pollinations）' },
    { id: 'turbo', label: 'Turbo（極速）' },
    { id: 'kontext', label: 'Kontext（一致性）' },
  ]),
  compatible: Object.freeze([
    { id: 'flux', label: 'Flux（相容端點預設）' },
  ]),
});

const EXCLUDED_MODEL_RE = /(?:^|[-_/:])(tts|whisper|embedding|embed|moderation|realtime|transcribe|audio|speech|rerank|babbage|davinci|sora|veo|lyria|aqa)(?:$|[-_/:0-9])/i;
// 不含 turbo（已由開頭 pollinations 分流處理），避免 gpt-4-turbo / qwen-turbo 誤判為生圖模型
const IMAGE_MODEL_RE = /(?:imagen|nano-banana|gpt-image|dall-e|flux|stable-diffusion|sdxl|sd3|nai-diffusion|kontext|-image(?:$|[-_]))/i;

function normalizeEntry(id, label = '') {
  const cleanId = String(id || '').trim();
  const cleanLabel = String(label || '').trim() || cleanId;
  return { id: cleanId, label: cleanLabel };
}

function getCuratedList(map, provider) {
  const list = map[provider];
  return Array.isArray(list) ? list.map((item) => normalizeEntry(item.id, item.label)) : [];
}

/**
 * 判斷單一模型 ID 屬於 'chat'、'image' 或應排除（null）。
 */
export function classifyModelEntry(provider, rawId, rawMeta = {}) {
  const id = String(rawId || '').trim().replace(/^models\//, '');
  if (!id || id.length > 180) return null;

  // Pollinations /models 全數為生圖模型
  if (provider === 'pollinations') {
    return 'image';
  }

  if (EXCLUDED_MODEL_RE.test(id)) return null;

  // Gemini 需排除純嵌入／AQA 等不支援 generateContent 與 generateImages 的模型
  if (provider === 'gemini' && Array.isArray(rawMeta?.supportedGenerationMethods)) {
    const methods = rawMeta.supportedGenerationMethods.map((m) => String(m));
    const canGenerateText = methods.includes('generateContent');
    const canGenerateImage = methods.includes('generateImages') || methods.includes('predict');
    if (!canGenerateText && !canGenerateImage) return null;
    if (canGenerateImage && !canGenerateText) return 'image';
  }

  if (IMAGE_MODEL_RE.test(id)) return 'image';

  const modality = String(rawMeta?.architecture?.modality || '').toLowerCase();
  if (modality.includes('->image') && !modality.includes('->text')) return 'image';

  // OpenAI 僅收錄已知對話或推理前綴，避免大量內部微調或舊版雜訊模型
  if (provider === 'openai') {
    if (/^(?:gpt-|o[13456](?:-|$)|chatgpt-)/i.test(id)) return 'chat';
    return null;
  }

  if (provider === 'anthropic') {
    if (/^claude-/i.test(id)) return 'chat';
    return null;
  }

  if (provider === 'gemini') {
    if (/^gemini-/i.test(id)) return 'chat';
    return null;
  }

  return 'chat';
}

function mergeWithCurated(liveList, curatedList, { maxItems = 60 } = {}) {
  const curatedMap = new Map(curatedList.map((item) => [item.id, item]));
  const seen = new Set();
  const merged = [];

  for (const item of liveList) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    const curated = curatedMap.get(item.id);
    merged.push({
      id: item.id,
      label: curated?.label || item.label || item.id,
    });
    if (merged.length >= maxItems) break;
  }

  for (const item of curatedList) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
    if (merged.length >= maxItems) break;
  }

  return merged;
}

/**
 * 解析各供應商 `/models` 回應，拆分為 { chat, image } 陣列。
 */
export function parseProviderModelsResponse(provider, payload) {
  const chat = [];
  const image = [];

  if (!payload || (typeof payload !== 'object' && !Array.isArray(payload))) {
    return { chat, image };
  }

  let rawItems = [];
  if (Array.isArray(payload)) {
    rawItems = payload;
  } else if (Array.isArray(payload.models)) {
    rawItems = payload.models;
  } else if (Array.isArray(payload.data)) {
    rawItems = payload.data;
  }

  // 依建立時間由新到舊排序（若有 created / created_at）
  const sorted = [...rawItems].sort((a, b) => {
    const ta = Number(a?.created || 0) || (a?.created_at ? Date.parse(a.created_at) : 0) || 0;
    const tb = Number(b?.created || 0) || (b?.created_at ? Date.parse(b.created_at) : 0) || 0;
    return tb - ta;
  });

  const seenChat = new Set();
  const seenImage = new Set();

  for (const raw of sorted) {
    const isString = typeof raw === 'string';
    const rawId = isString ? raw : (raw?.id || raw?.name || raw?.model || '');
    const id = String(rawId || '').trim().replace(/^models\//, '');
    if (!id) continue;

    const kind = classifyModelEntry(provider, id, isString ? {} : raw);
    if (!kind) continue;

    const label = isString ? id : String(raw?.displayName || raw?.display_name || raw?.name || id).replace(/^models\//, '');
    const entry = normalizeEntry(id, label);

    if (kind === 'image') {
      if (!seenImage.has(entry.id)) {
        seenImage.add(entry.id);
        image.push(entry);
      }
    } else if (!seenChat.has(entry.id)) {
      seenChat.add(entry.id);
      chat.push(entry);
    }
  }

  return { chat, image };
}

function buildProviderModelsEndpoint(provider, { apiKey = '', baseUrl = '' } = {}) {
  const cleanBase = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (provider === 'gemini') {
    const base = cleanBase || 'https://generativelanguage.googleapis.com';
    const sep = base.includes('?') ? '&' : '?';
    return {
      url: `${base}/v1beta/models${sep}pageSize=100`,
      headers: apiKey ? { 'x-goog-api-key': apiKey } : {},
      requiresKey: true,
    };
  }
  if (provider === 'anthropic') {
    const base = cleanBase || 'https://api.anthropic.com';
    return {
      url: `${base}/v1/models`,
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      requiresKey: true,
    };
  }
  if (provider === 'pollinations') {
    return {
      url: 'https://image.pollinations.ai/models',
      headers: {},
      requiresKey: false,
    };
  }
  if (provider === 'openrouter') {
    const base = cleanBase || 'https://openrouter.ai/api/v1';
    return {
      url: `${base}/models`,
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      requiresKey: false,
    };
  }
  const openaiBases = {
    openai: 'https://api.openai.com/v1',
    deepseek: 'https://api.deepseek.com',
    groq: 'https://api.groq.com/openai/v1',
    mistral: 'https://api.mistral.ai/v1',
    xai: 'https://api.x.ai/v1',
    qwen: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  };
  const resolvedBase = cleanBase || openaiBases[provider] || '';
  if (!resolvedBase) return null;
  return {
    url: /\/models$/i.test(resolvedBase) ? resolvedBase : `${resolvedBase}/models`,
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    requiresKey: provider !== 'compatible',
  };
}

/**
 * 向單一供應商拉取最新模型清單，失敗或無金鑰時安全回傳精選保底清單。
 */
export async function fetchLiveProviderModels({
  provider,
  apiKey = '',
  baseUrl = '',
  fetchImpl = null,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const p = String(provider || '').trim().toLowerCase();
  const curatedChat = getCuratedList(CURATED_CHAT_MODELS, p);
  const curatedImage = getCuratedList(CURATED_IMAGE_MODELS, p);
  const now = Date.now();

  const endpoint = buildProviderModelsEndpoint(p, { apiKey, baseUrl });
  const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!endpoint || !fetcher || (endpoint.requiresKey && !apiKey)) {
    return {
      provider: p,
      source: 'fallback',
      chat: curatedChat,
      image: curatedImage,
      updatedAt: now,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetcher(endpoint.url, {
      method: 'GET',
      headers: { Accept: 'application/json', ...endpoint.headers },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        provider: p,
        source: 'fallback',
        chat: curatedChat,
        image: curatedImage,
        updatedAt: now,
        error: `HTTP ${res.status}`,
      };
    }
    const json = await res.json();
    const parsed = parseProviderModelsResponse(p, json);
    // OpenRouter 公開清單多達數百個模型，優先呈現精選清單並補充最新熱門前 40 筆
    const liveChatLimit = p === 'openrouter' ? 40 : 60;
    const chat = mergeWithCurated(parsed.chat.slice(0, liveChatLimit), curatedChat, { maxItems: 65 });
    const image = mergeWithCurated(parsed.image, curatedImage, { maxItems: 40 });
    return {
      provider: p,
      source: (parsed.chat.length || parsed.image.length) ? 'live' : 'fallback',
      chat,
      image,
      updatedAt: now,
    };
  } catch (err) {
    return {
      provider: p,
      source: 'fallback',
      chat: curatedChat,
      image: curatedImage,
      updatedAt: now,
      error: String(err?.message || err).slice(0, 160),
    };
  } finally {
    clearTimeout(timer);
  }
}

function keyFingerprint(apiKey) {
  const trimmed = String(apiKey || '').trim();
  if (!trimmed) return 'anon';
  return crypto.createHash('sha256').update(trimmed).digest('hex').slice(0, 10);
}

/**
 * 建立具 TTL 記憶體快取的模型目錄服務，供 Express `/api/models` 路由共用。
 */
export function createModelCatalogService({ ttlMs = DEFAULT_TTL_MS, fetchImpl = null } = {}) {
  const cache = new Map();

  async function getProviderCatalog({
    provider,
    apiKey = '',
    baseUrl = '',
    force = false,
  } = {}) {
    const p = String(provider || '').trim().toLowerCase();
    // 以金鑰雜湊前 10 碼區分具名帳號快取，避免切換帳號時誤命中舊帳號清單
    const cacheKey = `${p}::${baseUrl || ''}::${keyFingerprint(apiKey)}`;
    const hit = cache.get(cacheKey);
    if (!force && hit && (Date.now() - hit.updatedAt) < ttlMs) {
      return { ...hit, cached: true };
    }
    const fresh = await fetchLiveProviderModels({
      provider: p,
      apiKey,
      baseUrl,
      fetchImpl,
    });
    cache.set(cacheKey, fresh);
    return { ...fresh, cached: false };
  }

  async function getAllCatalogs({
    resolveCredentials = null,
    force = false,
    kind = 'all',
  } = {}) {
    const allProviders = [
      'anthropic', 'openai', 'gemini', 'deepseek', 'openrouter',
      'qwen', 'mistral', 'groq', 'xai', 'pollinations', 'novelai', 'compatible',
    ];
    const results = await Promise.all(
      allProviders.map((provider) => {
        const creds = typeof resolveCredentials === 'function' ? (resolveCredentials(provider) || {}) : {};
        return getProviderCatalog({
          provider,
          apiKey: creds.apiKey || '',
          baseUrl: creds.baseUrl || '',
          force,
        });
      }),
    );

    const chat = {};
    const image = {};
    const sources = {};
    for (const entry of results) {
      sources[entry.provider] = {
        source: entry.source,
        cached: Boolean(entry.cached),
        updatedAt: entry.updatedAt,
        ...(entry.error ? { error: entry.error } : {}),
      };
      if (kind !== 'image' && entry.chat.length) {
        chat[entry.provider] = entry.chat;
      }
      if (kind !== 'chat' && entry.image.length) {
        image[entry.provider] = entry.image;
      }
    }

    return {
      ok: true,
      updatedAt: Date.now(),
      chat,
      image,
      sources,
    };
  }

  function clearCache() {
    cache.clear();
  }

  return {
    getProviderCatalog,
    getAllCatalogs,
    clearCache,
  };
}
