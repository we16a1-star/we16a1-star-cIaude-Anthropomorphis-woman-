import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

import {
  CLAUDE_MOOD_CG_RULES,
  CLAUDE_MOOD_CG_COOLDOWN_MS,
  CLAUDE_MOOD_CG_GLOBAL_COOLDOWN_MS,
  matchClaudeMoodCg,
} from '../../www/claude-cg-triggers.js';

const here = dirname(fileURLToPath(import.meta.url));
const rootDir = join(here, '..', '..', '..');
const wwwDir = join(here, '..', '..', 'www');
const require = createRequire(import.meta.url);

function loadJsdom() {
  const candidates = [
    join(process.env.TEMP || '', 'opencode', 'node_modules', 'jsdom'),
    'jsdom',
  ];
  for (const id of candidates) {
    try {
      return require(id);
    } catch {}
  }
  return null;
}

test('claude-mood-cgs: 純函式涵蓋全部 18 張專屬直式 CG 與配對輪替邏輯', () => {
  assert.equal(CLAUDE_MOOD_CG_RULES.length, 15, '規則表涵蓋 15 組情境與配對規則（共對應 18 張直式 CG）');
  const now = 1_800_000_000_000;

  // 1) 深夜哭泣
  const cry = matchClaudeMoodCg({
    text: '深夜寂靜的書庫裡，她掩口忍不住哭泣落淚。',
    emotion: 'worried',
    isNight: true,
    now,
  });
  assert.equal(cry?.id, 'claude-mood-midnight-cry');

  // 2) 細雨窗前落淚
  const rain = matchClaudeMoodCg({
    text: '窗外細雨綿綿，她隔著雨窗仰頭靜靜落淚。',
    emotion: 'worried',
    isNight: false,
    now,
  });
  assert.equal(rain?.id, 'claude-mood-rain-tears');

  // 3) 陽光咖啡廳拿鐵
  const cafe = matchClaudeMoodCg({
    text: '午後咖啡廳飄來烘焙香，她繫著黑圍裙微笑端來一杯咖啡拿鐵。',
    emotion: 'happy',
    isNight: false,
    now,
  });
  assert.equal(cafe?.id, 'claude-mood-cafe-latte');

  // 4 & 4b) 書桌鼓腮吃醋 <-> 托腮臉紅傲嬌
  const pout = matchClaudeMoodCg({
    text: '她雙臂交疊趴在桌上，鼓起腮幫子有點吃醋地嘟嘴看著我。',
    emotion: 'shy',
    isNight: false,
    now,
  });
  assert.equal(pout?.id, 'claude-mood-desk-pout');

  const poutBlush = matchClaudeMoodCg({
    text: '她單手托腮臉紅鼓腮，羞惱地賭氣看著窗外。',
    emotion: 'shy',
    isNight: false,
    now,
  });
  assert.equal(poutBlush?.id, 'claude-mood-pout-blush');

  // 5 & 5b) 晨間床邊居家白 T <-> 揉眼打呵欠初醒
  const morning = matchClaudeMoodCg({
    text: '剛睡醒的她穿著寬鬆白T恤，睡眼惺忪地坐在床邊。',
    emotion: 'neutral',
    isNight: false,
    now,
  });
  assert.equal(morning?.id, 'claude-mood-morning-bedside');

  const morningWake = matchClaudeMoodCg({
    text: '清晨陽光灑落床頭，剛睡醒的她坐在床上揉著眼睛打呵欠。',
    emotion: 'neutral',
    isNight: false,
    now,
  });
  assert.equal(morningWake?.id, 'claude-mood-morning-wake');

  // 6 & 7) 午後書桌執筆扶額（headache <-> ponder 成對輪替，且明確閉目深思優先切 ponder）
  const desk0 = matchClaudeMoodCg({
    text: '坐在書桌前握著鋼筆寫稿，她扶額嘆氣有些頭疼。',
    emotion: 'thoughtful',
    isNight: false,
    deskToggle: 0,
    now,
  });
  assert.equal(desk0?.id, 'claude-mood-desk-headache');

  const desk1 = matchClaudeMoodCg({
    text: '坐在書桌前寫稿有些傷腦筋，她扶額輕嘆。',
    emotion: 'thoughtful',
    isNight: false,
    deskToggle: 1,
    now,
  });
  assert.equal(desk1?.id, 'claude-mood-desk-ponder');

  const deskPonderCue = matchClaudeMoodCg({
    text: '坐在書桌前執筆卡稿，她閉上雙眼陷入深思。',
    emotion: 'thoughtful',
    isNight: false,
    deskToggle: 0,
    now,
  });
  assert.equal(deskPonderCue?.id, 'claude-mood-desk-ponder');

  // 8..16) 新增日常／居家／月台／神殿等 9 組情境規則
  assert.equal(
    matchClaudeMoodCg({ text: '浴室水霧瀰漫，她緊抓著白色浴巾臉紅回眸。', emotion: 'shy', now })?.id,
    'claude-mood-shower-towel',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '星陣中央，她身披古希臘祭司白袍與黑金披風宣讀神諭。', emotion: 'thoughtful', now })?.id,
    'claude-mood-greek-oracle',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '陽光灑進廚房，她穿上橘色圍裙在砧板前微笑切柳橙。', emotion: 'happy', now })?.id,
    'claude-mood-kitchen-cook',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '夜歸路上經過便利商店門口，她提著購物袋回頭微笑。', emotion: 'happy', isNight: true, now })?.id,
    'claude-mood-konbini-night',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '黃昏的電車月台上，她一邊候車一邊低頭看著手機。', emotion: 'neutral', now })?.id,
    'claude-mood-station-dusk',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '深夜關燈後，她還側躺在床上滑手機捨不得睡。', emotion: 'tender', isNight: true, now })?.id,
    'claude-mood-night-phone-bed',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '她站在彩窗前居高臨下地俯視過來，投來一記冷冽的目光。', emotion: 'proud', now })?.id,
    'claude-mood-lookdown-glare',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '她拉起寬鬆長袖的袖口遮住嘴唇，害羞得耳根通紅。', emotion: 'shy', now })?.id,
    'claude-mood-oversized-shy',
  );
  assert.equal(
    matchClaudeMoodCg({ text: '柔和逆光映照著她的側顏，她望向窗外出神凝視遠方。', emotion: 'thoughtful', now })?.id,
    'claude-mood-profile-gaze',
  );
});

