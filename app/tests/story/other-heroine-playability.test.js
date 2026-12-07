import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  HEROINE_ART,
  isDefaultClaudeName,
  getHeroineStagePortrait,
  getHeroineThemeColor,
  setCustomHeroineThemeColor,
  clearCustomHeroineThemeColor,
  buildHeroineCarryState,
  buildWebEventClause,
  buildServerSystemIdentityLine,
  buildServerEventNote,
} from '../../www/heroine-art.js';
import {
  HEROINE_VOICE_PROFILES,
  resolveHeroineVoiceProfile,
  computeGlassyProsody,
  DEFAULT_VOICE_CONFIG,
  VoicePlayer,
} from '../../www/voice-tts.js';

const here = dirname(fileURLToPath(import.meta.url));
const wwwDir = join(here, '..', '..', 'www');
const serverPath = join(here, '..', '..', 'server', 'server.js');

test('非 Claude 角色判定與官方舞台立繪解析涵蓋 7 位 AI 娘與自訂角', () => {
  assert.equal(isDefaultClaudeName(''), true);
  assert.equal(isDefaultClaudeName('Claude娘'), true);
  assert.equal(isDefaultClaudeName('克勞德'), true);
  assert.equal(isDefaultClaudeName('Claude-chan'), true);

  const nonClaudeNames = [
    ['GPT娘', 'assets/ai-girls/stage/gpt_dragon.webp'],
    ['DeepSeek娘', 'assets/ai-girls/stage/deepseek_whale.webp'],
    ['Gemini娘', 'assets/ai-girls/stage/gemini_starcat.webp'],
    ['千問娘', 'assets/ai-girls/stage/qwen_fan.webp'],
    ['Kimi娘', 'assets/ai-girls/stage/kimi_prism.webp'],
    ['Grok娘', 'assets/ai-girls/stage/grok_vampaxe.webp'],
    ['GLM娘', 'assets/ai-girls/stage/glm_z.webp'],
    ['Z娘', 'assets/ai-girls/stage/glm_z.webp'],
  ];

  for (const [name, expectedStage] of nonClaudeNames) {
    assert.equal(isDefaultClaudeName(name), false, `${name} 不應被判為預設 Claude娘`);
    assert.equal(getHeroineStagePortrait(name), expectedStage, `${name} 應解析至官方透明舞台立繪`);
  }

  assert.equal(isDefaultClaudeName('星璃'), false);
  assert.equal(getHeroineStagePortrait('星璃'), '');
  assert.equal(getHeroineStagePortrait('Claude娘'), '');
  assert.equal(Object.keys(HEROINE_ART).length, 8);
});

test('buildHeroineCarryState 保留開局／臨時對話／重開所需的全部角色與世界欄位', () => {
  const src = {
    characterName: '千問娘',
    characterProfile: '你是「千問娘」',
    characterPortrait: 'data:image/png;base64,AAA',
    customPortraitTransparent: true,
    claudePersonaMode: 'standard',
    worldSetting: '青花棋院',
    storyTemplate: '古風棋局互動',
    characterSheet: { name: '千問娘' },
    characterCards: [{ id: 'c1', name: 'Kimi娘' }],
    characterCardIds: ['c1'],
    worldBook: [{ id: 'w1', keys: ['棋盤'], content: '青花九路棋盤' }],
    authorNote: '保持古韻優雅',
    promptTweaks: { rulesOff: [] },
    history: [{ role: 'user', text: '不應帶走舊歷史' }],
  };
  const carried = buildHeroineCarryState(src);
  assert.equal(carried.characterName, '千問娘');
  assert.equal(carried.characterProfile, '你是「千問娘」');
  assert.equal(carried.characterPortrait, 'data:image/png;base64,AAA');
  assert.equal(carried.customPortraitTransparent, true);
  assert.equal(carried.worldSetting, '青花棋院');
  assert.deepEqual(carried.characterCardIds, ['c1']);
  assert.equal('history' in carried, false, '不應挾帶舊回合歷史');
});

