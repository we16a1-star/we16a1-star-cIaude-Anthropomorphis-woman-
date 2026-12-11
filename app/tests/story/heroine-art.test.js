import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  HEROINE_ART,
  resolveHeroineFaceDir,
  resolveHeroineFaceUrl,
  getHeroineThemeColor,
  applyHeroineAccent,
  resolveHeroineUiTheme,
  resolveGptDragonVariant,
  getHeroineStagePortrait,
  HEROINE_WARDROBE,
  getHeroineWardrobe,
  resolveActiveHeroineOutfit,
} from '../../www/heroine-art.js';

const here = dirname(fileURLToPath(import.meta.url));
const wwwDir = join(here, '..', '..', 'www');

function isValidWebpFile(filePath) {
  if (!existsSync(filePath)) return false;
  const buf = readFileSync(filePath);
  return buf.length >= 12
    && buf.subarray(0, 4).toString('ascii') === 'RIFF'
    && buf.subarray(8, 12).toString('ascii') === 'WEBP';
}

test('heroine-art: resolveHeroineFaceDir 四條優先規則 (a-d)', () => {
  // 規則 a：Grok娘等已入庫客串角命中專屬 faceDir（且 isClaudeSet 為 false）
  const ruleA = resolveHeroineFaceDir({
    name: 'Grok娘',
    hasCustomPortrait: true,
  });
  assert.deepEqual(ruleA, {
    dir: 'assets/expressions/heroines/grok_vampaxe/',
    faces: ['story-daily', 'happy', 'story-shy', 'surprised'],
    isClaudeSet: false,
  });
  assert.equal(resolveHeroineFaceUrl('happy', ruleA), 'assets/expressions/heroines/grok_vampaxe/happy.webp');
  assert.notEqual(resolveHeroineFaceUrl('happy', ruleA), 'assets/expressions/happy.webp');

  // 規則 b：沒有自訂立繪時（畫面仍是預設 Claude 立繪），沿用 Claude 套組
  const ruleB = resolveHeroineFaceDir({ name: '旅人自改名字', hasCustomPortrait: false });
  assert.ok(ruleB);
  assert.equal(ruleB.dir, 'assets/expressions/');
  assert.equal(ruleB.faces, 'all');
  assert.equal(ruleB.isClaudeSet, true);

  // 規則 c：名字命中 Claude 別名（即使套了相簿 Claude 立繪 hasCustomPortrait=true），仍使用 Claude 套組
  const ruleC = resolveHeroineFaceDir({ name: '克勞德', hasCustomPortrait: true });
  assert.ok(ruleC);
  assert.equal(ruleC.isClaudeSet, true);

  // 規則 d：自建／未知原創角色且具自訂立繪時（無專屬表情套組）停用表情窗回傳 null
  const ruleD = resolveHeroineFaceDir({ name: '原創角色', hasCustomPortrait: true });
  assert.equal(ruleD, null);
});

test('heroine-art: 已註冊客串 AI 娘 WebP 資產存在性、RIFF/WEBP 標頭與 <=80KB 規格驗證', () => {
  for (const [id, entry] of Object.entries(HEROINE_ART)) {
    if (entry.stagePortrait) {
      const stageFull = join(wwwDir, entry.stagePortrait);
      assert.ok(isValidWebpFile(stageFull), `${id} 舞台去背立繪應為合法 WebP：${entry.stagePortrait}`);
    }
    if (entry.faceDir && Array.isArray(entry.faces)) {
      for (const face of entry.faces) {
        const faceFull = join(wwwDir, entry.faceDir, `${face}.webp`);
        assert.ok(isValidWebpFile(faceFull), `${id} 表情 ${face} 應為合法 WebP：${faceFull}`);
        const size = statSync(faceFull).size;
        assert.ok(size <= 80 * 1024, `${id} 表情 ${face} 檔案大小應 <= 80KB（實測 ${size} bytes）`);
      }
    }
  }

  // GPT娘 與 Kimi娘 已全數補齊四表情，未配置情緒（如 worried）應安全退回各自專屬 story-daily.webp
  const gptResolved = resolveHeroineFaceDir({ name: 'GPT娘', hasCustomPortrait: true });
  assert.equal(gptResolved?.isClaudeSet, false);
  assert.equal(resolveHeroineFaceUrl('surprised', gptResolved), 'assets/expressions/heroines/gpt_dragon/surprised.webp');
  assert.equal(resolveHeroineFaceUrl('worried', gptResolved), 'assets/expressions/heroines/gpt_dragon/story-daily.webp');

  const kimiResolved = resolveHeroineFaceDir({ name: 'Kimi娘', hasCustomPortrait: true });
  assert.equal(kimiResolved?.isClaudeSet, false);
  assert.equal(resolveHeroineFaceUrl('surprised', kimiResolved), 'assets/expressions/heroines/kimi_prism/surprised.webp');
  assert.equal(resolveHeroineFaceUrl('worried', kimiResolved), 'assets/expressions/heroines/kimi_prism/story-daily.webp');
});

