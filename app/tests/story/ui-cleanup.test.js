import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../../www/${name}`, import.meta.url), 'utf8');
const multi = read('multi-char-system.js');
const editorial = read('claude-editorial.css');
const portraitAnim = read('portrait-anim.js');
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
  assert.ok(!read('vn-immersion.js').includes('👑'), 'vn-immersion.js 不應再有王冠圖標');
  assert.ok(!read('art-gallery-ui.js').includes('👑'), 'art-gallery-ui.js 不應再有王冠圖標');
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

test('名字框下方橘線已移除且圓形頭像泡泡關閉，同時保留全部表情素材檔', () => {
  assert.ok(!editorial.includes('inset 0 -1.5px 0 rgba(200, 90, 38'), '名字框不應再有暖橘底部細線');
  assert.ok(!editorial.includes('inset 0 -2px 0 var(--heroine-accent'), '名字框不應再有角色 accent 底部橘線');
  assert.ok(portraitAnim.includes('SHOW_CIRCULAR_FACE_BUBBLE = false'), 'portrait-anim.js 應停用圓形頭像泡泡顯示');
  assert.match(editorial, /#app #tab-story \.pa-face\s*\{[\s\S]*?display:\s*none !important;/, 'CSS 應隱藏圓形頭像泡泡容器');
  for (let i = 1; i <= 4; i++) {
    const faceUrl = new URL(`../../www/assets/expressions/g43-face-aff-${i}.webp`, import.meta.url);
    assert.ok(existsSync(faceUrl), `表情素材仍須保留：g43-face-aff-${i}.webp`);
  }
});
