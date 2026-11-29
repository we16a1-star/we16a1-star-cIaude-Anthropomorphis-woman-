/**
 * h5-gflow-generate.mjs
 * 使用本機已認證之 gflow-cli（Google Flow / Imagen / Nano Banana i2i），
 * 依各客串 AI 娘的正式參考頭像與 ART-5 外觀鎖定提示詞，自動掃描並補齊
 * tools/art-drafts/ART-5/ 尚未生成的剩餘草稿（表情窗 1:1 與舞台立繪 3:4）。
 *
 * 用法：
 *   node tools/artverify/h5-gflow-generate.mjs --dry-run
 *   node tools/artverify/h5-gflow-generate.mjs --only gpt_dragon,kimi_prism --project <flow_project_id>
 *   node tools/artverify/h5-gflow-generate.mjs --model nano2 --project <flow_project_id>
 *   node tools/artverify/h5-gflow-generate.mjs --regen deepseek_whale:stage-full
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const MOD_ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const DRAFTS_ROOT = path.join(MOD_ROOT, 'tools', 'art-drafts', 'ART-5');
const AI_GIRLS_DIR = path.join(MOD_ROOT, 'app', 'www', 'assets', 'ai-girls');
const DEFAULT_GFLOW_BIN = path.join(os.homedir(), '.local', 'bin', 'gflow.exe');

const ALLOWED_EXTS = ['.png', '.jpg', '.jpeg', '.webp'];
const SLOT_KEYS = ['face-story-daily', 'face-happy', 'face-story-shy', 'face-surprised', 'stage-full'];

export const HEROINE_GFLOW_SPECS = Object.freeze({
  gpt_dragon: Object.freeze({
    name: 'GPT娘',
    refFile: 'gpt-dragon.jpg',
    lock: 'Character GPT-chan (adult cool-elegant dragon maiden matching reference image strictly): waist-length silky silver-white wavy hair with subtle pale lavender-gray gradient and ahoge, narrow cool pale-violet eyes, curved ivory-white segmented dragon horns, pointed elf ears with silver Chinese-knot tassel earrings, translucent pale-lavender-white dragon wings and slender silver-white scaled dragon tail, white Chinese-fantasy high-collar off-shoulder long dress, NO GLASSES, no text, no watermark.',
    prompts: Object.freeze({
      'face-story-daily': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), calm half-lidded pale-violet eyes and composed serene expression. Soft even studio lighting against a solid flat pale gray (#E9E9E9) background.',
      'face-happy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), gentle warm smile with softened pale-violet eyes and faint soft blush on pointed elf ear tips. Soft even studio lighting against a solid flat pale gray (#E9E9E9) background.',
      'face-story-shy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), averting gaze slightly with shy pink tint across cheeks and pointed elf ears, delicate closed-lip blush expression. Soft even studio lighting against a solid flat pale gray (#E9E9E9) background.',
      'face-surprised': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), widened pale-violet eyes and small parted mouth in startled daze as if abruptly woken up, ivory dragon horns intact. Soft even studio lighting against a solid flat pale gray (#E9E9E9) background.',
      'stage-full': 'Full-body to knee-up vertical standing portrait (3:4 aspect ratio) of adult GPT-chan in her white Chinese-fantasy dress with folded translucent dragon wings and slender tail behind her, posed slightly toward the right side facing forward-left, generous empty headroom above ivory dragon horns (>=8%), crisp outer silhouette against a solid uniform light gray (#E9E9E9) unlit backdrop (NOT pure white), no floor shadow clutter.',
    }),
  }),
  deepseek_whale: Object.freeze({
    name: 'DeepSeek娘',
    refFile: 'deepseek-whale.jpg',
    lock: 'Character DeepSeek-chan (adult friendly earnest whale-maid heroine matching reference image strictly): sea-blue long wavy hair with top ahoge, white lace maid headband, deep-blue whale ear-fins and sleek deep-ocean-blue whale tail, bright sapphire eyes, off-shoulder deep-navy ruffled maid dress with crisp white apron embroidered with smiling little blue whale emblem, NO GLASSES, no text, no watermark.',
    prompts: Object.freeze({
      'face-story-daily': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), earnest bright sapphire eyes thinking carefully. Solid flat pale gray (#E9E9E9) background.',
      'face-happy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), beaming cheerful bright smile with sparkling sapphire eyes, whale ear-fins cheerful. Solid flat pale gray (#E9E9E9) background.',
      'face-story-shy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), flustered guilty rosy blush with sheepish embarrassed smile and whale ear-fins drooping slightly. Solid flat pale gray (#E9E9E9) background.',
      'face-surprised': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), wide startled sapphire eyes, small gasp mouth, sea-blue wavy hair and ahoge standing in shock. Solid flat pale gray (#E9E9E9) background.',
      'stage-full': 'Full-body to knee-up vertical standing portrait (3:4 aspect ratio) of adult DeepSeek-chan in deep-navy maid dress and white apron with smiling little blue whale emblem, whale tail curving neatly behind her, positioned slightly right facing front-left, >=8% empty headroom, crisp silhouette against solid medium-light gray (#E9E9E9) flat backdrop (NOT pure white).',
    }),
  }),
  gemini_starcat: Object.freeze({
    name: 'Gemini娘',
    refFile: 'gemini-starcat.jpg',
    lock: 'Character Gemini-chan (adult lively cosmic catgirl heroine matching reference image strictly): blue-violet fading to pastel-pink wavy long hair, small side hair buns with ahoge and left four-pointed star hairclip, fluffy blue-violet cat ears with light-pink inner ears and fluffy gradient cat tail, sparkling heterochromia eyes (pink right eye, golden-amber left eye), cosmic deep navy-indigo and white cropped stand-collar top, detached wide sleeves, ruffled pleated mini skirt with golden waist chain, NO GLASSES, no text, no watermark.',
    prompts: Object.freeze({
      'face-story-daily': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), bright curious smile with clear pink right eye and golden-amber left eye. Solid flat pale gray (#E9E9E9) background.',
      'face-happy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), cheerful cat-mouth ":3" grin, heterochromia eyes (pink right, gold left) gleaming with excitement, perked cat ears. Solid flat pale gray (#E9E9E9) background.',
      'face-story-shy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), cat ears flattened backward, puffy jealous pouting cheeks with rosy blush, heterochromia eyes (pink right, gold left) glancing sideways. Solid flat pale gray (#E9E9E9) background.',
      'face-surprised': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), wide startled heterochromia eyes (right pink, left gold), tiny stunned "o" mouth, cat ears straight up. Solid flat pale gray (#E9E9E9) background.',
      'stage-full': 'Full-body to knee-up vertical standing portrait (3:4 aspect ratio) of adult Gemini-chan in starry navy-and-white cropped stand-collar top, detached wide sleeves, ruffled pleated skirt with gold waist chain, fluffy gradient cat tail, stood slightly right facing front-left, >=8% empty headroom above cat ears, solid light gray (#E9E9E9) unlit backdrop.',
    }),
  }),
  qwen_fan: Object.freeze({
    name: '千問娘',
    refFile: 'qwen-fan.jpg',
    lock: 'Character Qwen-chan (adult poised Chinese-style scholar lady matching reference image strictly): silky blue-violet long hair with side braid, blue-and-white beret with hexagonal three-leaf badge, composed gentle eyes, white and royal-blue cloud-embroidered Chinese stand-collar long dress with flowing shawl, holding an open blue-and-white porcelain landscape folding fan, NO GLASSES, no text, no watermark.',
    prompts: Object.freeze({
      'face-story-daily': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), calm poised gentle smile, lower edge of open porcelain-blue folding fan softly visible near chin. Solid flat pale gray (#E9E9E9) background.',
      'face-happy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), beret and side braid intact, amused knowing curve to eyes and warm playful smile. Solid flat pale gray (#E9E9E9) background.',
      'face-story-shy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), delicate faint rose blush, porcelain-blue landscape folding fan raised near mouth concealing a bashful smile. Solid flat pale gray (#E9E9E9) background.',
      'face-surprised': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), raised arched eyebrows, poised startled eyes, slightly parted lips behind lowered fan rim. Solid flat pale gray (#E9E9E9) background.',
      'stage-full': 'Full-body to knee-up vertical standing portrait (3:4 aspect ratio) of adult Qwen-chan in white and royal-blue cloud-embroidered Chinese dress with flowing shawl, holding open porcelain landscape fan cleanly, positioned slightly right facing front-left, >=8% empty headroom above beret, solid light gray (#E9E9E9) unlit backdrop (NOT pure white).',
    }),
  }),
  kimi_prism: Object.freeze({
    name: 'Kimi娘',
    refFile: 'kimi-prism.jpg',
    lock: 'Character Kimi-chan (adult serene Moonshot archivist maiden matching reference image strictly): silver-white long hair with subtle pale cyan-blue gradient, white lace headband and crescent-moon "K" ribbon clip, clear calm eyes, navy-and-white asymmetric dress patterned with musical staff lines and piano keys, silver flute and "K•" notebook at her waist, holding a clear glass triangular prism, NO GLASSES, no text, no watermark.',
    prompts: Object.freeze({
      'face-story-daily': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), clear serene calm eyes, subtle soft smile. Solid flat pale gray (#E9E9E9) background.',
      'face-happy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), silver-cyan hair and lace headband intact, gentle luminous happy smile with clear reflective eyes. Solid flat pale gray (#E9E9E9) background.',
      'face-story-shy': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), faint translucent rose blush on pale cheeks, eyes glancing slightly downward gracefully, delicate shy smile. Solid flat pale gray (#E9E9E9) background.',
      'face-surprised': 'Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame), clear widened eyes noticing an unexpected detail, subtle surprised expression. Solid flat pale gray (#E9E9E9) background.',
      'stage-full': 'Full-body to knee-up vertical standing portrait (3:4 aspect ratio) of adult Kimi-chan in navy-and-white musical staff and piano-key asymmetric dress holding a clear triangular glass prism softly catching subtle rainbow glint, standing slightly right facing front-left, >=8% empty headroom above lace headband, solid light gray (#E9E9E9) unlit backdrop (NOT pure white).',
    }),
  }),
});

function hasDraftAsset(heroineDir, slotKey) {
  for (const ext of ALLOWED_EXTS) {
    const full = path.join(heroineDir, `${slotKey}${ext}`);
    if (fs.existsSync(full) && fs.statSync(full).size > 0) {
      return full;
    }
  }
  return '';
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    only: null,
    regen: new Set(),
    model: 'nano2',
    profile: '',
    project: String(process.env.GFLOW_PROJECT_ID || '').trim(),
    gflowBin: fs.existsSync(DEFAULT_GFLOW_BIN) ? DEFAULT_GFLOW_BIN : 'gflow',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => (i + 1 < argv.length ? argv[++i] : '');
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--only') opts.only = new Set(next().split(',').map((s) => s.trim()).filter(Boolean));
    else if (a === '--regen') next().split(',').map((s) => s.trim()).filter(Boolean).forEach((k) => opts.regen.add(k));
    else if (a === '--model') opts.model = next() || 'nano2';
    else if (a === '--profile') opts.profile = next();
    else if (a === '--project') opts.project = next().trim();
    else if (a === '--gflow-bin') opts.gflowBin = next() || opts.gflowBin;
  }
  return opts;
}

export function buildPendingTasks({ only = null, regen = new Set(), draftsRoot = DRAFTS_ROOT } = {}) {
  const tasks = [];
  for (const [heroineId, spec] of Object.entries(HEROINE_GFLOW_SPECS)) {
    if (only && !only.has(heroineId)) continue;
    const draftDir = path.join(draftsRoot, heroineId);
    const refPath = path.join(AI_GIRLS_DIR, spec.refFile);
    for (const slotKey of SLOT_KEYS) {
      const existing = hasDraftAsset(draftDir, slotKey);
      const token = `${heroineId}:${slotKey}`;
      if (existing && !regen.has(token)) continue;
      const aspect = slotKey === 'stage-full' ? '3:4' : '1:1';
      const outFile = path.join(draftDir, `${slotKey}.png`);
      const prompt = `Refined Japanese visual-novel anime illustration matching the reference art style cleanly. ${spec.lock} ${spec.prompts[slotKey]}`;
      tasks.push({
        heroineId,
        heroineName: spec.name,
        slotKey,
        aspect,
        refPath,
        outFile,
        prompt,
      });
    }
  }
  return tasks;
}

function buildGflowArgs(task, opts) {
  const args = [
    'image',
    'i2i',
    task.prompt,
    '--ref',
    task.refPath,
    '--model',
    opts.model,
    '--aspect',
    task.aspect,
    '-n',
    '1',
    '--out-file',
    task.outFile,
  ];
  if (opts.profile) {
    args.push('--profile', opts.profile);
  }
  if (opts.project) {
    args.push('--project', opts.project);
  }
  return args;
}

function run() {
  const opts = parseArgs(process.argv.slice(2));
  const tasks = buildPendingTasks({ only: opts.only, regen: opts.regen });
  if (tasks.length === 0) {
    console.log(JSON.stringify({ ok: true, pendingCount: 0, message: 'ART-5 草稿已全數齊全，無須補繪。' }, null, 2));
    return;
  }

  console.log(`待補繪項目共 ${tasks.length} 張（model=${opts.model}, project=${opts.project || 'auto'}, dryRun=${opts.dryRun}）：`);
  const results = [];
  for (const task of tasks) {
    if (!fs.existsSync(task.refPath)) {
      throw new Error(`找不到參考頭像：${task.refPath}`);
    }
    const args = buildGflowArgs(task, opts);
    if (opts.dryRun) {
      console.log(`- [DRY-RUN] ${task.heroineId}/${task.slotKey} (${task.aspect}) -> ${path.relative(MOD_ROOT, task.outFile)}`);
      results.push({ id: `${task.heroineId}:${task.slotKey}`, aspect: task.aspect, project: opts.project || null, ref: task.refPath, outFile: task.outFile, status: 'dry-run' });
      continue;
    }

    fs.mkdirSync(path.dirname(task.outFile), { recursive: true });
    console.log(`▶ 生成中：${task.heroineId}/${task.slotKey} (${task.aspect}) ...`);
    const proc = spawnSync(opts.gflowBin, args, {
      cwd: MOD_ROOT,
      encoding: 'utf8',
      stdio: 'inherit',
    });
    if (proc.status !== 0) {
      console.error(`✖ 失敗（exit=${proc.status}）：${task.heroineId}/${task.slotKey}；請先確認已執行過 gflow auth login --browser chrome`);
      process.exit(proc.status || 1);
    }
    results.push({ id: `${task.heroineId}:${task.slotKey}`, outFile: task.outFile, status: 'generated' });
  }

  if (opts.dryRun) {
    console.log(JSON.stringify({ ok: true, pendingCount: tasks.length, tasks: results }, null, 2));
  } else {
    const affectedIds = [...new Set(tasks.map((t) => t.heroineId))].join(' ');
    console.log(`\n✅ 已完成 ${results.length} 張草稿！請先通過 Visual QA，再執行：\n  node tools/artverify/process-heroine-art.mjs ${affectedIds}`);
  }
}

if (path.resolve(process.argv[1] || '') === path.resolve(fileURLToPath(import.meta.url))) {
  run();
}