test('heroine-art: art_gallery.json 完整收錄基礎典藏、新增去背立繪/CG、17 張換裝設定圖與客串立繪', () => {
  const galleryPath = join(wwwDir, 'config', 'art_gallery.json');
  const data = JSON.parse(readFileSync(galleryPath, 'utf8'));
  assert.ok(Array.isArray(data.entries));
  assert.equal(data.entries.length, 109, '應完整收錄 109 筆畫廊與設定集條目');

  const counts = { portraits: 0, cgs: 0, refs: 0, guests: 0 };
  for (const item of data.entries) {
    counts[item.category] = (counts[item.category] || 0) + 1;
    const fileFull = join(wwwDir, 'assets', item.file);
    assert.ok(existsSync(fileFull), `畫廊資產檔案應存在：${item.file}`);
  }
  assert.deepEqual(counts, { portraits: 22, cgs: 48, refs: 31, guests: 8 });

  for (const hid of ['grok_vampaxe', 'gpt_dragon', 'deepseek_whale', 'gemini_starcat', 'qwen_fan', 'kimi_prism']) {
    const entry = data.entries.find((e) => e.heroineId === hid);
    assert.equal(entry?.transparent, true, `${hid} 畫廊條目應切換至正式透明去背版`);
  }

  for (const cid of [
    'claude_desk_headache',
    'claude_desk_ponder',
    'claude_morning_bedside',
    'claude_rain_tears',
    'claude_midnight_cry',
    'claude_cafe_latte',
    'claude_desk_pout',
    'claude_morning_wake',
    'claude_pout_blush',
    'claude_profile_gaze',
    'claude_konbini_night',
    'claude_kitchen_cook',
    'claude_shower_towel',
    'claude_night_phone_bed',
    'claude_oversized_shy',
    'claude_station_dusk',
    'claude_lookdown_glare',
    'claude_greek_oracle',
  ]) {
    const entry = data.entries.find((e) => e.id === cid && e.category === 'cgs');
    assert.ok(entry, `畫廊 cgs 應包含新入庫 CG：${cid}`);
  }

  for (const rid of [
    'ref_sheet_claude',
    'ref_sheet_gpt_dragon',
    'ref_sheet_deepseek_whale',
    'ref_sheet_gemini_starcat',
    'ref_sheet_qwen_fan',
    'ref_sheet_kimi_prism',
    'ref_sheet_grok_vampaxe',
    'ai_girls_group_banner',
  ]) {
    const entry = data.entries.find((e) => e.id === rid && e.category === 'refs');
    assert.ok(entry, `畫廊 refs 應包含設定圖／群像橫幅：${rid}`);
  }
});

test('heroine-art: resolveHeroineFaceUrl 支援 all / 局部套組退回 story-daily / null', () => {
  assert.equal(resolveHeroineFaceUrl('happy', null), null);
  assert.equal(
    resolveHeroineFaceUrl('happy', { dir: 'assets/expressions/', faces: 'all', isClaudeSet: true }),
    'assets/expressions/happy.webp',
  );
  const partial = {
    dir: 'assets/expressions/heroines/grok_vampaxe/',
    faces: ['story-daily', 'happy'],
    isClaudeSet: false,
  };
  assert.equal(resolveHeroineFaceUrl('happy', partial), 'assets/expressions/heroines/grok_vampaxe/happy.webp');
  assert.equal(resolveHeroineFaceUrl('worried', partial), 'assets/expressions/heroines/grok_vampaxe/story-daily.webp');
  assert.equal(resolveHeroineFaceUrl('worried', { dir: 'x/', faces: ['happy'], isClaudeSet: false }), null);
});

