import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildCharaCardJsonPayload,
  buildMultiCharDirectives,
  buildHeroineProfileText,
  updateRelationshipsFromTurn,
  MultiCharStore,
  CHARACTER_TEMPLATES,
  HEROINE_PRESETS,
  HEROINE_GROUP_BANNER_SRC,
  HEROINE_GROUP_HOTSPOTS,
} from '../../www/multi-char-system.js';

import {
  createShuffledMemoryDeck,
  countSlidePuzzleInversions,
  isSlidePuzzleSolvable,
  createSolvableSlidePuzzle,
  buildCharacterReaction,
  buildDeviceStoryDirectives,
  DeviceStateStore,
} from '../../www/pc-gadgets-minigames.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AI_GIRLS_DIR = path.resolve(__dirname, '../../www/assets/ai-girls');

test('multi-char-system: AI 娘家族 6 大快速範本與實體立繪檔案完整存在', () => {
  const expectedIds = ['gpt_dragon', 'deepseek_whale', 'gemini_starcat', 'qwen_fan', 'kimi_prism', 'grok_vampaxe', 'custom_blank'];
  assert.deepEqual(CHARACTER_TEMPLATES.map((t) => t.id), expectedIds);

  const expectedFiles = [
    'gpt-dragon.jpg',
    'deepseek-whale.jpg',
    'gemini-starcat.jpg',
    'qwen-fan.jpg',
    'kimi-prism.jpg',
    'grok-vampaxe.jpg',
    'claude-sunflower.jpg',
  ];
  for (const fname of expectedFiles) {
    const full = path.join(AI_GIRLS_DIR, fname);
    assert.ok(fs.existsSync(full), `缺少 AI 娘立繪圖檔：${fname}`);
    assert.ok(fs.statSync(full).size > 1024, `立繪圖檔過小：${fname}`);
  }

  const byName = new Map(CHARACTER_TEMPLATES.map((t) => [t.name, t]));
  const checks = [
    ['GPT娘', ['白髮紫眸龍娘', '主人', '龍角', '龍翼', '龍尾', '言簡意賅', '老牌']],
    ['DeepSeek娘', ['藍色大肥魚', '思考過程', '白米飯', '帶薪摸魚']],
    ['Gemini娘', ['北美貓娘', '哈基米', '降智', '吃醋']],
    ['千問娘', ['青花摺扇', '國風大小姐', '開源']],
    ['Kimi娘', ['月之暗面', '記憶巨獸', '手札']],
    ['Grok娘', ['毒舌', '戰斧', '哥德', 'Ani', '小虎牙']],
  ];
  for (const [name, keywords] of checks) {
    const tpl = byName.get(name);
    assert.ok(tpl, `缺少範本：${name}`);
    const blob = `${tpl.label}\n${tpl.tagline}\n${tpl.personality}\n${tpl.speakingStyle}\n${tpl.rolePrompt}\n${tpl.plotHook}\n${tpl.firstMes}`;
    for (const kw of keywords) {
      assert.ok(blob.includes(kw), `${name} 缺少人設關鍵詞：${kw}`);
    }
    assert.ok(!/世界線|D-Mail|Reading Steiner|命運石/.test(blob), `${name} 不應殘留世界線相關詞彙`);
  }
});

test('multi-char-system: 建立角色卡 JSON 結構與必填欄位驗證', () => {
  assert.throws(() => buildCharaCardJsonPayload({ name: '  ' }), /角色名稱/);
  const tpl = CHARACTER_TEMPLATES[0];
  const payload = buildCharaCardJsonPayload({
    name: tpl.name,
    tagline: tpl.tagline,
    personality: tpl.personality,
    speakingStyle: tpl.speakingStyle,
    rolePrompt: tpl.rolePrompt,
    relationToClaude: tpl.relationToClaude,
    plotHook: tpl.plotHook,
    firstMes: tpl.firstMes,
    avatar: 'data:image/png;base64,AAA',
  });
  assert.equal(payload.spec, 'ClaudeCard-v2');
  assert.equal(payload.name, 'GPT娘');
  assert.equal(payload.avatar, 'data:image/png;base64,AAA');
  assert.ok(payload.sections.some((s) => s.title === '角色設定與寫作規範' && s.body.includes('白髮紫眸龍娘')));
  assert.ok(payload.sections.some((s) => s.title === '個人劇情伏筆'));
});

