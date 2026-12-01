import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../../www/${name}`, import.meta.url), 'utf8');
const multi = read('multi-char-system.js');
const editorial = read('claude-editorial.css');
const plan = read('art-plan.css');
const html = read('index.html');

test('選角入口只留在開局與設定，故事 HUD／快速列不再出現', () => {
  assert.ok(!multi.includes("id: 'vnQuickHeroineSelectBtn'"), '快速列不應有選角鈕');
  assert.ok(!multi.includes("id: 'hudHeroineSelectBtn'"), 'HUD 不應有選角鈕');
  assert.ok(!multi.includes("id: 'gmMenuGalSelectBtn'"), '故事選單不應有選角入口');
  assert.ok(multi.includes("box.id = 'openingHeroineSelector'"), '開局仍應有角色選擇');
});

test('正宮文字與王冠圖標已清除，名字框太陽保留', () => {
  assert.ok(!multi.includes('正宮'), '不應再有正宮文字');
  assert.ok(!multi.includes('👑'), '不應再有王冠圖標');
  assert.ok(editorial.includes('--ce-sunburst-svg'), '名字框太陽應保留');
  assert.ok(!editorial.includes('body[data-heroine-accent="1"] #dialogueName'), '名字文字底線應移除');
  assert.ok(!html.includes('speaker-ornament'), '名牌多餘的 ✦ 裝飾應移除');
});

test('自訂角色為獨立空白角色卡，不帶入 GLM 人設', () => {
  assert.ok(multi.includes('function openBlankCharacterCreate()'), '應有通用自訂角色入口');
  assert.ok(multi.includes('>＋ 自訂角色</button>'), '選角大廳應顯示自訂角色按鈕');
  assert.ok(!multi.includes('gal-select-hero-banner'), '選角大廳不應有合照橫幅');
  assert.ok(multi.includes('>角色界面</button>'), '按鈕應名為角色界面');
  assert.ok(multi.includes('id="openingHeroineGalleryBtn"'), '開局頁應有角色界面入口');
  assert.ok(multi.includes("id: 'settingsHeroineSelectBtn'") || multi.includes("btn.id = 'settingsHeroineSelectBtn'"), '設定頁應有角色界面入口');
  assert.ok(!html.includes('class="brand">✦'), '品牌文字前不應有 ✦');
  assert.ok(editorial.includes('left: 24px !important'), '名牌應靠對話框最左側');
  assert.ok(multi.includes('openBlankCharacterCreate();'), '按鈕應呼叫通用入口');
  const handler = multi.slice(multi.indexOf("overlay.querySelector('#galOverlayQuickZBtn').onclick"), multi.indexOf("overlay.querySelector('#galOverlayOpenCastBtn').onclick"));
  assert.ok(handler.includes('openBlankCharacterCreate()'), '不應呼叫 GLM 專屬建卡');
  assert.ok(!handler.includes('create_z'), '不應帶入 GLM 標記');
});