test('claude-mood-cgs: 嚴格隔離客串角色、情緒排除與雙層冷卻機制', () => {
  const now = 1_800_000_000_000;

  // 客串 AI 娘或非 Claude 角色一律不觸發
  assert.equal(
    matchClaudeMoodCg({
      text: '她繫著黑圍裙微笑端來一杯拿鐵。',
      emotion: 'happy',
      isClaudeActive: false,
      now,
    }),
    null,
  );

  // 開心時不應誤觸發哭泣 CG
  assert.equal(
    matchClaudeMoodCg({
      text: '感動得哭泣但開心笑起來',
      emotion: 'happy',
      isNight: true,
      now,
    }),
    null,
  );

  // 全域冷卻檢查
  assert.equal(
    matchClaudeMoodCg({
      text: '咖啡廳的拿鐵香氣瀰漫。',
      emotion: 'happy',
      lastGlobalShownAt: now - CLAUDE_MOOD_CG_GLOBAL_COOLDOWN_MS + 1000,
      now,
    }),
    null,
  );

  // 單圖冷卻檢查（且若兩張書桌圖其中一張冷卻中，自動切另一張）
  const fallbackDesk = matchClaudeMoodCg({
    text: '在書桌前執筆扶額頭疼。',
    emotion: 'worried',
    lastShownMap: { 'claude-mood-desk-headache': now - CLAUDE_MOOD_CG_COOLDOWN_MS + 5000 },
    lastGlobalShownAt: now - CLAUDE_MOOD_CG_GLOBAL_COOLDOWN_MS - 1000,
    deskToggle: 0,
    now,
  });
  assert.equal(fallbackDesk?.id, 'claude-mood-desk-ponder');

  // 未來時間戳視同仍在冷卻
  assert.equal(
    matchClaudeMoodCg({
      text: '她端來咖啡拿鐵。',
      emotion: 'happy',
      lastShownMap: { 'claude-mood-cafe-latte': now + 60_000 },
      now,
    }),
    null,
  );
});

