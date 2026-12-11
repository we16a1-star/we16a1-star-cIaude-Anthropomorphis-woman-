import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CURATED_CHAT_MODELS,
  CURATED_IMAGE_MODELS,
  classifyModelEntry,
  parseProviderModelsResponse,
  fetchLiveProviderModels,
  createModelCatalogService,
} from '../../server/model-catalog-helper.mjs';
import { splitGraphemes, wholeCharEnd, LineRunner } from '../../www/line-runner.js';
import { parseVnScript, trimPartialVnTag } from '../../www/vn-script.js';
import { evaluateMacros } from '../../www/macro-engine.js';
import { createAssetGate } from '../../www/asset-gate.js';
import { formatWaitLabel } from '../../www/wait-label.js';
import { buildBacklogEntries } from '../../www/backlog.js';
import { mergeModelsIntoSelect } from '../../www/model-catalog.js';

test('model-catalog-helper: 精選對話與生圖清單含最新主力模型並正確分類排除非對話模型', () => {
  assert.ok(CURATED_IMAGE_MODELS.gemini.some((m) => m.id === 'gemini-nano-banana-3'));
  assert.ok(CURATED_IMAGE_MODELS.gemini.some((m) => m.id === 'gemini-nano-banana-2.1'));
  assert.ok(CURATED_IMAGE_MODELS.gemini.some((m) => m.id === 'gemini-3.1-flash-lite-image'));
  assert.ok(!CURATED_IMAGE_MODELS.gemini.some((m) => /^imagen-4\.0/i.test(m.id)));
  assert.ok(CURATED_IMAGE_MODELS.openai.some((m) => m.id === 'gpt-image-2.6-flare'));
  assert.ok(CURATED_IMAGE_MODELS.novelai.some((m) => m.id === 'nai-diffusion-5-curated'));
  assert.ok(CURATED_IMAGE_MODELS.novelai.some((m) => m.id === 'nai-diffusion-5-full-medium'));
  assert.ok(CURATED_CHAT_MODELS.gemini.some((m) => m.id === 'gemini-4-hydrogen'));
  assert.ok(CURATED_CHAT_MODELS.openai.some((m) => m.id === 'gpt-6.1-terra'));

  assert.equal(classifyModelEntry('gemini', 'models/gemini-3.8-flash'), 'chat');
  assert.equal(classifyModelEntry('gemini', 'models/gemini-nano-banana-3'), 'image');
  assert.equal(classifyModelEntry('gemini', 'models/text-embedding-004'), null);
  assert.equal(classifyModelEntry('openai', 'gpt-image-2.6-sunburst'), 'image');
  assert.equal(classifyModelEntry('openai', 'gpt-4-turbo'), 'chat');
  assert.equal(classifyModelEntry('openai', 'gpt-3.5-turbo'), 'chat');
  assert.equal(classifyModelEntry('qwen', 'qwen-turbo'), 'chat');
  assert.equal(classifyModelEntry('openai', 'tts-1-hd'), null);
  assert.equal(classifyModelEntry('openai', 'whisper-1'), null);
  assert.equal(classifyModelEntry('pollinations', 'flux-anime'), 'image');
  assert.equal(classifyModelEntry('pollinations', 'turbo'), 'image');
});

