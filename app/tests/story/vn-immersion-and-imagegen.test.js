import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  parseImageSize,
  normalizeNovelAiSize,
  buildPollinationsUrl,
  extractFirstPngFromZip,
  extractNovelAiImage,
  buildNovelAiPayload,
  parseReferenceImageDataUrl,
} from '../../server/image-providers-helper.mjs';

import {
  DEFAULT_NEGATIVE_PROMPT,
  HEROINE_DESIGN_LOCKS,
  resolveHeroineVisualSpec,
  composeModeAwareImagePrompt,
  ImageHistoryStore,
} from '../../www/image-gen-plus.js';

import { createImmersionController, shouldIgnoreShortcutTarget } from '../../www/vn-immersion.js';

function makeMinimalPngBytes() {
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xde, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
    0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

function buildTestZip({ filename = 'image_0.png', data, deflate = false, dataDescriptor = false }) {
  const nameBuf = Buffer.from(filename, 'utf8');
  const payload = deflate ? zlib.deflateRawSync(data) : data;
  const method = deflate ? 8 : 0;
  const flags = dataDescriptor ? 0x0008 : 0;

  const lfh = Buffer.alloc(30);
  lfh.writeUInt32LE(0x04034b50, 0);
  lfh.writeUInt16LE(20, 4);
  lfh.writeUInt16LE(flags, 6);
  lfh.writeUInt16LE(method, 8);
  lfh.writeUInt32LE(dataDescriptor ? 0 : payload.length, 18);
  lfh.writeUInt32LE(dataDescriptor ? 0 : data.length, 22);
  lfh.writeUInt16LE(nameBuf.length, 26);
  lfh.writeUInt16LE(0, 28);

  const lfhOffset = 0;
  const cdh = Buffer.alloc(46);
  cdh.writeUInt32LE(0x02014b50, 0);
  cdh.writeUInt16LE(20, 4);
  cdh.writeUInt16LE(20, 6);
  cdh.writeUInt16LE(flags, 8);
  cdh.writeUInt16LE(method, 10);
  cdh.writeUInt32LE(payload.length, 20);
  cdh.writeUInt32LE(data.length, 24);
  cdh.writeUInt16LE(nameBuf.length, 28);
  cdh.writeUInt32LE(lfhOffset, 42);

  const cdStart = lfh.length + nameBuf.length + payload.length;
  const cdSize = cdh.length + nameBuf.length;

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cdSize, 12);
  eocd.writeUInt32LE(cdStart, 16);

  return Buffer.concat([lfh, nameBuf, payload, cdh, nameBuf, eocd]);
}

test('image-providers-helper: 尺寸解析與 NovelAI 對齊', () => {
  assert.deepEqual(parseImageSize('1536x864'), { w: 1536, h: 864, aspectRatio: '16:9' });
  assert.deepEqual(parseImageSize('1024x1024'), { w: 1024, h: 1024, aspectRatio: '1:1' });
  assert.deepEqual(parseImageSize('1024x1536'), { w: 1024, h: 1536, aspectRatio: '3:4' });
  assert.deepEqual(parseImageSize('9999x100'), { w: 1536, h: 512, aspectRatio: '16:9' });
  assert.deepEqual(parseImageSize('bad'), { w: 1536, h: 864, aspectRatio: '16:9' });

  assert.deepEqual(normalizeNovelAiSize(1536, 864), { width: 1216, height: 832 });
  assert.deepEqual(normalizeNovelAiSize(1536, 1024), { width: 1216, height: 832 });
  assert.deepEqual(normalizeNovelAiSize(1024, 1024), { width: 1024, height: 1024 });
  assert.deepEqual(normalizeNovelAiSize(1024, 1536), { width: 832, height: 1216 });
});

test('image-providers-helper: buildPollinationsUrl 參數組裝與空詞檢查', () => {
  const url = buildPollinationsUrl({
    prompt: '雨夜書庫 chandelier',
    width: 1536,
    height: 864,
    model: 'flux',
    negativePrompt: 'blurry',
  });
  assert.ok(url.startsWith('https://image.pollinations.ai/prompt/'));
  assert.ok(url.includes('width=1536&height=864&model=flux&nologo=true&enhance=false'));
  assert.ok(url.includes('&negative=blurry'));
  assert.throws(() => buildPollinationsUrl({ prompt: '   ' }), /提示詞/);
});