test('buildWebEventClause 隔離非 Claude 角色不輸出 Claude 專屬 CG eventFlag 規則', () => {
  const claudeZh = buildWebEventClause(true, 'zh', ['moon_bird']);
  assert.match(claudeZh, /moon_bird/);
  assert.match(claudeZh, /36455/);

  const otherZh = buildWebEventClause(false, 'zh', ['moon_bird']);
  assert.equal(otherZh, 'eventFlag 一律設為 null。');
  assert.doesNotMatch(otherZh, /moon_bird|36455|goodnight/);

  const otherEn = buildWebEventClause(false, 'en', ['moon_bird']);
  assert.equal(otherEn, 'eventFlag must be null.');
});

test('後端系統身分與輸出契約依角色名稱隔離，非 Claude 角色不混入 Claude娘身分或專屬旗標', () => {
  const sysQwen = buildServerSystemIdentityLine('千問娘');
  assert.match(sysQwen, /平常以 千問娘的身分互動/);
  assert.match(sysQwen, /AI 扮演的 千問娘/);
  assert.doesNotMatch(sysQwen, /Claude娘/);

  const evQwenZh = buildServerEventNote(false, 'zh');
  assert.match(evQwenZh, /eventFlag 一律設為 null/);
  assert.doesNotMatch(evQwenZh, /moon_bird|outing_memory|magic_touch/);

  const evQwenEn = buildServerEventNote(false, 'en');
  assert.match(evQwenEn, /eventFlag must be null/);

  const sysCustom = buildServerSystemIdentityLine('星璃');
  assert.match(sysCustom, /平常以 星璃的身分互動/);
  assert.doesNotMatch(sysCustom, /Claude娘|克勞德|日芒/);

  const sysClaude = buildServerSystemIdentityLine('Claude娘');
  assert.match(sysClaude, /平常以 Claude娘的身分互動/);
  const evClaudeZh = buildServerEventNote(true, 'zh');
  assert.match(evClaudeZh, /moon_bird/);

  const serverSrc = readFileSync(serverPath, 'utf8');
  assert.ok(serverSrc.includes('buildServerSystemIdentityLine(characterName)'), 'server.js 應使用動態角色身分指令');
  assert.ok(serverSrc.includes('buildServerEventNote(isDefaultClaude,language)'), 'server.js 應使用動態 eventFlag 輸出契約');
  assert.ok(!serverSrc.includes("const SYSTEM='扮演沉浸式小說主持人"), 'server.js 不應再保留硬編碼 Claude娘 的 SYSTEM 常數');
});

test('靜態接線：art-plan.css／story-art.js／wait-interlude.js／multi-char-system.js 全階段隔離非 Claude 角色', () => {
  const artCss = readFileSync(join(wwwDir, 'art-plan.css'), 'utf8');
  assert.ok(
    artCss.includes('#app #tab-story.has-custom-portrait .story-default-art'),
    'art-plan.css 應於全階段（含開局畫面與首回合）隱藏 Claude 底圖避免雙人物重疊',
  );
  assert.ok(
    artCss.includes('#app #tab-story.no-custom-portrait-image .story-portrait'),
    '無上傳立繪的自訂角應隱藏預設 Claude 立繪與畫布',
  );

  const storyArtSrc = readFileSync(join(wwwDir, 'story-art.js'), 'utf8');
  assert.ok(storyArtSrc.includes("tab.classList.contains('is-non-claude-heroine')"));

  const waitSrc = readFileSync(join(wwwDir, 'wait-interlude.js'), 'utf8');
  assert.ok(waitSrc.includes("tab.classList.contains('is-non-claude-heroine')"));

  const multiCharSrc = readFileSync(join(wwwDir, 'multi-char-system.js'), 'utf8');
  assert.ok(
    !multiCharSrc.includes("|| 'assets/ai-girls/glm-z.jpg';"),
    '建立空白自訂角色時不可無條件誤套 GLM娘圖片',
  );
  assert.ok(
    !multiCharSrc.includes("activeTemplateAvatarPath = 'assets/ai-girls/glm-z.jpg';"),
    '清除頭像或套用空白範本時不可誤帶入 GLM娘圖片',
  );
});

