import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VN_SFX_STORAGE_KEY,
  VN_SFX_CUES,
  loadVnSfxPreference,
  saveVnSfxPreference,
  VnSfxEngine
} from '../../www/vn-sfx.js';
import {
  buildEyecatchPayload,
  formatAffectionDeltaBadge,
  resolveEmotionChoreography
} from '../../www/gal-director.js';
import {
  extractHighlightQuote,
  buildEndingCardRecord,
  loadEndingCards,
  saveEndingCard,
  deleteEndingCard
} from '../../www/ending-cards.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function makeFakeSfxBus() {
  let oscCount = 0;
  const ctx = {
    state: 'running',
    currentTime: 1,
    createOscillator: () => ({
      type: 'sine',
      frequency: {
        setValueAtTime() {},
        exponentialRampToValueAtTime() {}
      },
      connect() {},
      start() { oscCount += 1; },
      stop() {}
    }),
    createGain: () => ({
      gain: {
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {}
      },
      connect() {}
    })
  };
  return {
    context: ctx,
    unlock() {},
    setActive() {},
    shortOut() { return {}; },
    stats: () => ({ oscCount })
  };
}

test('VN-SFX: 偏好存取、音量裁切與 12 種程序化音效觸發', () => {
  const store = makeMemoryStorage();
  assert.deepEqual(loadVnSfxPreference(store), { enabled: true, volume: 0.55 });
  const saved = saveVnSfxPreference({ enabled: true, volume: 1.5 }, store);
  assert.equal(saved.volume, 1);
  assert.ok(store.getItem(VN_SFX_STORAGE_KEY));

  const bus = makeFakeSfxBus();
  const sfx = new VnSfxEngine({ storage: store, audioBus: bus });
  for (const cue of VN_SFX_CUES) {
    assert.equal(sfx.play(cue), true, `應可觸發音效：${cue}`);
  }
  assert.ok(bus.stats().oscCount >= VN_SFX_CUES.length);

  sfx.setEnabled(false);
  assert.equal(sfx.play('select'), false, '停用時不發聲');
});

test('GalDirector: Eyecatch、好感浮動徽章與全角色情緒微演出對映', () => {
  const openEye = buildEyecatchPayload({
    isOpening: true,
    characterName: 'Gemini娘',
    clockEnabled: true,
    clockDay: 1,
    clockSlot: 0
  });
  assert.equal(openEye?.variant, 'opening');
  assert.equal(openEye?.title, 'Gemini娘');

  const stageEye = buildEyecatchPayload({
    characterName: '自訂學者',
    affectionDelta: 3,
    stageBefore: 'acquainted',
    stageAfter: 'intimate',
    stageTitle: '親密'
  });
  assert.equal(stageEye?.variant, 'milestone');
  assert.match(stageEye?.title || '', /自訂學者/);

  const clockEye = buildEyecatchPayload({
    characterName: 'Kimi娘',
    clockEnabled: true,
    clockDay: 2,
    clockDayBefore: 1,
    clockSlot: 2,
    clockSlotBefore: 2
  });
  assert.equal(clockEye?.variant, 'clock');
  assert.match(clockEye?.title || '', /第 2 天/);

  const plusBadge = formatAffectionDeltaBadge(3, true, 'zh');
  assert.equal(plusBadge?.text, '+3 ♥');
  assert.equal(plusBadge?.tone, 'milestone');
  assert.equal(formatAffectionDeltaBadge(-2, false, 'zh')?.text, '-2');
  assert.equal(formatAffectionDeltaBadge(0, false, 'zh'), null);

  const surpriseHigh = resolveEmotionChoreography('surprised', 2);
  assert.equal(surpriseHigh?.symbol, '!');
  assert.equal(surpriseHigh?.stageShake, true);
  assert.equal(resolveEmotionChoreography('shy', 1)?.symbol, '///');
  assert.equal(resolveEmotionChoreography('neutral', 1), null);
});

test('EndingCards: AI 引文擷取、收藏冊增刪與動態角色明信片紀錄生成', () => {
  const quote = extractHighlightQuote('微風拂過書頁，她輕聲說：「今晚的星光很適合一起寫完最後一章。」然後微笑看著你。');
  assert.equal(quote, '「今晚的星光很適合一起寫完最後一章。」');

  const rec = buildEndingCardRecord({
    characterName: 'GLM娘',
    narration: '月色落在典籍扉頁上。',
    endingText: '故事在星光下迎來溫暖結局。',
    affection: 92,
    stageTitle: '親密',
    clockDay: 4,
    turnCount: 12,
    emotion: 'tender',
    ending: true
  });
  assert.equal(rec.heroineName, 'GLM娘');
  assert.equal(rec.portraitUrl, 'assets/ai-girls/stage/glm_z.webp');
  assert.equal(rec.isEnding, true);

  const store = makeMemoryStorage();
  saveEndingCard(rec, store);
  const loaded = loadEndingCards(store);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, rec.id);

  const afterDel = deleteEndingCard(rec.id, store);
  assert.equal(afterDel.length, 0);
});