test('image-providers-helper: extractFirstPngFromZip 支援 STORE / DEFLATE / Data Descriptor / 裸 PNG', () => {
  const png = makeMinimalPngBytes();

  const storeZip = buildTestZip({ data: png, deflate: false, dataDescriptor: false });
  assert.ok(extractFirstPngFromZip(storeZip).equals(png));

  const deflateDdZip = buildTestZip({ data: png, deflate: true, dataDescriptor: true });
  assert.ok(extractFirstPngFromZip(deflateDdZip).equals(png));

  assert.ok(extractFirstPngFromZip(png).equals(png));
  assert.throws(() => extractFirstPngFromZip(Buffer.from('not a zip payload at all')), /ZIP/);
});

test('image-gen-plus: 人物模式與純背景空鏡模式提示詞分流', () => {
  const charOut = composeModeAwareImagePrompt('窗邊晨讀', {
    mode: 'character',
    lockCharacterDesign: true,
    negativePrompt: DEFAULT_NEGATIVE_PROMPT,
  });
  assert.equal(charOut.mode, 'character');
  assert.ok(charOut.prompt.includes('窗邊晨讀'));
  assert.ok(charOut.prompt.includes('Claude-chan') && charOut.prompt.includes('NO GLASSES'), '應套用角色外觀鎖定');

  const bgOut = composeModeAwareImagePrompt('雨夜彩繪玻璃書庫', {
    mode: 'background',
    lockCharacterDesign: true,
    negativePrompt: 'blurry',
  });
  assert.equal(bgOut.mode, 'background');
  assert.ok(bgOut.prompt.includes('empty background scenery artwork (no humans'));
  assert.ok(!bgOut.prompt.includes('Claude-chan'), '純背景模式不得混入人物設計鎖');
  assert.ok(bgOut.negativePrompt.includes('person') && bgOut.negativePrompt.includes('blurry'));
});

test('image-gen-plus: ImageHistoryStore 8 格上限、去重與容量不足降級保護', () => {
  const backing = new Map();
  let failOnceLimit = 999;
  const mockStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => {
      const parsed = JSON.parse(v);
      if (parsed.length > failOnceLimit) {
        throw new Error('QuotaExceededError');
      }
      backing.set(k, v);
    },
    removeItem: (k) => backing.delete(k),
  };

  const store = new ImageHistoryStore({ storage: mockStorage, maxItems: 8 });
  for (let i = 1; i <= 10; i++) {
    store.add({ id: `id-${i}`, dataUrl: `data:image/png;base64,img${i}`, prompt: `scene ${i}`, mode: 'background', provider: 'pollinations' });
  }
  const list = store.list();
  assert.equal(list.length, 8);
  assert.equal(list[0].id, 'id-10');
  assert.equal(list[7].id, 'id-3');

  // 模擬瀏覽器 localStorage 配額剩 2 張
  failOnceLimit = 2;
  const trimmed = store.add({ id: 'id-11', dataUrl: 'data:image/png;base64,img11', prompt: 'latest' });
  assert.equal(trimmed.length, 2);
  assert.equal(trimmed[0].id, 'id-11');

  store.remove('id-11');
  assert.equal(store.list().length, 1);
  store.clear();
  assert.equal(store.list().length, 0);
});

test('vn-immersion: shouldIgnoreShortcutTarget 正確排除輸入框並放行一般元件', () => {
  assert.equal(shouldIgnoreShortcutTarget(null), false);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'INPUT' }), true);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'textarea' }), true);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'SELECT' }), true);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'SPAN', closest: (sel) => sel.includes('textarea') }), true);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'BUTTON', closest: () => null }), false);
  assert.equal(shouldIgnoreShortcutTarget({ tagName: 'DIV', closest: () => null }), false);
});

test('image-providers-helper: parseReferenceImageDataUrl 驗證格式、MIME 正規化與上限', () => {
  const b64 = makeMinimalPngBytes().toString('base64');
  const pngParsed = parseReferenceImageDataUrl(`data:image/png;base64,${b64}`);
  assert.ok(pngParsed);
  assert.equal(pngParsed.mimeType, 'image/png');
  assert.equal(pngParsed.bytes, makeMinimalPngBytes().length);

  const jpgParsed = parseReferenceImageDataUrl(`data:image/jpg;base64,${b64}`);
  assert.ok(jpgParsed);
  assert.equal(jpgParsed.mimeType, 'image/jpeg');

  assert.equal(parseReferenceImageDataUrl(''), null);
  assert.equal(parseReferenceImageDataUrl('data:text/plain;base64,SGVsbG8='), null);
  assert.equal(parseReferenceImageDataUrl(`data:image/png;base64,${b64}`, 8), null);
});

