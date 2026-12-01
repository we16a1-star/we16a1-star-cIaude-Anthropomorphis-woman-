import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ANTHROPIC_LETTER_CHANCE,
  LETTER_CHANCE_OPTIONS,
  normalizeLetterChance,
  shouldTriggerAnthropicLetter
} from '../../www/anthropic-letter.js';

const appSource = readFileSync(new URL('../../www/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../www/index.html', import.meta.url), 'utf8');
const waitSource = readFileSync(new URL('../../www/wait-interlude.js', import.meta.url), 'utf8');

test('特殊信件機率：角色卡可調、選項固定且向後相容', () => {
  assert.equal(ANTHROPIC_LETTER_CHANCE, 0.01);
  assert.deepEqual(LETTER_CHANCE_OPTIONS, [0, 0.01, 0.05, 0.1, 0.25]);
  assert.equal(normalizeLetterChance(undefined), 0, '未設定＝不觸發');
  assert.equal(normalizeLetterChance(0), 0);
  assert.equal(normalizeLetterChance(0.01), 0.01);
  assert.equal(normalizeLetterChance(0.07), 0.05, '湊到最近的選項');
  assert.equal(normalizeLetterChance(0.3), 0.25);

  // 預設行為不變：第 2 回合才檢查，1% 機率
  assert.equal(shouldTriggerAnthropicLetter(1, true, () => 0), false);
  assert.equal(shouldTriggerAnthropicLetter(2, true, () => 0.5), false);
  assert.equal(shouldTriggerAnthropicLetter(2, true, () => 0.005), true);
  assert.equal(shouldTriggerAnthropicLetter(2, true, () => 0.005, 0), false, '機率設 0 永不觸發');
  assert.equal(shouldTriggerAnthropicLetter(2, true, () => 0.2, 0.25), true, '25% 會觸發');
});

test('角色卡設定：編輯對話框有機率欄位，存檔與判定都讀它', () => {
  assert.ok(html.includes('id="sheetEditLetterChance"'), '角色卡編輯對話框應有機率欄位');
  assert.ok(appSource.includes("normalizeLetterChance($('sheetEditLetterChance')?.value)"), '儲存時應寫入角色卡');
  assert.ok(appSource.includes('letterChance:normalizeLetterChance(card.letterChance)'), '讀取角色卡時應保留機率');
  assert.ok(appSource.includes('normalizeLetterChance((selectedCharacterCards()[0]||state.characterSheet||{}).letterChance)'), '觸發時應使用角色卡機率');
});

test('等待畫面：只用單一人物圖，避免兩個人物與背景違和', () => {
  assert.ok(waitSource.includes('window.__claudeRuntime?.getStoryContext?.()'), '應讀取目前角色脈絡');
  assert.ok(waitSource.includes('const singleSrc = otherCards.length'), '依角色決定唯一來源圖');
  assert.ok(waitSource.includes('if (bg.getAttribute(\'src\') !== singleSrc) bg.src = singleSrc;'), '前景與模糊背景必須是同一張圖');
  assert.ok(waitSource.includes('bg.removeAttribute(\'src\')'), '沒有可用角色相符插圖時不顯示人物');
  assert.ok(!waitSource.includes('const artSrc = otherCards.length'), '不應再疊兩張不同人物圖');
  assert.ok(appSource.includes('getStoryContext: () => ({ characterName: state.characterName'), '應對外提供角色脈絡');
});