test('multi-char-system: 多角色同時啟用注入跨角色互動與分支選項指令', () => {
  const cards = [
    { id: 'c1', name: '林曉' },
    { id: 'c2', name: '蘇寧' },
    { id: 'c3', name: '未啟用角色' },
  ];
  const metaMap = {
    c1: {
      plotWeight: 'high',
      relationToClaude: '微妙對手',
      plotHook: '搶先查閱《星圖抄本》',
      rolePrompt: '白髮紫眸龍娘：結論優先，偶晃龍尾',
      worldlineMood: '乾飯幹勁滿點',
      lastButterflyNote: '獲贈加菜白米飯',
      mutualLinks: [{ targetName: '蘇寧', relation: '認為她太愛和稀泥' }],
      affinity: 62,
    },
    c2: {
      plotWeight: 'medium',
      relationToClaude: '知心好友',
      affinity: 74,
    },
  };
  const dirs = buildMultiCharDirectives({
    mainCharName: 'Claude娘',
    cards,
    activeIds: ['c1', 'c2'],
    metaMap,
    uiLanguage: 'zh-Hant',
    phoneStatus: {
      enabled: true,
      lastActionSummary: '給大肥魚加碗白米飯',
    },
  });
  assert.equal(dirs.length, 1);
  assert.ok(dirs[0].includes('共啟用 2 名夥伴'));
  assert.ok(dirs[0].includes('林曉') && dirs[0].includes('蘇寧'));
  assert.ok(dirs[0].includes('白髮紫眸龍娘'));
  assert.ok(dirs[0].includes('乾飯幹勁滿點'));
  assert.ok(dirs[0].includes('給大肥魚加碗白米飯'));
  assert.ok(!/世界線|D-Mail|命運石/.test(dirs[0]));
  assert.ok(!dirs[0].includes('未啟用角色'));
  assert.ok(dirs[0].includes('互相吐槽') || dirs[0].includes('彼此之間會真實互動'));
  assert.ok(dirs[0].includes('5 個選項中請至少安排 2 個選項'));

  const dirsWhenPhoneOff = buildMultiCharDirectives({
    mainCharName: 'Claude娘',
    cards,
    activeIds: ['c1', 'c2'],
    metaMap,
    phoneStatus: { enabled: false, lastActionSummary: '不應出現' },
  });
  assert.ok(!dirsWhenPhoneOff[0].includes('乾飯幹勁滿點'));
  assert.ok(!dirsWhenPhoneOff[0].includes('不應出現'));

  assert.deepEqual(
    buildMultiCharDirectives({ cards, activeIds: [], metaMap }),
    [],
  );
});

test('multi-char-system: 回合結束動態更新角色默契度與同框紀錄', () => {
  const cards = [
    { id: 'c1', name: '林曉' },
    { id: 'c2', name: '蘇寧' },
  ];
  const res = updateRelationshipsFromTurn(
    { c1: { affinity: 50, turnsActive: 0 } },
    {
      cards,
      activeIds: ['c1', 'c2'],
      narration: '林曉：「那份抄本先別交出去。」一旁的蘇寧微笑遞出熱茶。',
    },
  );
  assert.deepEqual(res.mentioned, ['林曉', '蘇寧']);
  assert.equal(res.metaMap.c1.affinity, 52);
  assert.equal(res.metaMap.c1.lastQuote, '那份抄本先別交出去。');
  assert.equal(res.metaMap.c1.coAppearances, 1);
  assert.equal(res.metaMap.c1.lastCoStarWith, '蘇寧');
  assert.equal(res.metaMap.c2.affinity, 51);
});

test('multi-char-system: MultiCharStore 持久化與局部更新', () => {
  const map = new Map();
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  const store = new MultiCharStore({ storage });
  store.patchCardMeta('c1', { plotWeight: 'high', affinity: 66 });
  assert.equal(store.readMeta().c1.plotWeight, 'high');
  assert.equal(store.readMeta().c1.affinity, 66);
});