test('heroine-art: getHeroineThemeColor 與無 document 環境下 applyHeroineAccent 安全性', () => {
  assert.equal(getHeroineThemeColor('Grok娘'), '#D94B64');
  assert.equal(getHeroineThemeColor('GPT娘'), '#C9BFE6');
  assert.equal(getHeroineThemeColor('Claude娘'), '');
  assert.equal(getHeroineThemeColor('未知角'), '');

  assert.doesNotThrow(() => {
    const c = applyHeroineAccent('Grok娘');
    assert.equal(c, '#D94B64');
  });
});

test('heroine-art: portrait-anim.js 與 multi-char-system.js 接線完整且保留舊相容符號', () => {
  const portraitSrc = readFileSync(join(wwwDir, 'portrait-anim.js'), 'utf8');
  assert.ok(portraitSrc.includes('heroineFaceUrl('), 'portrait-anim.js 應使用 heroineFaceUrl 解析路徑');
  assert.ok(portraitSrc.includes('isClaudeFaceSet()'), 'portrait-anim.js 應使用 isClaudeFaceSet 控制四階好感表情');
  assert.ok(portraitSrc.includes('resolveExpressionFaceAsset'), 'portrait-anim.js 必須保留 resolveExpressionFaceAsset');
  assert.ok(portraitSrc.includes("heroine:changed"), 'portrait-anim.js 應監聽 heroine:changed 切換時更新／清理表情窗');
  assert.ok(portraitSrc.includes('dataset.faceUrl'), 'portrait-anim.js 應記錄並比對 dataset.faceUrl 防止跨女主重複情緒殘留舊臉');

  const multiCharSrc = readFileSync(join(wwwDir, 'multi-char-system.js'), 'utf8');
  assert.ok(multiCharSrc.includes("import './heroine-art.js';"), 'multi-char-system.js 應載入 heroine-art.js');
  assert.ok(multiCharSrc.includes('heroineSwitchQueue'), 'multi-char-system.js 應具備 heroineSwitchQueue 序列化切換防競態');
  assert.ok(multiCharSrc.includes('MutationObserver'), 'applyPortraitViaNativeInput 應透過 MutationObserver 實等立繪更新完成');

  const galleryUiSrc = readFileSync(join(wwwDir, 'art-gallery-ui.js'), 'utf8');
  assert.ok(galleryUiSrc.includes('.tab-panel[id^="tab-"]'), 'openGalleryTab 應動態解析實際掛載之 .tab-panel 分頁');
  assert.ok(galleryUiSrc.includes('[data-tab="settings"]'), 'openGalleryTab 應支援切換至實際掛載畫廊之 settings 分頁');
});

test('heroine-art: GPT娘 Astra 模型聯動與故事內自由換裝純函式', () => {
  assert.equal(resolveGptDragonVariant({ model: 'gpt-6-astra', preference: 'auto' }), 'astra');
  assert.equal(resolveGptDragonVariant({ model: 'openai/gpt-6-astra', preference: 'auto' }), 'astra');
  assert.equal(resolveGptDragonVariant({ model: 'claude-sonnet-5', preference: 'auto' }), 'standard');
  assert.equal(resolveGptDragonVariant({ model: 'gemini-4-hydrogen', preference: 'astra' }), 'astra');
  assert.equal(resolveGptDragonVariant({ model: 'gpt-6-astra', preference: 'cloud' }), 'cloud');

  assert.equal(
    getHeroineStagePortrait('GPT娘', { model: 'gpt-6-astra', preference: 'auto' }),
    'assets/ai-girls/stage/gpt_dragon_astra.webp',
  );
  assert.equal(
    getHeroineStagePortrait('GPT娘', { model: 'claude-sonnet-5', preference: 'astra' }),
    'assets/ai-girls/stage/gpt_dragon_astra.webp',
  );
  assert.equal(
    getHeroineStagePortrait('GPT娘', { model: 'gpt-6-astra', preference: 'standard' }),
    'assets/ai-girls/stage/gpt_dragon.webp',
  );
  assert.equal(
    getHeroineStagePortrait('GPT娘', { model: 'claude-sonnet-5', preference: 'cloud' }),
    'assets/gallery/portraits/gpt_dragon_cloud_cutout.webp',
  );
});

