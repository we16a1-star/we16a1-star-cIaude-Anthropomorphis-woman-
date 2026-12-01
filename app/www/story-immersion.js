// story-immersion.js — 故事進行中的沉浸層
// 1. 每句台詞柔和淡入，搭配既有情緒立繪與配音節奏
// 2. 旁白出現明確場景關鍵詞時，聯動場景包（畫面＋BGM＋光影）
// 3. 「演出時自動收起 HUD」改為設定項目（預設關閉，保留 HUD／工具列）
// 全部只在故事畫面運作，不改寫存檔。

const HUD_AUTO_KEY = 'claude_novel_story_hud_auto_v1';

const SCENE_RULES = [
  { key: 'rainy-night', re: /(暴雨|下雨|雨聲|細雨|雨夜|rain|storm|downpour)/i },
  { key: 'soft-morning', re: /(清晨|早晨|晨光|朝陽|morning|sunrise|dawn)/i },
  { key: 'evening-reading', re: /(傍晚|黃昏|夕陽|暮色|dusk|sunset|evening)/i },
  { key: 'night', re: /(深夜|夜裡|晚上|夜晚|night|midnight)/i },
  { key: 'default', re: /(白天|日間|書庫|閱覽室|圖書館|day|library)/i }
];

const noop = () => {};

export function getHudAutoHide() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(HUD_AUTO_KEY) !== null) {
      return localStorage.getItem(HUD_AUTO_KEY) === 'true';
    }
  } catch (_) {}
  return false;
}

export function setHudAutoHide(on) {
  const next = Boolean(on);
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(HUD_AUTO_KEY, String(next)); } catch (_) {}
  return next;
}

export function mountHudSetting(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return null;
  const body = doc.querySelector?.('.vn-settings-section[data-section="visual"] .vn-settings-body');
  if (!body || doc.getElementById('vnStoryHudAuto')) return doc.getElementById('vnStoryHudAuto') || null;
  const en = doc.documentElement?.lang === 'en';
  const row = doc.createElement('div');
  row.className = 'vn-audio-row';
  const label = doc.createElement('label');
  label.className = 'vn-voice-subcheck';
  const cb = doc.createElement('input');
  cb.type = 'checkbox';
  cb.id = 'vnStoryHudAuto';
  cb.checked = getHudAutoHide();
  cb.onchange = () => { setHudAutoHide(cb.checked); try { bindStoryImmersion({ doc }).refreshHudSetting(); } catch (_) {} };
  label.append(cb, doc.createTextNode(en ? ' Hide HUD during line performance (off by default)' : ' 演出時自動收起 HUD（預設關閉）'));
  row.append(label);
  body.append(row);
  return cb;
}

export function bindStoryImmersion({ doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!doc) return { onLine: noop, onFinish: noop, dispose: noop };
  const tab = doc.getElementById('tab-story');
  if (!tab) return { onLine: noop, onFinish: noop, dispose: noop };
  let lastScene = '';

  const setPerforming = (on) => tab.classList.toggle('story-performing', Boolean(on) && getHudAutoHide());

  function onLine(text) {
    setPerforming(true);
    const el = doc.getElementById('dialogueText');
    if (el) {
      el.classList.remove('is-line-in');
      void el.offsetWidth;
      el.classList.add('is-line-in');
    }
    const line = String(text || '');
    if (!line) return;
    const hit = SCENE_RULES.find(rule => rule.re.test(line));
    const stage = doc.querySelector('.vn-stage');
    if (!hit || !stage || hit.key === lastScene || stage.dataset.sceneKey === hit.key) return;
    lastScene = hit.key;
    try { window.__storyArt?.applyScenePack?.(hit.key); } catch (_) {}
  }

  function onFinish() {
    setPerforming(false);
    lastScene = '';
  }

  return {
    onLine,
    onFinish,
    mountHudSetting: () => mountHudSetting(doc),
    refreshHudSetting: () => setPerforming(false),
    dispose() { setPerforming(false); lastScene = ''; }
  };
}