test('pc-gadgets-minigames: 記憶牌組與 3×3 拼圖可解性校驗', () => {
  const deck = createShuffledMemoryDeck();
  assert.equal(deck.length, 12);
  const counts = new Map();
  for (const card of deck) counts.set(card.pairId, (counts.get(card.pairId) || 0) + 1);
  assert.equal(counts.size, 6);
  for (const v of counts.values()) assert.equal(v, 2);

  assert.equal(countSlidePuzzleInversions([1, 2, 3, 4, 5, 6, 7, 8, 0]), 0);
  assert.equal(isSlidePuzzleSolvable([1, 2, 3, 4, 5, 6, 7, 8, 0]), true);
  assert.equal(isSlidePuzzleSolvable([1, 2, 3, 4, 5, 6, 8, 7, 0]), false);

  for (let i = 0; i < 10; i += 1) {
    const tiles = createSolvableSlidePuzzle();
    assert.equal(tiles.length, 9);
    assert.equal(isSlidePuzzleSolvable(tiles), true);
  }
});

test('pc-gadgets-minigames: 終端互動、備忘錄與小遊戲劇情連動指令', () => {
  const reaction = buildCharacterReaction({
    gameName: '星芒接接樂',
    scoreText: '150 分',
    partnerNames: ['澪'],
  });
  assert.ok(reaction.includes('Claude娘') && reaction.includes('澪') && reaction.includes('150 分'));

  const dirs = buildDeviceStoryDirectives({
    pendingChatHint: '玩家問大家今晚要不要看星星',
    pendingGameHint: '在星芒接接樂拿到 150 分',
    memoInject: true,
    memoText: '記得查第零號檔案',
    badges: ['星芒捕手'],
  });
  assert.equal(dirs.length, 4);
  assert.ok(dirs[0].includes('書庫電子訊息機'));
  assert.ok(dirs[2].includes('記得查第零號檔案'));

  const map = new Map();
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  const dStore = new DeviceStateStore({ storage });
  assert.equal(dStore.unlockBadge('star_catcher'), true);
  assert.equal(dStore.unlockBadge('star_catcher'), false);
  assert.deepEqual(dStore.read().badges, ['star_catcher']);
});

test('multi-char-system: HEROINE_PRESETS 與 buildHeroineProfileText 可切換本局女主角並還原 Claude娘', () => {
  assert.equal(HEROINE_PRESETS.length, 7);
  assert.equal(HEROINE_PRESETS[0].id, 'default_claude');
  assert.equal(HEROINE_PRESETS[0].name, 'Claude娘');
  assert.equal(HEROINE_PRESETS[0].isDefault, true);
  assert.ok(HEROINE_PRESETS.some((p) => p.id === 'grok_vampaxe' && p.name === 'Grok娘' && !p.isDefault));

  for (const preset of HEROINE_PRESETS) {
    const imgPath = path.resolve(__dirname, '../../www', preset.avatarPath);
    assert.ok(fs.existsSync(imgPath), `HEROINE_PRESETS 缺少立繪：${preset.avatarPath}`);
  }

  const grokPreset = HEROINE_PRESETS.find((p) => p.id === 'grok_vampaxe');
  const grokProfile = buildHeroineProfileText(grokPreset);
  assert.ok(grokProfile.includes('「Grok娘」'));
  assert.ok(grokProfile.includes('本局故事的唯一女主角'));
  assert.ok(grokProfile.includes('戰斧') && grokProfile.includes('說話方式'));
  assert.ok(grokProfile.length <= 10000);
  assert.ok(!/世界線|D-Mail|Reading Steiner|命運石/.test(grokProfile));

  const customProfile = buildHeroineProfileText({
    name: '自訂女主測試',
    tagline: '深夜圖書館訪客',
    sections: [
      { title: '性格與背景', body: '冷靜細心，喜愛古籍裝幀。' },
      { title: '說話風格', body: '溫柔有禮，句子簡短。' },
    ],
  });
  assert.ok(customProfile.includes('「自訂女主測試」'));
  assert.ok(customProfile.includes('冷靜細心'));
  assert.ok(customProfile.includes('溫柔有禮'));

  const bannerFull = path.resolve(__dirname, '../../www', HEROINE_GROUP_BANNER_SRC);
  assert.ok(fs.existsSync(bannerFull), `缺少角色設定群像橫幅：${HEROINE_GROUP_BANNER_SRC}`);
  assert.equal(HEROINE_GROUP_HOTSPOTS.length, 7, '群像橫幅應包含 7 位 AI 娘互動熱區');
  assert.deepEqual(
    HEROINE_GROUP_HOTSPOTS.map((h) => h.badge),
    ['GPT', 'Gemini', 'Z', 'DeepSeek', 'Claude', 'Qwen', 'Grok'],
  );
});

