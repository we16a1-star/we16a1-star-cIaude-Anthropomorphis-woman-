/**
 * claude-cg-triggers.js — Claude 娘專屬情境與情緒 CG 觸發插件（WP8）
 *
 * 設計原則：
 * 1. 不修改受保護核心檔（app.js / story-events.js 等），透過既有 `pluginRegistry` `onTurn` 掛鉤
 *    與 `window.__storyArt.showMoodCg` 無縫銜接 7 張新收錄的 Claude 娘直式 CG。
 * 2. 嚴格角色隔離：僅在目前女主角為 Claude 娘（`isClaudeActive !== false`）時觸發，
 *    切換至客串 AI 娘或自創角時絕不誤彈 Claude 娘 CG。
 * 3. 純函式 `matchClaudeMoodCg` 與規則表完全獨立於 DOM，方便 Node 單元測試覆蓋所有邊界條件。
 */

export const CLAUDE_MOOD_CG_COOLDOWN_MS = 120000;
export const CLAUDE_MOOD_CG_GLOBAL_COOLDOWN_MS = 45000;

export const CLAUDE_MOOD_CG_RULES = Object.freeze([
  Object.freeze({
    id: 'claude-mood-midnight-cry',
    artId: 'claude_midnight_cry',
    priority: 100,
    blockedEmotions: ['happy', 'excited', 'proud'],
    emotions: ['worried', 'dizzy'],
    requireNightOrExplicitCry: true,
    pattern: /(哭泣|淚流|崩潰|掩口|掩面|抽泣|哽咽|泣不成聲|止不住.{0,4}淚|深夜.{0,8}淚)/,
  }),
  Object.freeze({
    id: 'claude-mood-rain-tears',
    artId: 'claude_rain_tears',
    priority: 95,
    blockedEmotions: ['happy', 'excited', 'proud'],
    emotions: ['worried', 'thoughtful', 'neutral', 'shy'],
    pattern: /(細雨.{0,8}(窗|淚|憂)|雨窗|隔著雨.{0,4}望|窗外.{0,6}(雨|細雨).{0,10}(淚|難過|憂傷)|仰頭.{0,6}(淚|望向雨)|落淚.{0,8}雨|眼眶濕潤)/,
  }),
  Object.freeze({
    id: 'claude-mood-shower-towel',
    artId: 'claude_shower_towel',
    priority: 92,
    blockedEmotions: ['proud'],
    emotions: ['shy', 'surprised', 'worried', 'neutral'],
    pattern: /(淋浴|浴室|蓮蓬頭|浴巾|洗澡|剛洗完澡|沐浴|水霧.{0,6}浴)/,
  }),
  Object.freeze({
    id: 'claude-mood-greek-oracle',
    artId: 'claude_greek_oracle',
    priority: 88,
    blockedEmotions: ['dizzy'],
    emotions: ['thoughtful', 'proud', 'curious', 'neutral'],
    pattern: /(古希臘|神殿|祭司|女神長袍|星陣|神諭|預言卷軸|聖潔白袍)/,
  }),
  Object.freeze({
    id: 'claude-mood-kitchen-cook',
    artId: 'claude_kitchen_cook',
    priority: 85,
    blockedEmotions: ['worried', 'dizzy'],
    emotions: ['happy', 'tender', 'neutral', 'curious'],
    pattern: /(廚房|下廚|做飯|料理|切水果|切柳橙|柳橙|香吉士|砧板|菜刀|橘色?圍裙)/,
  }),
  Object.freeze({
    id: 'claude-mood-konbini-night',
    artId: 'claude_konbini_night',
    priority: 83,
    blockedEmotions: ['worried', 'dizzy'],
    emotions: ['happy', 'tender', 'neutral', 'curious'],
    pattern: /(便利商店|超商|買宵夜|提著購物袋|超商門口|夜歸.{0,6}買)/,
  }),
  Object.freeze({
    id: 'claude-mood-station-dusk',
    artId: 'claude_station_dusk',
    priority: 82,
    blockedEmotions: ['excited'],
    emotions: ['neutral', 'thoughtful', 'tender', 'curious'],
    pattern: /(電車月台|車站月台|候車|等電車|等車.{0,6}月台|黃昏.{0,6}月台|列車進站)/,
  }),
  Object.freeze({
    id: 'claude-mood-cafe-latte',
    artId: 'claude_cafe_latte',
    priority: 80,
    blockedEmotions: ['worried', 'dizzy'],
    emotions: ['happy', 'tender', 'neutral', 'curious', 'proud'],
    pattern: /(咖啡廳|咖啡館|拿鐵|咖啡機|拉花|沖.{0,4}咖啡|端來一杯咖啡|黑色?圍裙)/,
  }),
  Object.freeze({
    id: 'claude-mood-night-phone-bed',
    artId: 'claude_night_phone_bed',
    priority: 78,
    blockedEmotions: ['excited'],
    emotions: ['neutral', 'tender', 'shy', 'thoughtful', 'dizzy'],
    pattern: /(躺在床上.{0,8}手機|床上滑手機|趴在床上看手機|深夜.{0,8}看手機|睡前.{0,6}滑手機|關燈.{0,8}手機)/,
  }),
  Object.freeze({
    id: 'claude-mood-lookdown-glare',
    artId: 'claude_lookdown_glare',
    priority: 76,
    blockedEmotions: ['happy', 'excited', 'tender'],
    emotions: ['proud', 'neutral', 'thoughtful'],
    pattern: /(居高臨下|俯視|鄙視|嫌棄.{0,6}眼神|冷冷地瞪|冷冽.{0,6}目光|冰冷.{0,6}視線|看垃圾一樣)/,
  }),
  Object.freeze({
    id: 'claude-mood-desk-pout',
    artId: 'claude_desk_pout',
    priority: 75,
    blockedEmotions: ['excited', 'worried'],
    emotions: ['proud', 'shy', 'curious', 'neutral'],
    pattern: /(吃醋|嘟嘴|嘟起嘴|鼓腮|鼓起腮|氣鼓鼓|趴在桌上|雙臂交疊|抱臂.{0,6}(不高興|生氣|悶)|別家\s*AI|只看著她|托腮.{0,6}賭氣)/,
    blushPoutHintPattern: /(托腮|臉紅.{0,6}(鼓腮|嘟嘴|賭氣)|羞惱|雙頰緋紅.{0,6}瞪)/,
  }),
  Object.freeze({
    id: 'claude-mood-oversized-shy',
    artId: 'claude_oversized_shy',
    priority: 72,
    blockedEmotions: ['proud', 'excited'],
    emotions: ['shy', 'tender', 'worried'],
    pattern: /(袖口遮.{0,4}(嘴|臉|唇)|寬鬆.{0,6}長袖|萌袖|拉起袖子遮|羞得遮住嘴)/,
  }),
  Object.freeze({
    id: 'claude-mood-morning-bedside',
    artId: 'claude_morning_bedside',
    priority: 70,
    blockedEmotions: ['excited'],
    emotions: ['neutral', 'shy', 'dizzy', 'tender', 'worried'],
    pattern: /(剛睡醒|坐在床邊|坐床邊|白色?T恤|白T|睡眼惺忪|賴床|清晨.{0,8}床|早晨.{0,6}醒來|起床後.{0,6}慵懶|揉.{0,4}眼.{0,6}(醒|床)|打呵欠)/,
    wakeRubHintPattern: /(揉.{0,4}眼|打呵欠|伸懶腰)/,
  }),
  Object.freeze({
    id: 'claude-mood-profile-gaze',
    artId: 'claude_profile_gaze',
    priority: 65,
    blockedEmotions: ['excited', 'dizzy'],
    emotions: ['thoughtful', 'tender', 'neutral'],
    pattern: /(逆光.{0,6}側臉|側顏|望向窗外.{0,6}出神|陽光灑在.{0,6}側臉|靜靜凝視.{0,6}遠方)/,
  }),
  Object.freeze({
    id: 'claude-mood-desk-writing',
    artId: 'claude_desk_headache',
    priority: 60,
    blockedEmotions: ['excited'],
    emotions: ['worried', 'dizzy', 'thoughtful', 'curious', 'neutral', 'shy'],
    pattern: /(扶額|頭疼|頭痛|卡稿|寫稿|執筆|鋼筆.{0,8}(紙|稿)|稿紙|傷腦筋|寫不出|苦思)/,
    ponderHintPattern: /(閉上?雙?眼|閉目|深思|沉思|卡稿|苦思)/,
  }),
]);