test('選角介面與開局動線優化：預覽鎖定大廳、鍵盤導覽、一鍵開局、進階收合與暫停角色名同步', () => {
  const multiCharSrc = readFileSync(join(wwwDir, 'multi-char-system.js'), 'utf8');
  assert.ok(multiCharSrc.includes('traits: Object.freeze(['), '選角大廳應提供角色特色徽章');
  assert.ok(multiCharSrc.includes('gal-col-active-ribbon'), '選角大廳應標示目前女主徽章');
  assert.ok(multiCharSrc.includes('galDockStartNowBtn'), '選角大廳應提供以她立即開局按鈕');
  assert.ok(multiCharSrc.includes("colBtn.onclick = () => updateGalOverlayPreview(sid);"), '單擊角色卡應僅切換預覽而不直接關閉大廳');
  assert.ok(multiCharSrc.includes("colBtn.ondblclick = () => confirmGalOverlaySelection(sid"), '雙擊角色卡應可快速確認切換');
  assert.ok(multiCharSrc.includes('getQuickHeroineChips'), '快選膠囊應涵蓋全 8 位含 GLM娘 女主');
  assert.ok(multiCharSrc.includes('openingCustomHeroineBtn'), '開局焦點卡應提供空白自訂角入口');
  assert.ok(multiCharSrc.includes('showHeroineToast'), '切換女主應顯示非阻斷浮動提示');

  const appSrc = readFileSync(join(wwwDir, 'app.js'), 'utf8');
  assert.ok(appSrc.includes('openingContinueCard') || appSrc.includes('opening-continue-card'), '開局有舊檔時應置頂續玩卡');
  assert.ok(appSrc.includes('openingAdvancedBox'), '開局低頻設定應收納於進階設定折疊區並附即時摘要');
  assert.ok(appSrc.includes('web-advanced-config'), '網頁待辦繁雜細項應收納進可展開區塊並前置開啟官網／貼上回覆');
  assert.ok(appSrc.includes('#storyExitScreen .story-exit-kicker'), '暫停畫面應隨目前女主角更新人物名稱');
  assert.ok(appSrc.includes("if(storyExited){event.preventDefault();$('resumeStoryBtn')?.click();return;}"), '暫停畫面應支援 Escape 恢復故事');

  const vnImmersionSrc = readFileSync(join(wwwDir, 'vn-immersion.js'), 'utf8');
  assert.ok(vnImmersionSrc.includes('八人選角大廳'), '快捷鍵說明應同步為八人選角大廳');
  assert.ok(vnImmersionSrc.includes('千問娘圍棋'), '快捷鍵說明應反映千問娘圍棋');
  assert.ok(
    vnImmersionSrc.includes("startScroll.querySelector('#openingAdvancedBox .opening-adv-body')"),
    '開局字體大小調節應收納於進階設定折疊區以免開局面板過度擁擠',
  );

  assert.ok(multiCharSrc.includes('openingHeroineAvatarBtn') || multiCharSrc.includes('opening-heroine-avatar-strip'), '開局入口應提供精簡頭像圓環快速切換條與懸浮提示');
  assert.ok(multiCharSrc.includes("startAiRow.insertAdjacentElement('beforebegin', box)"), '開局本局女主角選角入口應置頂於 AI 選擇列之前');
  assert.ok(multiCharSrc.includes('is-current-state'), '選角大廳預覽目前已啟用女主時應區分主從按鈕狀態');
  assert.ok(multiCharSrc.includes("e.key === 'ArrowDown'"), '選角大廳 4x2 網格應支援上下鍵盤導覽');

  const editorialCss = readFileSync(join(wwwDir, 'claude-editorial.css'), 'utf8');
  assert.ok(editorialCss.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), '選角大廳桌面端應採 4x2 全景格線避免卡片文字截斷');
  assert.ok(editorialCss.includes('@keyframes galSelectShellIn'), '選角大廳應具備進場過渡動畫');
  assert.ok(editorialCss.includes('#mcNewAvatarPreview:not([src])'), '無圖自訂角應有典雅虛線佔位預覽框');
});

