// story-immersion.js — 故事進行中的沉浸層（不需要任何開關）
// 1. 逐句演出時自動收起 HUD，句尾／需操作時浮現
// 2. 每句台詞柔和淡入，搭配既有情緒立繪與配音節奏
// 3. 旁白出現明確場景關鍵詞時，聯動場景包（畫面＋BGM＋光影）
// 全部只在故事畫面運作，不新增設定欄位、不改寫存檔。

const SCENE_RULES = [
  { key: 'rainy-night', re: /(暴雨|下雨|雨聲|細雨|雨夜|rain|storm|downpour)/i },
  { key: 'soft-morning', re: /(清晨|早晨|晨光|朝陽|morning|sunrise|dawn)/i },
  { key: 'evening-reading', re: /(傍晚|黃昏|夕陽|暮色|dusk|sunset|evening)/i },
  { key: 'night', re: /(深夜|夜裡|晚上|夜晚|night|midnight)/i },
  { key: 'default', re: /(白天|日間|書庫|閱覽室|圖書館|day|library)/i }
];

const noop = () => {};

export function bindStoryImmersion({ doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!doc) return { onLine: noop, onFinish: noop, dispose: noop };
  const tab = doc.getElementById('tab-story');
  if (!tab) return { onLine: noop, onFinish: noop, dispose: noop };
  let lastScene = '';

  const setPerforming = (on) => tab.classList.toggle('story-performing', Boolean(on));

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
    dispose() { setPerforming(false); lastScene = ''; }
  };
}