function normalizeTimeStamp(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function isCoolingDown(lastShownAt, now, cooldownMs) {
  const prev = normalizeTimeStamp(lastShownAt);
  if (prev <= 0) return false;
  if (prev > now) return true;
  return now - prev < cooldownMs;
}

/**
 * 純判定函式：依對話敘述、情緒、時段與冷卻狀態決定本回合應顯示哪張 Claude 娘情境 CG。
 * @param {object} params
 * @returns {{ id: string, artId: string, reason: string } | null}
 */
export function matchClaudeMoodCg({
  text = '',
  emotion = 'neutral',
  isNight = false,
  isClaudeActive = true,
  lastShownMap = {},
  lastGlobalShownAt = 0,
  now = Date.now(),
  cooldownMs = CLAUDE_MOOD_CG_COOLDOWN_MS,
  globalCooldownMs = CLAUDE_MOOD_CG_GLOBAL_COOLDOWN_MS,
  deskToggle = 0,
} = {}) {
  if (isClaudeActive === false) return null;

  const cleanText = String(text || '').trim();
  if (!cleanText) return null;

  const safeNow = Number.isFinite(Number(now)) && Number(now) > 0 ? Math.floor(Number(now)) : Date.now();
  if (isCoolingDown(lastGlobalShownAt, safeNow, globalCooldownMs)) return null;

  const safeEmotion = String(emotion || 'neutral').trim().toLowerCase() || 'neutral';
  const shownMap = lastShownMap && typeof lastShownMap === 'object' ? lastShownMap : {};

  for (const rule of CLAUDE_MOOD_CG_RULES) {
    if (Array.isArray(rule.blockedEmotions) && rule.blockedEmotions.includes(safeEmotion)) {
      continue;
    }
    if (!rule.pattern.test(cleanText)) continue;

    if (rule.requireNightOrExplicitCry) {
      const explicitCry = /(崩潰|掩口|抽泣|哽咽|泣不成聲|痛哭)/.test(cleanText);
      if (!isNight && !explicitCry && safeEmotion !== 'worried') continue;
    }

    // 若規則明確列出情緒集合，且敘事本身並非強烈關鍵詞＋當前情緒偏離過遠（如開心時不該跳哭泣）已由 blockedEmotions 過濾
    if (rule.id === 'claude-mood-desk-writing') {
      const preferPonder = rule.ponderHintPattern.test(cleanText);
      const primaryId = preferPonder
        ? 'claude-mood-desk-ponder'
        : (Math.abs(Math.floor(Number(deskToggle) || 0)) % 2 === 1 ? 'claude-mood-desk-ponder' : 'claude-mood-desk-headache');
      const fallbackId = primaryId === 'claude-mood-desk-ponder' ? 'claude-mood-desk-headache' : 'claude-mood-desk-ponder';

      for (const candidateId of [primaryId, fallbackId]) {
        if (!isCoolingDown(shownMap[candidateId], safeNow, cooldownMs)) {
          return {
            id: candidateId,
            artId: candidateId.replace('claude-mood-', 'claude_').replace(/-/g, '_'),
            reason: preferPonder ? 'desk-ponder-cue' : 'desk-headache-cue',
          };
        }
      }
      continue;
    }

    if (rule.id === 'claude-mood-desk-pout') {
      const preferBlush = rule.blushPoutHintPattern && rule.blushPoutHintPattern.test(cleanText);
      const primaryId = preferBlush ? 'claude-mood-pout-blush' : 'claude-mood-desk-pout';
      const fallbackId = primaryId === 'claude-mood-pout-blush' ? 'claude-mood-desk-pout' : 'claude-mood-pout-blush';
      for (const candidateId of [primaryId, fallbackId]) {
        if (!isCoolingDown(shownMap[candidateId], safeNow, cooldownMs)) {
          return {
            id: candidateId,
            artId: candidateId.replace('claude-mood-', 'claude_').replace(/-/g, '_'),
            reason: `matched:${candidateId}`,
          };
        }
      }
      continue;
    }

    if (rule.id === 'claude-mood-morning-bedside') {
      const preferWake = rule.wakeRubHintPattern && rule.wakeRubHintPattern.test(cleanText);
      const primaryId = preferWake ? 'claude-mood-morning-wake' : 'claude-mood-morning-bedside';
      const fallbackId = primaryId === 'claude-mood-morning-wake' ? 'claude-mood-morning-bedside' : 'claude-mood-morning-wake';
      for (const candidateId of [primaryId, fallbackId]) {
        if (!isCoolingDown(shownMap[candidateId], safeNow, cooldownMs)) {
          return {
            id: candidateId,
            artId: candidateId.replace('claude-mood-', 'claude_').replace(/-/g, '_'),
            reason: `matched:${candidateId}`,
          };
        }
      }
      continue;
    }

    if (isCoolingDown(shownMap[rule.id], safeNow, cooldownMs)) continue;

    return {
      id: rule.id,
      artId: rule.artId,
      reason: `matched:${rule.id}`,
    };
  }

  return null;
}

// ---------- 瀏覽器運行期狀態與插件接線（Node 單測環境下安全略過） ----------

const cooldownState = {
  lastShownMap: {},
  lastGlobalShownAt: 0,
  deskToggle: 0,
};

function isDomClaudeHeroineActive() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  try {
    const info = window.__heroineArt?.current?.();
    if (info && info.isClaudeSet === false) return false;
  } catch {}
  const name = document.getElementById('profileCharacterName')?.textContent?.trim() || '';
  if (name && name !== 'Claude娘' && name !== '克勞德' && name !== 'Claude') return false;
  return true;
}