test('image-gen-plus: 8 位內建女主（含 GLM娘）與自訂角色外觀解析＋提示詞連動', () => {
  assert.equal(HEROINE_DESIGN_LOCKS.length, 8);

  for (const name of ['Claude娘', 'Grok娘', 'GPT娘', 'DeepSeek娘', 'Gemini娘', '千問娘', 'Kimi娘', 'GLM娘']) {
    const spec = resolveHeroineVisualSpec({ name });
    assert.equal(spec.isPreset, true, `${name} 應命中內建視覺鎖定`);
  }

  const glmOut = composeModeAwareImagePrompt('星象台觀測夜空', {
    mode: 'character',
    lockCharacterDesign: true,
    heroineName: 'GLM娘',
    negativePrompt: DEFAULT_NEGATIVE_PROMPT,
  });
  assert.equal(glmOut.heroine.id, 'glm_z');
  assert.equal(glmOut.heroine.mentionsGlasses, true, 'GLM娘原設戴金絲眼鏡，應標記 mentionsGlasses');
  assert.ok(glmOut.prompt.includes('GLM-chan') && glmOut.prompt.includes('fox ears'));
  assert.ok(!/\b(?:glasses|spectacles)\b/i.test(glmOut.negativePrompt), 'GLM娘負向提示詞應自動移除 glasses 與 spectacles');

  const grokOut = composeModeAwareImagePrompt('鐘樓屋頂對峙', {
    mode: 'character',
    lockCharacterDesign: true,
    heroineName: 'Grok娘',
    extraCharNames: ['Grok娘', 'Gemini娘'],
    useReferenceImage: true,
  });
  assert.equal(grokOut.heroine.name, 'Grok娘');
  assert.ok(grokOut.prompt.includes('Grok-chan'), '應使用 Grok娘外觀設定');
  assert.ok(grokOut.prompt.includes('battle axe'), '應保留 X 雙刃戰斧特徵');
  assert.ok(!grokOut.prompt.includes('Claude-chan'), '切換 Grok娘時不得混入 Claude娘外觀');
  assert.ok(grokOut.prompt.includes('reference portrait'), '開啟參考立繪時應附帶一致性指示');
  assert.ok(!grokOut.prompt.includes('Co-starring characters present if mentioned: Grok娘'), '不得重複將主女主列為配角');
  assert.ok(grokOut.prompt.includes('Gemini娘'), '同台配角仍應保留');

  const gptAstraOut = composeModeAwareImagePrompt('星穹觀測台', {
    mode: 'character',
    lockCharacterDesign: true,
    heroineName: 'GPT娘',
    gptVariant: 'astra',
  });
  assert.ok(gptAstraOut.prompt.includes('planet-ring waist orbit'), 'GPT Astra 換裝應套用星環禮服外觀鎖定');
  assert.ok(gptAstraOut.prompt.includes('NO GLASSES'));

  const geminiCyberOut = composeModeAwareImagePrompt('夜間機房除錯', {
    mode: 'character',
    lockCharacterDesign: true,
    heroineName: 'Gemini娘',
    outfitId: 'gemini_cyber_mechanic',
  });
  assert.ok(geminiCyberOut.prompt.includes('Gemini-chan') && geminiCyberOut.prompt.includes('goggles'), 'Gemini 換裝應套用賽博機械師服飾');

  const glmSailorOut = composeModeAwareImagePrompt('夏日海風圖書館露台', {
    mode: 'character',
    lockCharacterDesign: true,
    heroineName: 'GLM娘',
    outfitId: 'glm_summer_sailor',
    negativePrompt: DEFAULT_NEGATIVE_PROMPT,
  });
  assert.equal(glmSailorOut.heroine.mentionsGlasses, false, 'GLM 夏日白水手服（無眼鏡版）應標記無眼鏡');
  assert.ok(/\bglasses\b/i.test(glmSailorOut.negativePrompt), '無眼鏡版應保留負向提示詞 glasses');

  const customGlass = composeModeAwareImagePrompt('圖書館深夜閱讀', {
    mode: 'character',
    lockCharacterDesign: true,
    heroineName: '鈴蘭',
    heroineProfile: '你是「鈴蘭」。\n【外貌】銀灰短髮、細框圓眼鏡與深綠絲絨長斗篷。',
    negativePrompt: DEFAULT_NEGATIVE_PROMPT,
  });
  assert.equal(customGlass.heroine.id, 'custom');
  assert.equal(customGlass.heroine.mentionsGlasses, true);
  assert.ok(customGlass.prompt.includes('鈴蘭') && customGlass.prompt.includes('銀灰短髮'));
  assert.ok(!customGlass.prompt.includes('Claude-chan'));
  assert.ok(!/\bglasses\b/i.test(customGlass.negativePrompt), '人設戴眼鏡時應移除負向詞 glasses');

  const bgGrok = composeModeAwareImagePrompt('月光書庫走廊', {
    mode: 'background',
    heroineName: 'Grok娘',
    negativePrompt: 'blurry',
  });
  assert.ok(!bgGrok.prompt.includes('Grok-chan') && !bgGrok.prompt.includes('Claude-chan'), '純背景模式不得洩露角色設定');

  const backing = new Map();
  const memStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  };
  const store = new ImageHistoryStore({ storage: memStorage, maxItems: 4 });
  const saved = store.add({
    dataUrl: 'data:image/png;base64,abc',
    prompt: '屋頂夜談',
    mode: 'character',
    provider: 'gemini',
    heroineName: 'Grok娘',
  });
  assert.equal(saved[0].heroineName, 'Grok娘');
});