test('multi-char-system: 新增角設欄位完整貫通建卡、人設組裝與同台演出指令', () => {
  const payload = buildCharaCardJsonPayload({
    name: '星見紗',
    tagline: '天文鐘樓的夜班司書',
    appearance: '銀灰低馬尾與星象銅框單片眼鏡，深藍司書斗篷',
    personality: '冷靜理性卻會在看見流星雨時忘記計時',
    background: '曾參與建造高塔頂端的星曆鐘錶，手中保有失落齒輪',
    speakingStyle: '條理分明，偶以時間刻度比喻情緒',
    catchphrase: '自稱「在下」、稱玩家為「觀測者」',
    likes: '熱黑咖啡、黃銅齒輪',
    taboos: '禁止在未校對日期前翻動星圖原件',
    rolePrompt: '保持精準冷靜與克制的好奇，禁止使用網路流行語。',
    worldSetting: '永夜星象圖書館頂層，穹頂隨時投影即時星座。',
    themeColor: '#5B7CFA',
    relationToClaude: '與 Claude娘 各自守望一座高塔書庫',
    plotHook: '尋找遺落在古籍夾層的第十二枚星曆齒輪',
    firstMes: '<emotion:curious>星見紗：「觀測者，距子夜校準還剩四分十二秒。」',
  });
  assert.ok(payload.stats.some((s) => s.label === '稱呼／口癖' && s.value.includes('觀測者')));
  assert.ok(payload.stats.some((s) => s.label === '主題色' && s.value === '#5B7CFA'));
  for (const title of ['外觀與服裝', '背景故事與秘密', '稱呼與口癖', '喜好與禁忌', '角色設定與寫作規範', '專屬世界觀']) {
    assert.ok(payload.sections.some((s) => s.title === title), `角色卡 JSON 應包含區塊：${title}`);
  }

  const profileText = buildHeroineProfileText({
    name: '星見紗',
    tagline: '天文鐘樓的夜班司書',
    appearance: '銀灰低馬尾與星象銅框單片眼鏡',
    personality: '冷靜理性',
    background: '保守星曆鐘錶秘密',
    speakingStyle: '條理分明',
    catchphrase: '稱玩家為「觀測者」',
    likes: '黃銅齒輪',
    taboos: '禁止折損星圖',
    rolePrompt: '保持克制好奇',
  });
  for (const heading of ['【外觀與服裝】', '【背景故事與秘密】', '【稱呼與口癖】', '【喜好與禁忌】', '【演繹規範】']) {
    assert.ok(profileText.includes(heading), `buildHeroineProfileText 應包含 ${heading}`);
  }

  const directives = buildMultiCharDirectives({
    mainCharName: 'Claude娘',
    cards: [{ id: 'c_star', name: '星見紗' }],
    activeIds: ['c_star'],
    metaMap: {
      c_star: {
        appearance: '銀灰低馬尾',
        catchphrase: '稱玩家為「觀測者」',
        likes: '黃銅齒輪',
        taboos: '禁止折損星圖',
        background: '守護第十二枚齒輪',
        worldSetting: '永夜星象圖書館',
        rolePrompt: '禁用網路流行語',
      },
    },
    uiLanguage: 'zh-Hant',
  }).join('\n');
  for (const needle of ['外觀細節：銀灰低馬尾', '稱呼與口癖：稱玩家為「觀測者」', '喜好：黃銅齒輪', '禁忌／雷點：禁止折損星圖', '背景與秘密：守護第十二枚齒輪', '專屬世界觀補充：永夜星象圖書館', '禁用網路流行語']) {
    assert.ok(directives.includes(needle), `同台指令應注入：${needle}`);
  }
});