test('model-catalog-helper: parseProviderModelsResponse 與 TTL 快取／離線退回', async () => {
  const gemParsed = parseProviderModelsResponse('gemini', {
    models: [
      { name: 'models/gemini-3.8-flash', displayName: 'Gemini 3.8 Flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-nano-banana-3', displayName: 'Nano Banana 3', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/embedding-001', supportedGenerationMethods: ['embedContent'] },
    ],
  });
  assert.deepEqual(gemParsed.chat.map((m) => m.id), ['gemini-3.8-flash']);
  assert.deepEqual(gemParsed.image.map((m) => m.id), ['gemini-nano-banana-3']);

  const oaParsed = parseProviderModelsResponse('openai', {
    data: [
      { id: 'gpt-6.1-terra', created: 200 },
      { id: 'gpt-image-2.6-flare', created: 300 },
      { id: 'gpt-4o-realtime-preview', created: 100 },
    ],
  });
  assert.deepEqual(oaParsed.chat.map((m) => m.id), ['gpt-6.1-terra']);
  assert.deepEqual(oaParsed.image.map((m) => m.id), ['gpt-image-2.6-flare']);

  const offline = await fetchLiveProviderModels({
    provider: 'gemini',
    apiKey: '',
    fetchImpl: async () => { throw new Error('should not call'); },
  });
  assert.equal(offline.source, 'fallback');
  assert.ok(offline.image.some((m) => m.id === 'gemini-nano-banana-3'));

  let calls = 0;
  const svc = createModelCatalogService({
    ttlMs: 60_000,
    fetchImpl: async () => {
      calls += 1;
      return {
        ok: true,
        json: async () => ({ data: [{ id: 'gpt-6.2-next', created: 999 }] }),
      };
    },
  });
  const first = await svc.getProviderCatalog({ provider: 'openai', apiKey: 'sk-test' });
  const second = await svc.getProviderCatalog({ provider: 'openai', apiKey: 'sk-test' });
  const forced = await svc.getProviderCatalog({ provider: 'openai', apiKey: 'sk-test', force: true });
  const otherAcct = await svc.getProviderCatalog({ provider: 'openai', apiKey: 'sk-other-account' });
  assert.equal(first.source, 'live');
  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.equal(forced.cached, false);
  assert.equal(otherAcct.cached, false);
  assert.equal(calls, 3);
});

test('image-providers-helper: extractFirstPngFromZip 超過 32 MB 解壓上限時安全拒絕', async () => {
  const zlib = await import('node:zlib');
  const { extractFirstPngFromZip } = await import('../../server/image-providers-helper.mjs');
  const huge = Buffer.alloc(33 * 1024 * 1024, 0);
  const deflated = zlib.deflateRawSync(huge);
  const nameBuf = Buffer.from('bomb.png', 'utf8');
  const lfh = Buffer.alloc(30);
  lfh.writeUInt32LE(0x04034b50, 0);
  lfh.writeUInt16LE(20, 4);
  lfh.writeUInt16LE(8, 8);
  lfh.writeUInt32LE(deflated.length, 18);
  lfh.writeUInt32LE(huge.length, 22);
  lfh.writeUInt16LE(nameBuf.length, 26);
  const zip = Buffer.concat([lfh, nameBuf, deflated]);
  assert.throws(() => extractFirstPngFromZip(zip));
});

test('AnimaVN v2026.11.30–12.5: LineRunner 字素切分不拆斷 emoji', async () => {
  const sample = '晚安✨❤️👨‍👩‍👧';
  const graphemes = splitGraphemes(sample);
  assert.deepEqual(graphemes, ['晚', '安', '✨', '❤️', '👨‍👩‍👧']);
  assert.equal(wholeCharEnd('A❤️B', 2), 3);

  const runner = new LineRunner({ speed: 10, autoAdvance: false });
  const frames = [];
  await new Promise((resolve) => {
    runner.start(['✨👨‍👩‍👧'], {
      onLineChange: (text, _idx, _len, typing) => {
        if (typing && text) frames.push(text);
      },
      onFinish: resolve,
    });
  });
  assert.ok(frames.every((f) => !f.includes('\uFFFD')));
  assert.equal(frames[0], '✨');
  assert.equal(frames[1], '✨👨‍👩‍👧');
});

test('AnimaVN v2026.11.30–12.5: vn-script 串流殘片保護與 XML 標籤、macro-engine 換行空白', () => {
  assert.equal(trimPartialVnTag('「早安。」<emoti'), '「早安。」');
  assert.equal(trimPartialVnTag('「早安。」<sprite:微笑'), '「早安。」');
  assert.equal(trimPartialVnTag('<sprite>「早安。」'), '<sprite>「早安。」');

  const parsed = parseVnScript('<emotion>shy</emotion>「別這樣看著我。」');
  assert.equal(parsed.lines.length, 1);
  assert.equal(parsed.lines[0].text, '「別這樣看著我。」');
  assert.equal(parsed.lines[0].emotion, 'shy');

  const expanded = evaluateMacros('第一行{{newline}}空白[{{space}}]{{if 1}}KeepCase{{/if}}');
  assert.equal(expanded, '第一行\n空白[ ]KeepCase');
});

test('AnimaVN v2026.11.30–12.5: asset-gate LRU 與切頁重解、wait-label 階段提示、backlog 模型欄位', async () => {
  let visState = 'visible';
  let visListener = null;
  let decodeCalls = 0;
  class FakeImage {
    set src(val) {
      this._src = val;
      this.complete = true;
      if (this.onload) this.onload();
    }
    get src() { return this._src; }
    async decode() { decodeCalls += 1; }
  }
  const gate = createAssetGate({
    maxDecoded: 2,
    doc: {
      get visibilityState() { return visState; },
      addEventListener: (_ev, fn) => { visListener = fn; },
    },
    ImageCtor: FakeImage,
  });

  await gate.decodeImage('a.webp');
  await gate.decodeImage('b.webp');
  await gate.decodeImage('c.webp');
  assert.equal(gate.decodedCount(), 2);
  assert.equal(gate.isDecoded('a.webp'), false);
  assert.equal(gate.isDecoded('c.webp'), true);

  visState = 'hidden';
  visListener();
  assert.equal(gate.decodedCount(), 0);
  const beforeVisible = decodeCalls;
  visState = 'visible';
  visListener();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(decodeCalls > beforeVisible);

  assert.equal(formatWaitLabel(4000, { lang: 'zh' }), '正在組織語言… 4s');
  assert.equal(formatWaitLabel(16000, { lang: 'zh' }), '正在組織語言… 16s (・_・;)');
  assert.equal(formatWaitLabel(65000, { lang: 'zh' }), '正在組織語言… 65s (；´Д｀)');
  assert.equal(formatWaitLabel(12000, { thinking: true, lang: 'zh' }), '正在思考… 12s');

  const entries = buildBacklogEntries([
    { role: 'ai', text: '早安', model: 'claude-sonnet-5', provider: 'anthropic', latencyMs: 820 },
  ]);
  assert.equal(entries[0].model, 'claude-sonnet-5');
  assert.equal(entries[0].provider, 'anthropic');
  assert.equal(entries[0].latencyMs, 820);
});

test('model-catalog: mergeModelsIntoSelect 無破壞性合併且保留目前選取項', () => {
  const createEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      label: '',
      value: '',
      textContent: '',
      selected: false,
      children: [],
      parentNode: null,
      appendChild(child) {
        child.parentNode = el;
        el.children.push(child);
        return child;
      },
      insertBefore(child, ref) {
        child.parentNode = el;
        const idx = el.children.indexOf(ref);
        if (idx >= 0) el.children.splice(idx, 0, child);
        else el.children.push(child);
        return child;
      },
      querySelector(sel) {
        if (sel === '#savedCustomModels') return el.children.find((c) => c.id === 'savedCustomModels') || null;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'optgroup') return el.children.filter((c) => c.tagName === 'OPTGROUP');
        if (sel === 'option') {
          const out = [];
          for (const c of el.children) {
            if (c.tagName === 'OPTION') out.push(c);
            else if (c.tagName === 'OPTGROUP') out.push(...c.children.filter((k) => k.tagName === 'OPTION'));
          }
          return out;
        }
        return [];
      },
    };
    return el;
  };

  const doc = { createElement: createEl };
  const select = createEl('select');
  select.ownerDocument = doc;
  const gOpenai = createEl('optgroup');
  gOpenai.label = 'GPT / OpenAI';
  const optExisting = createEl('option');
  optExisting.value = 'openai::gpt-6.1-terra';
  optExisting.textContent = 'GPT-6.1 Terra';
  gOpenai.appendChild(optExisting);
  select.appendChild(gOpenai);

  const optCustom = createEl('option');
  optCustom.value = 'custom::__custom__';
  select.appendChild(optCustom);

  Object.defineProperty(select, 'options', {
    get: () => select.querySelectorAll('option'),
  });
  select.value = 'openai::gpt-6.1-terra';

  const added = mergeModelsIntoSelect(select, {
    openai: [
      { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra' },
      { id: 'gpt-6.2-preview', label: 'GPT-6.2 Preview' },
    ],
  });
  assert.equal(added, 1);
  assert.equal(select.value, 'openai::gpt-6.1-terra');
  assert.ok(select.options.some((o) => o.value === 'openai::gpt-6.2-preview'));
});