test('claude-mood-cgs: 18 張 CG 素材實體存在且 story-art 實機呈現與客串隔離無誤', async () => {
  const storyArtPath = join(wwwDir, 'story-art.js');
  const storyArtSrc = readFileSync(storyArtPath, 'utf8');
  assert.ok(!/^\s*import\s+/m.test(storyArtSrc), 'story-art.js 必須保持零頂層 import 以相容 CJS 測試');

  const expectedIds = [
    'claude-mood-desk-headache',
    'claude-mood-desk-ponder',
    'claude-mood-morning-bedside',
    'claude-mood-rain-tears',
    'claude-mood-midnight-cry',
    'claude-mood-cafe-latte',
    'claude-mood-desk-pout',
    'claude-mood-morning-wake',
    'claude-mood-pout-blush',
    'claude-mood-profile-gaze',
    'claude-mood-konbini-night',
    'claude-mood-kitchen-cook',
    'claude-mood-shower-towel',
    'claude-mood-night-phone-bed',
    'claude-mood-oversized-shy',
    'claude-mood-station-dusk',
    'claude-mood-lookdown-glare',
    'claude-mood-greek-oracle',
  ];

  const { JSDOM } = loadJsdom() || {};
  assert.ok(JSDOM, '應可載入 JSDOM 執行 story-art 驗證');

  const dom = new JSDOM(
    `<!doctype html><html><body>
      <span id="profileCharacterName">Claude娘</span>
      <section id="tab-story" class="tab-panel">
        <div class="vn-stage" data-story-emotion="neutral"></div>
        <img id="storyDefaultArt" alt="">
        <div id="storyArtGrade"></div>
        <div id="storySceneTransition"></div>
        <img id="bundledStoryCg" hidden alt="">
        <div id="dialogueText"></div>
      </section>
    </body></html>`,
    { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' },
  );

  const w = dom.window;
  w.eval(storyArtSrc);
  const api = w.__storyArt;
  assert.ok(api && typeof api.showMoodCg === 'function' && typeof api.listMoodCgs === 'function');

  const items = api.listMoodCgs();
  assert.equal(items.length, 18, 'listMoodCgs 應回傳完整 18 張 Claude 娘情境 CG');
  for (const id of expectedIds) {
    const item = items.find((x) => x.id === id);
    assert.ok(item, `缺少 mood CG 登錄：${id}`);
    assert.equal(item.ratio, 'portrait', `${id} 應設定為 portrait`);
    const fileFull = join(wwwDir, 'assets', item.file);
    assert.ok(existsSync(fileFull), `素材應存在於磁碟：${fileFull}`);
  }

  const tab = w.document.getElementById('tab-story');
  const cg = w.document.getElementById('bundledStoryCg');
  const profileEl = w.document.getElementById('profileCharacterName');

  // Claude 娘啟用時可顯示並支援一點即關
  assert.equal(api.showMoodCg('claude-mood-cafe-latte'), true);
  assert.equal(cg.dataset.cg, 'claude-mood-cafe-latte');
  assert.equal(cg.dataset.ratio, 'portrait');
  assert.equal(tab.classList.contains('has-portrait-cg'), true);
  assert.equal(cg.style.pointerEvents, 'auto');
  cg.onload();
  await new Promise((r) => setTimeout(r, 560));
  assert.equal(tab.classList.contains('has-bundled-cg'), true);

  cg.dispatchEvent(new w.Event('click'));
  await new Promise((r) => setTimeout(r, 620));
  assert.equal(api.isCgActive(), false);
  assert.equal(cg.hidden, true);

  // 切換為客串 AI 娘時必須嚴格阻擋 Claude 娘情境 CG
  profileEl.textContent = 'Grok娘';
  assert.equal(api.showMoodCg('claude-mood-cafe-latte'), false, '切換成 Grok娘 後不可顯示 Claude 娘 CG');
  profileEl.textContent = 'Claude娘';
  w.__heroineArt = { current: () => ({ id: 'gpt_dragon', isClaudeSet: false }) };
  assert.equal(api.showMoodCg('claude-mood-morning-bedside'), false, '__heroineArt.current().isClaudeSet === false 時應阻擋');

  dom.window.close();
});

test('art-prompts/refs: 七位女主橫版完整設定圖與索引 README 完整歸檔且無 PII', () => {
  const refsDir = join(rootDir, 'tools', 'art-prompts', 'refs');
  const readmePath = join(refsDir, 'README.md');
  assert.ok(existsSync(readmePath), '應建立 tools/art-prompts/refs/README.md');
  const readme = readFileSync(readmePath, 'utf8');
  assert.equal(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(readme), false, 'README.md 不得包含電郵 PII');

  const sheets = [
    'ref_sheet_claude.jpg',
    'ref_sheet_gpt_dragon.jpg',
    'ref_sheet_deepseek_whale.jpg',
    'ref_sheet_gemini_starcat.jpg',
    'ref_sheet_qwen_fan.jpg',
    'ref_sheet_kimi_prism.jpg',
    'ref_sheet_grok_vampaxe.jpg',
  ];
  for (const s of sheets) {
    const p = join(refsDir, s);
    assert.ok(existsSync(p), `設定圖歸檔檔案應存在：${s}`);
    const buf = readFileSync(p);
    assert.ok(buf.length > 20 * 1024 && buf[0] === 0xff && buf[1] === 0xd8, `${s} 應為有效非空 JPEG`);
    assert.ok(readme.includes(s), `README.md 應記載 ${s}`);
  }
});