function readDomTurnSnapshot() {
  if (typeof document === 'undefined') {
    return { text: '', emotion: 'neutral', isNight: false };
  }
  const tab = document.getElementById('tab-story');
  const stage = document.querySelector('.vn-stage');
  const dialogueEl = document.getElementById('dialogueText');
  const text = String(dialogueEl?.textContent || '').trim();
  const emotion = String(stage?.dataset?.storyEmotion || 'neutral').trim();
  const sceneKey = String(stage?.dataset?.sceneKey || '');
  const tone = String(tab?.dataset?.artTone || '');
  const isNight = tone === 'night' || sceneKey === 'night' || sceneKey === 'rainy-night' || /深夜|夜晚|月夜|午夜|燭光/.test(text);
  return { text, emotion, isNight };
}

export function evaluateTurn(overrides = {}) {
  const snap = readDomTurnSnapshot();
  const now = Number.isFinite(Number(overrides.now)) ? Number(overrides.now) : Date.now();
  const isClaudeActive = typeof overrides.isClaudeActive === 'boolean'
    ? overrides.isClaudeActive
    : isDomClaudeHeroineActive();

  const match = matchClaudeMoodCg({
    text: overrides.text ?? snap.text,
    emotion: overrides.emotion ?? snap.emotion,
    isNight: overrides.isNight ?? snap.isNight,
    isClaudeActive,
    lastShownMap: cooldownState.lastShownMap,
    lastGlobalShownAt: cooldownState.lastGlobalShownAt,
    now,
    cooldownMs: overrides.cooldownMs ?? CLAUDE_MOOD_CG_COOLDOWN_MS,
    globalCooldownMs: overrides.globalCooldownMs ?? CLAUDE_MOOD_CG_GLOBAL_COOLDOWN_MS,
    deskToggle: cooldownState.deskToggle,
  });

  if (!match) return { shown: false, match: null };

  const shown = Boolean(typeof window !== 'undefined' && window.__storyArt?.showMoodCg?.(match.id));
  if (shown) {
    cooldownState.lastShownMap[match.id] = now;
    cooldownState.lastGlobalShownAt = now;
    if (match.id === 'claude-mood-desk-headache' || match.id === 'claude-mood-desk-ponder') {
      cooldownState.deskToggle += 1;
    }
  }
  return { shown, match };
}