test('vn-immersion: stepFontScale / resetFontScale 可切換字體比例並與 CSS --story-font-scale 接線', () => {
  const styleMap = new Map();
  const mockDoc = {
    documentElement: {
      dataset: {},
      style: {
        getPropertyValue: (k) => styleMap.get(k) || '',
        setProperty: (k, v) => styleMap.set(k, String(v)),
      },
    },
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
  };

  const ctrl = createImmersionController({ doc: mockDoc, isStoryActive: () => true });
  assert.equal(ctrl.stepFontScale(1), true);
  assert.equal(styleMap.get('--story-font-scale'), '1.15');
  assert.equal(ctrl.stepFontScale(1), true);
  assert.equal(styleMap.get('--story-font-scale'), '1.35');
  assert.equal(ctrl.stepFontScale(-1), true);
  assert.equal(styleMap.get('--story-font-scale'), '1.15');
  assert.equal(ctrl.resetFontScale(), true);
  assert.equal(styleMap.get('--story-font-scale'), '1');

  const here = dirname(fileURLToPath(import.meta.url));
  const wwwDir = join(here, '..', '..', 'www');
  const vnImmersionSrc = readFileSync(join(wwwDir, 'vn-immersion.js'), 'utf8');
  const cssSrc = readFileSync(join(wwwDir, 'claude-editorial.css'), 'utf8');
  assert.ok(vnImmersionSrc.includes('vnQuickFontGroup'), '故事快捷列應掛載 #vnQuickFontGroup');
  assert.ok(vnImmersionSrc.includes('openingFontSizeControl'), '開局面板應掛載 #openingFontSizeControl');
  assert.ok(vnImmersionSrc.includes('settingsFontSizeCard'), '設定頁應掛載 #settingsFontSizeCard');
  assert.ok(
    cssSrc.includes('calc(clamp(16px, 1.5vw, 20px) * var(--story-font-scale, 1))'),
    'claude-editorial.css 應覆寫對話內文字級以響應 --story-font-scale',
  );
});

test('image-providers-helper: extractNovelAiImage 支援 ZIP 與中轉站裸圖、buildNovelAiPayload 支援 V5 參考圖', () => {
  const png = makeMinimalPngBytes();
  const zip = buildTestZip({ data: png, deflate: true });
  assert.equal(extractNovelAiImage(zip).mime, 'image/png');
  assert.ok(extractNovelAiImage(zip).buffer.equals(png));

  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  assert.equal(extractNovelAiImage(jpeg).mime, 'image/jpeg');

  const webp = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'latin1');
  assert.equal(extractNovelAiImage(webp).mime, 'image/webp');

  const payload = buildNovelAiPayload({
    model: 'nai-diffusion-5-curated',
    prompt: '1girl, library',
    negativePrompt: 'lowres',
    width: 1216,
    height: 832,
    referenceImage: { mimeType: 'image/jpeg', data: 'QUJD' },
  });
  assert.equal(payload.model, 'nai-diffusion-5-curated');
  assert.equal(payload.parameters.params_version, 3);
  assert.equal(payload.parameters.v4_prompt.caption.base_caption, '1girl, library');
  assert.deepEqual(payload.parameters.director_reference_images, ['QUJD']);
  assert.deepEqual(payload.parameters.director_reference_strength_values, [1]);
});
