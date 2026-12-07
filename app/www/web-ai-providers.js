// 網頁 AI 官網清單與模型選單資料處理模組（自 app.js 抽離以保持主程式精簡）
// 純 ES Module，不依賴特定頁面全域狀態。

export const WEB_AI_PROVIDERS = Object.freeze([
  { id: 'openai', name: 'ChatGPT', shortName: 'ChatGPT', url: 'https://chatgpt.com/auth/login' },
  { id: 'anthropic', name: 'Claude', shortName: 'Claude', url: 'https://claude.ai/login' },
  { id: 'gemini', name: 'Google Gemini', shortName: 'Gemini', url: 'https://gemini.google.com/app' },
  {
    id: 'aistudio',
    name: 'Google AI Studio',
    shortName: 'AI Studio',
    url: 'https://aistudio.google.com/prompts/new_chat?model=gemini-3.5-flash-lite',
  },
  { id: 'deepseek', name: 'DeepSeek', shortName: 'DeepSeek', url: 'https://chat.deepseek.com/' },
  { id: 'grok', name: 'Grok', shortName: 'Grok', url: 'https://grok.com/' },
  { id: 'qwen', name: 'Qwen', shortName: 'Qwen', url: 'https://chat.qwen.ai/' },
  { id: 'mistral', name: 'Mistral Le Chat', shortName: 'Mistral', url: 'https://chat.mistral.ai/chat' },
  { id: 'copilot', name: 'Microsoft Copilot', shortName: 'Copilot', url: 'https://copilot.com/' },
  { id: 'perplexity', name: 'Perplexity', shortName: 'Perplexity', url: 'https://www.perplexity.ai/' },
  { id: 'meta', name: 'Meta AI', shortName: 'Meta AI', url: 'https://www.meta.ai/' },
  { id: 'kimi', name: 'Kimi', shortName: 'Kimi', url: 'https://www.kimi.com/' },
  { id: 'glm', name: 'Z.ai / GLM', shortName: 'Z.ai', url: 'https://chat.z.ai/' },
  { id: 'doubao', name: 'Doubao (豆包)', shortName: 'Doubao', url: 'https://www.doubao.com/' },
]);

export const WEB_AI_URL = Object.fromEntries(WEB_AI_PROVIDERS.map((item) => [item.id, item.url]));

export function normalizeWebAIProvider(id) {
  return WEB_AI_PROVIDERS.some((item) => item.id === id) ? id : 'openai';
}

export function webAIProviderName(id) {
  return WEB_AI_PROVIDERS.find((item) => item.id === normalizeWebAIProvider(id))?.name || 'ChatGPT';
}

export function webAIProviderShortName(id) {
  const item = WEB_AI_PROVIDERS.find((p) => p.id === normalizeWebAIProvider(id));
  return item?.shortName || item?.name || 'ChatGPT';
}

export function fillWebAIProviderSelect(select, selected) {
  if (!select) return;
  const current = normalizeWebAIProvider(selected);
  select.replaceChildren(
    ...WEB_AI_PROVIDERS.map((item) => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.name;
      return option;
    }),
  );
  select.value = current;
}

export function webModelCacheKey(provider, mode) {
  return `${normalizeWebAIProvider(provider)}::${mode === 'external' ? 'external' : 'embedded'}`;
}

export function normalizeWebModelList(result) {
  const raw = Array.isArray(result) ? result : (Array.isArray(result?.models) ? result.models : []);
  const models = [
    ...new Set(
      raw
        .map((item) => String(item && typeof item === 'object' ? (item.name || item.label || item.model || '') : (item || '')).trim())
        .filter((item) => item && item.length <= 120),
    ),
  ].slice(0, 50);
  const current = String(result && !Array.isArray(result) ? (result.current || result.label || '') : '').trim().slice(0, 120);
  return { models, current };
}

export function normalizeManualWebModelNames(value) {
  const raw = Array.isArray(value) ? value : String(value || '').split(/[\n,，;；]+/);
  const models = [];
  for (const item of raw) {
    const name = String(item || '')
      .replace(/^[\s•·*\-–—]+/, '')
      .replace(/^\d+[.)、]\s+/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
    if (!name || models.includes(name)) continue;
    models.push(name);
    if (models.length >= 50) break;
  }
  return models;
}

export function mergeManualWebModels(info, manual = []) {
  const raw = info && typeof info === 'object' ? info : {};
  const live = (Array.isArray(raw.models) ? raw.models : [])
    .map((item) => String(item || '').trim())
    .filter((item) => item && item.length <= 120);
  const manualList = Array.isArray(manual) ? manual : [];
  const models = [...new Set([...manualList, ...live])].slice(0, 80);
  const liveCurrent = String(raw.current || '').trim().slice(0, 120);
  return {
    ...raw,
    models,
    current: models.includes(liveCurrent) ? liveCurrent : (models[0] || ''),
    manualCount: manualList.length,
    hasLiveCurrent: Boolean(liveCurrent && models.includes(liveCurrent)),
  };
}
