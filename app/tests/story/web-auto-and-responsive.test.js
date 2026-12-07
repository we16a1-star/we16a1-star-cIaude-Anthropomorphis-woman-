import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  WEB_AI_PROVIDERS,
  webAIProviderShortName,
} from '../../www/web-ai-providers.js';
import { computeAutoUiZoom } from '../../www/ui-zoom-text.js';

const require = createRequire(import.meta.url);
const aiWebFlow = require('../../ai-web-flow.cjs');
const electronMainSource = readFileSync(new URL('../../electron-main.cjs', import.meta.url), 'utf8');
const vnImmersionSource = readFileSync(new URL('../../www/vn-immersion.js', import.meta.url), 'utf8');
const editorialCssSource = readFileSync(new URL('../../www/claude-editorial.css', import.meta.url), 'utf8');

test('electron-main: 無重複函式宣告且 webAutoHealth 正確同步 provider 與除錯埠', () => {
  const countMatches = (re) => (electronMainSource.match(re) || []).length;
  assert.equal(countMatches(/function\s+parseAutomationProcesses\s*\(/g), 1, 'parseAutomationProcesses 不可重複宣告');
  assert.equal(countMatches(/function\s+automationProcessesForProfileAsync\s*\(/g), 1, 'automationProcessesForProfileAsync 不可重複宣告');
  assert.equal(countMatches(/async\s+function\s+focusAutomationBrowser\s*\(/g), 1, 'focusAutomationBrowser 不可重複宣告');

  const healthStart = electronMainSource.indexOf('async function webAutoHealth(payload)');
  assert.ok(healthStart > 0, '應存在 webAutoHealth');
  const healthBody = electronMainSource.slice(healthStart, healthStart + 1600);
  assert.match(healthBody, /automationBrowserProfileDir\(provider\)/, 'webAutoHealth 應依 provider 取得設定檔目錄');
  assert.match(healthBody, /automationProviderPortBase\(provider\)/, 'webAutoHealth 應依 provider 切換預設除錯埠');
  assert.match(healthBody, /findAutomationProviderTab\(tabs,\s*url,\s*preferredAutomationTabId\(provider\),\s*provider\)/, 'findAutomationProviderTab 應傳入 provider 以辨識登入分頁');
});

test('ai-web-flow: 所有網頁自動化腳本皆可編譯且能驗證 JSON 回覆完整度', () => {
  const scripts = [
    aiWebFlow.buildHealthScript(),
    aiWebFlow.buildFillScript('測試提示詞'),
    aiWebFlow.buildPrepareFillScript('測試提示詞'),
    aiWebFlow.buildVerifyFillScript('測試提示詞'),
    aiWebFlow.buildClearScript('測試提示詞'),
    aiWebFlow.buildSubmitScript(),
    aiWebFlow.buildAppPromptClearScript(),
    aiWebFlow.buildReplyProbeScript(),
    aiWebFlow.buildLoginGateScript('gemini'),
    aiWebFlow.buildLoginGateScript('anthropic'),
    aiWebFlow.buildTemporaryChatScript('gemini', { startNew: true }),
    aiWebFlow.buildTemporaryChatScript('anthropic', { startNew: true }),
    aiWebFlow.buildTemporaryChatScript('openai', { startNew: true }),
    aiWebFlow.buildCopyClickScript(),
    aiWebFlow.buildSceneDownloadClickScript(),
  ];

  for (const script of scripts) {
    assert.doesNotThrow(() => new Function(`return (${script})`), '腳本應可正常編譯為 JS 表示式');
  }

  const validJson = JSON.stringify({
    scene: '古籍閱覽室',
    emotion: 'happy',
    narration: '「書頁剛翻開，一起看下去吧。」',
    choices: ['1', '2', '3', '4', '5', '6', '7'],
  });
  assert.equal(aiWebFlow.isCompleteWebReply(validJson), true);
  assert.equal(aiWebFlow.isCompleteWebReply('{"dialogue":"尚未寫完'), false);
  assert.ok(aiWebFlow.extractCompleteJsonObject(`\`\`\`json\n${validJson}\n\`\`\``));
});

test('vn-immersion 與 claude-editorial.css: 網頁待辦互動保護與全螢幕自適應媒體查詢齊全', () => {
  assert.match(vnImmersionSource, /#galHeroineSelectOverlay:not\(\[hidden\]\)/, '選角大廳開啟時應鎖定背後故事快捷鍵');
  assert.match(vnImmersionSource, /\.pending-turn/, '待辦面板內點擊／右鍵不應誤觸觀賞模式隱藏 UI');
  assert.match(vnImmersionSource, /has-web-pending/, '待辦面板滾輪應避開誤開對話回顧');

  assert.match(editorialCssSource, /18\.6 網頁自動化面板/, '應包含網頁自動化 Galgame 樣式整合區塊');
  assert.match(editorialCssSource, /18\.7 跨螢幕尺寸全介面自適應優化/, '應包含自適應版面區塊');
  assert.match(editorialCssSource, /@media\s*\(max-width:\s*1120px\)/);
  assert.match(editorialCssSource, /@media\s*\(max-width:\s*860px\)/);
  assert.match(editorialCssSource, /@media\s*\(max-width:\s*620px\)/);
  assert.match(editorialCssSource, /@media\s*\(max-height:\s*520px\)/);
});

test('介面清晰度防回歸：選角大廳反縮放與高解析直幅卡片、角色立繪含括比例、WebGL 解析度上限與 512px 表情圖', () => {
  const portraitAnimSource = readFileSync(new URL('../../www/portrait-anim.js', import.meta.url), 'utf8');
  const heroineArtSource = readFileSync(new URL('../../www/heroine-art.js', import.meta.url), 'utf8');
  const multiCharSource = readFileSync(new URL('../../www/multi-char-system.js', import.meta.url), 'utf8');
  const maxBackingMatch = portraitAnimSource.match(/const\s+MAX_BACKING_HEIGHT\s*=\s*(\d+)/);
  assert.ok(maxBackingMatch && Number(maxBackingMatch[1]) >= 2048, 'WebGL 立繪畫布解析度上限應至少為 2048');

  assert.match(editorialCssSource, /#galHeroineSelectOverlay\s*\{\s*zoom:\s*0\.7692308;\s*\}/, '選角大廳應抵銷 body 縮放維持 1:1 銳利');
  assert.match(editorialCssSource, /\.gal-select-panorama\.is-hires-cards/, '選角大廳應使用高解析直幅立繪模式');
  assert.match(editorialCssSource, /#tab-profile\s+#profilePortrait\s*\{[\s\S]*?object-fit:\s*contain\s*!important;/, '角色頁立繪應維持 contain 比例避免拉伸變形');

  // GLM娘（Z娘）預設自訂立繪與透明舞台立繪驗證
  assert.match(heroineArtSource, /glm_z:\s*Object\.freeze\(/, 'heroine-art.js 應註冊 glm_z 項目');
  assert.match(multiCharSource, /assets\/ai-girls\/glm-z\.jpg/, '自訂角色預設立繪應指向 assets/ai-girls/glm-z.jpg');
  for (const rel of ['../../www/assets/ai-girls/glm-z.jpg', '../../www/assets/ai-girls/stage/glm_z.webp']) {
    const buf = readFileSync(new URL(rel, import.meta.url));
    assert.ok(buf.length > 50 * 1024, `${rel} 檔案大小應正常`);
  }

  // Galgame 桌面與網頁圖標驗證（7 尺寸 ICO + PNG + JPG）
  const icoBuf = readFileSync(new URL('../../assets/icon.ico', import.meta.url));
  assert.equal(icoBuf.readUInt16LE(0), 0);
  assert.equal(icoBuf.readUInt16LE(2), 1);
  assert.equal(icoBuf.readUInt16LE(4), 7, 'icon.ico 應包含 7 組尺寸');
  const icoSizes = Array.from({ length: 7 }, (_, i) => {
    const w = icoBuf.readUInt8(6 + i * 16);
    return w === 0 ? 256 : w;
  });
  assert.deepEqual(icoSizes, [16, 24, 32, 48, 64, 128, 256], 'icon.ico 應含 16..256 完整尺寸集');
  const iconPngBuf = readFileSync(new URL('../../assets/icon.png', import.meta.url));
  assert.equal(iconPngBuf.subarray(0, 4).toString('hex'), '89504e47', 'icon.png 應為合法 PNG');
  const iconJpgBuf = readFileSync(new URL('../../www/assets/icon.jpg', import.meta.url));
  assert.equal(iconJpgBuf.subarray(0, 2).toString('hex'), 'ffd8', 'icon.jpg 應為合法 JPEG');

  const parseWebpSize = (buf) => {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (chunk === 'VP8X') {
      const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return [w, h];
    }
    if (chunk === 'VP8L') {
      const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24];
      return [1 + (((b1 & 0x3f) << 8) | b0), 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6))];
    }
    return [0, 0];
  };

  for (const hid of ['deepseek_whale', 'gemini_starcat', 'glm_z', 'gpt_dragon', 'grok_vampaxe', 'kimi_prism', 'qwen_fan']) {
    for (const expr of ['story-daily', 'happy', 'story-shy', 'surprised']) {
      const p = new URL(`../../www/assets/expressions/heroines/${hid}/${expr}.webp`, import.meta.url);
      const buf = readFileSync(p);
      assert.ok(buf.length <= 80 * 1024, `${hid}/${expr}.webp 檔案大小應 <= 80KB`);
      const [w, h] = parseWebpSize(buf);
      assert.deepEqual([w, h], [512, 512], `${hid}/${expr}.webp 應為 512x512 高清表情圖`);
    }
  }
});

test('AI Studio 網頁模式接線、14 家官網簡稱與 Translate 旗標防回歸', () => {
  assert.equal(WEB_AI_PROVIDERS.length, 14, '網頁模式應包含 14 家 AI 官網');
  const aiStudio = WEB_AI_PROVIDERS.find((item) => item.id === 'aistudio');
  assert.ok(aiStudio && aiStudio.url.startsWith('https://aistudio.google.com/'), '應註冊 Google AI Studio');
  assert.equal(webAIProviderShortName('aistudio'), 'AI Studio');
  assert.equal(webAIProviderShortName('gemini'), 'Gemini');
  assert.equal(computeAutoUiZoom(1280, 820), 1);
  assert.equal(computeAutoUiZoom(1024, 768), 0.8);

  const asLoginGate = aiWebFlow.buildLoginGateScript('aistudio');
  assert.doesNotThrow(() => new Function(`return (${asLoginGate})`));
  assert.ok(aiWebFlow.SITE_MATRIX.some((item) => item.id === 'aistudio'), 'SITE_MATRIX 應登記 aistudio');
  assert.ok(aiWebFlow.AISTUDIO_REPLY_SELECTORS.includes('ms-chat-turn .chat-turn-container.model'));

  assert.match(electronMainSource, /aistudio:'https:\/\/aistudio\.google\.com\//, 'electron-main.cjs 應設定 AI_WEBSITE_URLS.aistudio');
  assert.match(electronMainSource, /--disable-features=Translate,/, '外部自動化 Chrome 應停用 Translate 氣泡避免干擾擷取');
});