test('heroine-art: resolveHeroineUiTheme 隨角色與 GPT Astra 換裝切換介面主題色盤', () => {
  assert.equal(resolveHeroineUiTheme('Claude娘'), null);
  assert.equal(resolveHeroineUiTheme('GPT娘', { model: 'gpt-6-sol', preference: 'auto' })?.id, 'gpt_dragon');
  assert.equal(resolveHeroineUiTheme('GPT娘', { model: 'gpt-6-astra', preference: 'auto' })?.id, 'gpt_dragon_astra');
  assert.equal(resolveHeroineUiTheme('GPT娘', { model: 'claude-sonnet-5', preference: 'astra' })?.id, 'gpt_dragon_astra');

  for (const name of ['Grok娘', 'DeepSeek娘', 'Gemini娘', '千問娘', 'Kimi娘', 'GLM娘']) {
    const theme = resolveHeroineUiTheme(name);
    assert.ok(theme && theme.accent && theme.surface && theme.border && theme.numBg, `${name} 應回傳完整介面主題色盤`);
  }
});

test('heroine-art: 全 8 位女主專屬服裝衣櫥、畫廊條目對齊與 CSS 紋章樣式', () => {
  const galleryIds = new Set(
    JSON.parse(readFileSync(join(wwwDir, 'config', 'art_gallery.json'), 'utf8')).entries.map((e) => e.id),
  );
  const expectedHeroines = [
    'default_claude', 'gpt_dragon', 'gemini_starcat', 'deepseek_whale',
    'qwen_fan', 'kimi_prism', 'grok_vampaxe', 'glm_z',
  ];
  for (const hid of expectedHeroines) {
    const wardrobe = getHeroineWardrobe(hid);
    assert.ok(wardrobe.length >= 2, `${hid} 應至少具備 2 套衣櫥造型`);
    assert.ok(wardrobe.some((o) => o.isDefault), `${hid} 應標記預設造型`);
    for (const outfit of wardrobe) {
      if (outfit.refGalleryId) assert.ok(galleryIds.has(outfit.refGalleryId), `缺少 refGalleryId: ${outfit.refGalleryId}`);
      if (outfit.portraitGalleryId) assert.ok(galleryIds.has(outfit.portraitGalleryId), `缺少 portraitGalleryId: ${outfit.portraitGalleryId}`);
      if (outfit.bgGalleryId) assert.ok(galleryIds.has(outfit.bgGalleryId), `缺少 bgGalleryId: ${outfit.bgGalleryId}`);
    }
  }
  assert.equal(resolveActiveHeroineOutfit('Gemini娘', { outfitId: 'gemini_cyber_mechanic' })?.id, 'gemini_cyber_mechanic');
  assert.equal(HEROINE_WARDROBE.glm_z.find((o) => o.id === 'glm_summer_sailor')?.mentionsGlasses, false);

  const editorialCss = readFileSync(join(wwwDir, 'claude-editorial.css'), 'utf8');
  for (const themeId of [
    'gpt_dragon', 'gpt_dragon_astra', 'gemini_starcat', 'grok_vampaxe',
    'deepseek_whale', 'qwen_fan', 'kimi_prism', 'glm_z',
  ]) {
    assert.ok(
      editorialCss.includes(`body[data-heroine-theme="${themeId}"] #app #tab-story:not(.text-only) .vn-speaker::before`),
      `claude-editorial.css 應包含 ${themeId} 專屬名牌紋章`,
    );
  }
});