test('多女主語音差異化與 app.js 模組抽離回歸保護：8 位女主皆有獨立參數且 Claude 基準不變', () => {
  const keys = ['default_claude', 'gpt_dragon', 'gemini_starcat', 'glm_z', 'kimi_prism', 'deepseek_whale', 'qwen_fan', 'grok_vampaxe'];
  for (const id of keys) {
    assert.ok(HEROINE_VOICE_PROFILES[id], `HEROINE_VOICE_PROFILES 應包含 ${id}`);
  }
  const claudeProfile = resolveHeroineVoiceProfile('Claude娘');
  assert.equal(claudeProfile.pitchOffset, 0);
  assert.equal(claudeProfile.rateMul, 1.0);
  const claudeProsody = computeGlassyProsody(DEFAULT_VOICE_CONFIG, 'neutral', 'Claude娘');
  assert.equal(claudeProsody.rate, 1.0);
  assert.equal(claudeProsody.pitch, 1.06);

  const geminiProsody = computeGlassyProsody(DEFAULT_VOICE_CONFIG, 'neutral', 'Gemini娘');
  const grokProsody = computeGlassyProsody(DEFAULT_VOICE_CONFIG, 'neutral', 'Grok娘');
  assert.ok(geminiProsody.pitch > claudeProsody.pitch, 'Gemini娘音高應略高於 Claude 基準');
  assert.ok(grokProsody.pitch < claudeProsody.pitch, 'Grok娘音高應略低於 Claude 基準');

  const player = new VoicePlayer();
  player.setActiveCharacter('GLM娘');
  assert.equal(player.getSnapshot().activeCharacter, 'GLM娘');

  const appSrc = readFileSync(join(wwwDir, 'app.js'), 'utf8');
  const lineCount = appSrc.split('\n').length;
  assert.ok(lineCount < 7900, `app.js 抽離模組後應低於 7900 行（目前 ${lineCount} 行）`);
  assert.ok(appSrc.includes("from './web-ai-providers.js'"), 'app.js 應匯入 web-ai-providers.js');
  assert.ok(appSrc.includes("from './ui-zoom-text.js'"), 'app.js 應匯入 ui-zoom-text.js');
  assert.ok(appSrc.includes('webAIProviderShortName('), 'updateAiPicker 應使用 webAIProviderShortName 避免窄螢幕截斷');

  // 自訂主題色 API 與雙建卡新欄位 ID 檢查
  assert.equal(setCustomHeroineThemeColor('星見紗', '#5b7cfa'), '#5B7CFA');
  assert.equal(getHeroineThemeColor('星見紗'), '#5B7CFA');
  assert.equal(setCustomHeroineThemeColor('Claude娘', '#123456'), '', '預設 Claude娘不可被自訂色覆寫');
  assert.equal(getHeroineThemeColor('Claude娘'), '');
  clearCustomHeroineThemeColor('星見紗');
  assert.equal(getHeroineThemeColor('星見紗'), '');

  const indexHtml = readFileSync(join(wwwDir, 'index.html'), 'utf8');
  for (const id of ['quickCardAppearance', 'quickCardBackground', 'quickCardCatchphrase', 'quickCardLikes', 'quickCardTaboos', 'quickCardRolePrompt', 'quickCardWorldSetting', 'quickCardThemeColor', 'quickCardVoicePitch', 'quickCardVoiceRate']) {
    assert.ok(indexHtml.includes(`id="${id}"`), `index.html 快速建卡應包含欄位 #${id}`);
  }
  const multiCharSrc = readFileSync(join(wwwDir, 'multi-char-system.js'), 'utf8');
  for (const id of ['mcNewAppearance', 'mcNewBackground', 'mcNewCatchphrase', 'mcNewLikes', 'mcNewTaboos', 'mcNewRolePrompt', 'mcNewWorldSetting', 'mcNewThemeColor', 'mcNewVoicePitch', 'mcNewVoiceRate']) {
    assert.ok(multiCharSrc.includes(`id="${id}"`), `multi-char-system.js 新增角色卡應包含欄位 #${id}`);
  }
});