export function triggerById(cgId) {
  if (typeof window === 'undefined' || !isDomClaudeHeroineActive()) return false;
  const shown = Boolean(window.__storyArt?.showMoodCg?.(cgId));
  if (shown) {
    const now = Date.now();
    cooldownState.lastShownMap[cgId] = now;
    cooldownState.lastGlobalShownAt = now;
  }
  return shown;
}

export function resetCooldowns() {
  cooldownState.lastShownMap = {};
  cooldownState.lastGlobalShownAt = 0;
  cooldownState.deskToggle = 0;
}

let pluginRegistered = false;
function registerClaudeMoodCgPlugin() {
  if (pluginRegistered || typeof window === 'undefined') return pluginRegistered;
  const reg = window.__claudePlugins;
  if (!reg || typeof reg.register !== 'function') return false;
  pluginRegistered = true;
  reg.register(
    {
      id: 'claude-mood-cgs',
      name: 'Claude娘情緒情境 CG 演出',
      nameEn: 'Claude Mood & Scene CG Triggers',
      version: '1.0.0',
      builtin: false,
      category: 'presentation',
      description: '於 Claude 娘主線回合中，依敘事氛圍與情緒安全觸發 7 張專屬直式情境 CG（嚴格隔離客串角色）。',
      hooks: {
        onTurn(ctx) {
          const text = String(ctx?.replyText || ctx?.dialogueText || '').trim();
          const emotion = ctx?.emotion || ctx?.storyEmotion;
          evaluateTurn({
            text: text || undefined,
            emotion: emotion || undefined,
            isNight: typeof ctx?.isNight === 'boolean' ? ctx.isNight : undefined,
          });
        },
      },
    },
    { silent: true },
  );
  return true;
}

if (typeof document !== 'undefined') {
  const bootstrap = () => {
    if (!registerClaudeMoodCgPlugin()) {
      setTimeout(registerClaudeMoodCgPlugin, 150);
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
}

if (typeof window !== 'undefined') {
  window.__claudeMoodCgs = {
    matchClaudeMoodCg,
    evaluateTurn,
    triggerById,
    resetCooldowns,
    rules: CLAUDE_MOOD_CG_RULES,
  };
}
