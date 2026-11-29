import zlib from 'node:zlib';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ZIP_LFH_SIG = 0x04034b50;
const ZIP_CDH_SIG = 0x02014b50;
const ZIP_EOCD_SIG = 0x06054b50;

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
      output = zlib.inflateRawSync(compressed);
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
