import zlib from 'node:zlib';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const ZIP_LFH_SIG = 0x04034b50;
const ZIP_CDH_SIG = 0x02014b50;
const ZIP_EOCD_SIG = 0x06054b50;

/**
 * 偵測二進位緩衝區的圖片 MIME 類型（PNG / JPEG / WebP），非圖片則回傳 null。
 */
export function detectImageMime(buf) {
  const b = Buffer.isBuffer(buf)
    ? buf
    : Buffer.from(buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf || []);
  if (b.length >= 8 && b.subarray(0, 8).equals(PNG_MAGIC)) return 'image/png';
  if (b.length >= 3 && b.subarray(0, 3).equals(JPEG_MAGIC)) return 'image/jpeg';
  if (b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/**
 * 解析前端傳入的圖片尺寸字串（如 "1536x864"），回傳夾限於 512..1536 的寬高與最接近比例字串。
 */
export function parseImageSize(size = '1536x864') {
  const match = String(size || '').trim().match(/^(\d{3,4})\s*[xX×]\s*(\d{3,4})$/);
  const w = match ? clampInt(match[1], 512, 1536, 1536) : 1536;
  const h = match ? clampInt(match[2], 512, 1536, 864) : 864;
  let aspectRatio = '16:9';
  if (w === h) {
    aspectRatio = '1:1';
  } else if (h > w) {
    aspectRatio = h / w >= 1.65 ? '9:16' : '3:4';
  } else {
    aspectRatio = w / h >= 1.4 ? '16:9' : '4:3';
  }
  return { w, h, aspectRatio };
}

/**
 * 將任意請求尺寸對齊至 NovelAI 支援的 64 倍數安全解析度，避免超過單次生圖像素上限。
 */
export function normalizeNovelAiSize(w = 1536, h = 864) {
  const srcW = clampInt(w, 512, 1536, 1536);
  const srcH = clampInt(h, 512, 1536, 864);
  if (srcW === srcH) return { width: 1024, height: 1024 };
  if (srcW > srcH) {
    if (srcW / srcH < 1.35) return { width: 1152, height: 896 };
    return { width: 1216, height: 832 };
  }
  if (srcH / srcW < 1.35) return { width: 896, height: 1152 };
  return { width: 832, height: 1216 };
}

/**
 * 建立 Pollinations.ai 免金鑰公開圖片生成端點 URL。
 */
export function buildPollinationsUrl({ prompt, width = 1536, height = 864, model = 'flux', negativePrompt = '' } = {}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw Error('Pollinations 生圖提示詞不可為空');
  const w = clampInt(width, 512, 1536, 1536);
  const h = clampInt(height, 512, 1536, 864);
  const m = String(model || 'flux').trim() || 'flux';
  let url = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=${w}&height=${h}&model=${encodeURIComponent(m)}&nologo=true&enhance=false`;
  const neg = String(negativePrompt || '').trim();
  if (neg) url += `&negative=${encodeURIComponent(neg)}`;
  return url;
}

function findEocdOffset(buf) {
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i -= 1) {
    if (buf.readUInt32LE(i) === ZIP_EOCD_SIG) return i;
  }
  return -1;
}

function collectCentralDirSizes(buf) {
  const sizes = new Map();
  const eocdOffset = findEocdOffset(buf);
  if (eocdOffset < 0 || eocdOffset + 22 > buf.length) return sizes;
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cursor = cdOffset;
  for (let i = 0; i < totalEntries && cursor + 46 <= buf.length; i += 1) {
    if (buf.readUInt32LE(cursor) !== ZIP_CDH_SIG) break;
    const compSize = buf.readUInt32LE(cursor + 20);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    sizes.set(localHeaderOffset, compSize);
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  return sizes;
}

/**
 * 從 NovelAI 回傳的 ZIP 封裝二進位緩衝區解壓第一張有效 PNG 圖片。
 */
export function extractFirstPngFromZip(zipBuffer) {
  const buf = Buffer.isBuffer(zipBuffer)
    ? zipBuffer
    : Buffer.from(zipBuffer instanceof ArrayBuffer ? new Uint8Array(zipBuffer) : zipBuffer || []);

  if (buf.length < 8) {
    throw Error('圖片回應資料過短，無法解析 PNG');
  }
  // 若上游直接回傳裸 PNG 而非 ZIP，直接放行
  if (buf.subarray(0, 8).equals(PNG_MAGIC)) {
    return buf;
  }

  const cdSizes = collectCentralDirSizes(buf);
  let offset = 0;
  let firstPngCandidate = null;

  while (offset + 30 <= buf.length) {
    if (buf.readUInt32LE(offset) !== ZIP_LFH_SIG) {
      offset += 1;
      continue;
    }
    const flags = buf.readUInt16LE(offset + 6);
    const method = buf.readUInt16LE(offset + 8);
    let compSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    if (dataStart > buf.length) break;

    if (compSize === 0 && (flags & 0x0008) && cdSizes.has(offset)) {
      compSize = cdSizes.get(offset);
    }
    if (compSize <= 0 || dataStart + compSize > buf.length) {
      offset = dataStart;
      continue;
    }

    const fileName = buf.subarray(nameStart, nameStart + nameLen).toString('utf8');
    const compressed = buf.subarray(dataStart, dataStart + compSize);
    let output = null;
    if (method === 0) {
      output = Buffer.from(compressed);
    } else if (method === 8) {
      // 限制單張圖片最大解壓為 32 MB，防止異常壓縮包造成 OOM
      output = zlib.inflateRawSync(compressed, { maxOutputLength: 32 * 1024 * 1024 });
    }

    if (output && output.length >= 8 && output.subarray(0, 8).equals(PNG_MAGIC)) {
      if (fileName.toLowerCase().endsWith('.png')) return output;
      if (!firstPngCandidate) firstPngCandidate = output;
    }
    offset = dataStart + compSize;
  }

  if (firstPngCandidate) return firstPngCandidate;
  throw Error('ZIP 封裝內未找到有效的 PNG 圖片資料');
}

/**
 * 解析 NovelAI 或其中轉站回傳的圖片回應：支援直接裸圖（PNG / JPEG / WebP）或 ZIP 壓縮包。
 */
export function extractNovelAiImage(rawBuffer) {
  const buf = Buffer.isBuffer(rawBuffer)
    ? rawBuffer
    : Buffer.from(rawBuffer instanceof ArrayBuffer ? new Uint8Array(rawBuffer) : rawBuffer || []);
  const directMime = detectImageMime(buf);
  if (directMime) {
    return { buffer: buf, mime: directMime };
  }
  const pngBuf = extractFirstPngFromZip(buf);
  return { buffer: pngBuf, mime: 'image/png' };
}

/**
 * 組裝 NovelAI V4 / V4.5 / V5 生圖請求酬載，支援 V4.5/V5 角色參考圖（Precise Reference）。
 */
export function buildNovelAiPayload({
  model = 'nai-diffusion-5-curated',
  prompt,
  negativePrompt = '',
  width = 1216,
  height = 832,
  referenceImage = null,
} = {}) {
  const cleanModel = String(model || 'nai-diffusion-5-curated').trim() || 'nai-diffusion-5-curated';
  const cleanPrompt = String(prompt || '').trim();
  const cleanNeg = String(negativePrompt || '').trim();
  const parameters = {
    width,
    height,
    scale: 5,
    sampler: 'k_euler_ancestral',
    steps: 28,
    n_samples: 1,
    ucPreset: 0,
    qualityToggle: true,
    ...(cleanNeg ? { negative_prompt: cleanNeg } : {}),
  };

  if (/^nai-diffusion-(?:4-5|5)/i.test(cleanModel)) {
    parameters.params_version = 3;
    parameters.v4_prompt = {
      caption: { base_caption: cleanPrompt, char_captions: [] },
      use_coords: false,
      use_order: true,
    };
    if (cleanNeg) {
      parameters.v4_negative_prompt = {
        caption: { base_caption: cleanNeg, char_captions: [] },
        legacy_uc: false,
      };
    }
    if (referenceImage?.data) {
      parameters.director_reference_images = [referenceImage.data];
      parameters.director_reference_descriptions = [
        {
          caption: { base_caption: 'character&style', char_captions: [] },
          legacy_uc: false,
        },
      ];
      parameters.director_reference_strength_values = [1];
      parameters.director_reference_secondary_strength_values = [1];
      parameters.director_reference_information_extracted = [1];
    }
  }

  return {
    input: cleanPrompt,
    model: cleanModel,
    action: 'generate',
    parameters,
  };
}

/**
 * 解析並驗證前端傳入的女主參考立繪 Data URL（僅允許 PNG / JPEG / WebP，並限制解碼後大小上限）。
 */
export function parseReferenceImageDataUrl(raw, maxBytes = 2 * 1024 * 1024) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([a-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const cleanB64 = match[2].replace(/\s+/g, '');
  if (!cleanB64) return null;
  const pad = cleanB64.endsWith('==') ? 2 : (cleanB64.endsWith('=') ? 1 : 0);
  const bytes = Math.floor((cleanB64.length * 3) / 4) - pad;
  if (bytes <= 0 || bytes > maxBytes) return null;
  return { mimeType, data: cleanB64, bytes };
}
