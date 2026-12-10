// G43：整張帶背景的插畫採單圖淡出／淡入；劇情 CG 只接受遊戲核准的結構化事件旗標。
const tab = document.getElementById('tab-story');
const stage = document.querySelector('.vn-stage');
const defaultArt = document.getElementById('storyDefaultArt');
const cgArt = document.getElementById('bundledStoryCg');
const grade = document.getElementById('storyArtGrade');
const transition = document.getElementById('storySceneTransition');
const dialogue = document.getElementById('dialogueText');
if (tab && stage && defaultArt && cgArt && grade && transition && dialogue) {
  const image = name => `assets/${name}`;
  // v2.5j/WP5：三大場景新素材（日間、晨光、夜間）已全數換為右側人物，鏡射清單正式歸零除役！
  const mirroredDefaultFiles = new Set([]);
  // v5 Step 2：ratio＝16:9 或 portrait；portrait 由 CSS 以前景完整＋背景模糊呈現。
  const cgEvents = [
    { flag: 'moon_bird', id: 'moon-bird', artId: '36372', file: 'g43-cg-moon-bird.jpg', alt: '月夜中發光信鳥送來書信的劇情 CG', once: true, tone: 'night', ratio: '16:9', blurBg: false },
    { flag: 'outing_memory', id: 'outing-memory', artId: '36369', file: 'g43-cg-outing-memory.jpg', alt: '克勞德在向日葵田閱讀的外出回憶 CG', once: true, tone: 'none', ratio: '16:9', blurBg: false },
    { flag: 'magic_touch', id: 'magic-touch', artId: '36374', file: 'g43-cg-magic-touch.jpg', alt: '克勞德觸碰發光面板的劇情 CG', once: true, tone: 'warm', ratio: '16:9', blurBg: false },
    { flag: 'vow', id: 'vow', artId: '36375', file: 'g43-cg-vow.jpg', alt: '克勞德感動祈願的劇情 CG', once: true, tone: 'none', ratio: '16:9', blurBg: false },
    { flag: 'letter', id: 'letter', artId: '36371', file: 'g43-cg-letter.jpg', alt: '克勞德燭光下閱讀信件的插入 CG', once: false, tone: 'none', ratio: '16:9', blurBg: false },
    { flag: 'goodnight', id: 'bed-goodnight', artId: '36455', file: 'g43-cg-bed-goodnight.jpg', alt: '夜晚臥室中克勞德趴在床上、羽毛筆指向畫面的晚安 CG', once: false, tone: 'night', ratio: '16:9', blurBg: false, textBoxPos: 'bottom-short' },
    { flag: 'goodnight', id: 'goodnight-reading', artId: '36628', file: 'g43-cg-goodnight-reading.jpg', alt: '克勞德夜裡蓋著被子讀書的晚安 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, textBoxPos: 'bottom-dark' },
    { flag: 'night_chat_reading', id: 'goodnight-reading', artId: '36628', file: 'g43-cg-goodnight-reading.jpg', alt: '克勞德夜裡蓋著被子讀書的夜間聊天 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, textBoxPos: 'bottom-dark' },
    { flag: 'cheek_pinch', id: 'cheek-pinch', artId: '36627', file: 'g43-cg-cheek-pinch.jpg', alt: '克勞德被捏臉頰、鼓起臉頰瞪人的觸碰反應 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true },
    // G43（WP5）：36685 只由 app.js 的本機判定呼叫，不開放 AI eventFlag；一出現在同一回合就不再排隊。
    { id: 'rare-goodnight', artId: '36685', file: 'g43-cg-goodnight.jpg', alt: '克勞德枕上閉眼大笑的稀有晚安 CG', once: false, tone: 'night', ratio: '16:9', blurBg: false, fadeMs: 400, clickToClose: true },
    // G43（WP6）：36629 臥室 CG，只供 WP7 本機條件呼叫；不掛 flag，不作預設或唯一素材。
    { id: 'nightgown', artId: '36629', file: 'g43-cg-goodnight-nightgown.jpg', alt: '克勞德夜裡穿著睡袍的臥室 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true },
    { flag: 'lakeside_sunset', id: 'lakeside-sunset', artId: '36622', file: 'g43-cg-lakeside.jpg', alt: '夕陽下湖畔的克勞德外出回憶 CG', once: true, tone: 'warm', ratio: 'portrait', blurBg: true },
    // G43（WP2）：雨夜專屬 CG；克勞德持書燭光 CG，佩戴日芒雛菊髮飾。
    { flag: 'rainy_night', id: 'rainy-night', artId: '36686', file: 'g43-cg-rainy-night-claude.jpg', alt: '雨夜中克勞德在燭光書桌旁手持古籍的劇情 CG', once: false, tone: 'night', ratio: '16:9', blurBg: false },
    // G43（WP8）：Claude 娘專屬情緒與情境 CG（僅由本機 claude-cg-triggers 判定呼叫；不掛 AI eventFlag，客串角不觸發）。
    { id: 'claude-mood-desk-headache', artId: 'claude_desk_headache', file: 'gallery/cgs/claude_desk_headache.jpg', alt: '午後書桌前克勞德執筆扶額煩惱的劇情 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-desk-ponder', artId: 'claude_desk_ponder', file: 'gallery/cgs/claude_desk_ponder.jpg', alt: '午後書桌前克勞德閉目執筆沉思卡稿的劇情 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-morning-bedside', artId: 'claude_morning_bedside', file: 'gallery/cgs/claude_morning_bedside.jpg', alt: '清晨床邊穿著菊花白 T 恤的克勞德居家慵懶 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-rain-tears', artId: 'claude_rain_tears', file: 'gallery/cgs/claude_rain_tears.jpg', alt: '細雨窗前仰頭望向窗外悄悄落淚的克勞德 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-midnight-cry', artId: 'claude_midnight_cry', file: 'gallery/cgs/claude_midnight_cry.jpg', alt: '深夜冷藍燈光下克勞德掩口拭淚低泣的劇情 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-cafe-latte', artId: 'claude_cafe_latte', file: 'gallery/cgs/claude_cafe_latte.jpg', alt: '陽光咖啡廳中繫上黑圍裙微笑遞出拿鐵的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-desk-pout', artId: 'claude_desk_pout', file: 'gallery/cgs/claude_desk_pout.jpg', alt: '暖陽書桌前克勞德交疊雙臂鼓腮吃醋嘟嘴的 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-morning-wake', artId: 'claude_morning_wake', file: 'gallery/cgs/claude_morning_wake.jpg', alt: '晨光床上穿著菊花白 T 恤揉眼初醒的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-pout-blush', artId: 'claude_pout_blush', file: 'gallery/cgs/claude_pout_blush.jpg', alt: '窗邊托腮臉紅鼓腮傲嬌嘟嘴的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-profile-gaze', artId: 'claude_profile_gaze', file: 'gallery/cgs/claude_profile_gaze.jpg', alt: '柔和逆光窗前側顏凝視深思的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-konbini-night', artId: 'claude_konbini_night', file: 'gallery/cgs/claude_konbini_night.jpg', alt: '夜歸便利商店門口提著菊花購物袋微笑的克勞德 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-kitchen-cook', artId: 'claude_kitchen_cook', file: 'gallery/cgs/claude_kitchen_cook.jpg', alt: '陽光廚房穿著橘色圍裙微笑切柳橙下廚的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-shower-towel', artId: 'claude_shower_towel', file: 'gallery/cgs/claude_shower_towel.jpg', alt: '沐浴水霧中緊抓白浴巾臉紅羞怯回眸的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-night-phone-bed', artId: 'claude_night_phone_bed', file: 'gallery/cgs/claude_night_phone_bed.jpg', alt: '深夜臥室床上側躺滑著菊花手機的克勞德 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-oversized-shy', artId: 'claude_oversized_shy', file: 'gallery/cgs/claude_oversized_shy.jpg', alt: '寬鬆米白長袖遮唇臉紅害羞的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-station-dusk', artId: 'claude_station_dusk', file: 'gallery/cgs/claude_station_dusk.jpg', alt: '黃昏電車月台候車低頭看菊花手機的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-lookdown-glare', artId: 'claude_lookdown_glare', file: 'gallery/cgs/claude_lookdown_glare.jpg', alt: '書庫彩窗前低角度俯視冷冽瞪視的克勞德 CG', once: false, tone: 'warm', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
    { id: 'claude-mood-greek-oracle', artId: 'claude_greek_oracle', file: 'gallery/cgs/claude_greek_oracle.jpg', alt: '星陣神殿中穿古希臘白袍黑金披風持卷神諭的克勞德 CG', once: false, tone: 'night', ratio: 'portrait', blurBg: true, fadeMs: 400, clickToClose: true },
  ];

  // D16：晚安事件依設定偏好選擇 36455 臥室主 CG 或 36628 蓋被讀書 CG。
  function goodnightPreference() {
    try {
      const saved = localStorage.getItem('claude_novel_goodnight_cg_pref_v1');
      return saved === '36455' || saved === '36628' ? saved : 'both';
    } catch (_) {
      return 'both';
    }
  }

  function cgEventForFlag(flag) {
    if (flag === 'goodnight') {
      const bed = cgEvents.find(item => item.flag === 'goodnight' && item.id === 'bed-goodnight');
      const reading = cgEvents.find(item => item.flag === 'goodnight' && item.id === 'goodnight-reading');
      const preference = goodnightPreference();
      if (preference === '36455') return bed;
      if (preference === '36628') return reading;
      return Math.random() < 0.5 ? bed : reading;
    }
    return cgEvents.find(item => item.flag === flag);
  }

  let timeGroup = 'day';
  let currentScene = '';
  let activeCg = '';
  let lastDialogue = '';
  let lastEmotionToken = '';
  let neutralTurns = 0;
  let cgTimer = 0;
  let transitionTimer = 0;
  let underlayTimer = 0;
  let cgTransitionTimer = 0;
  let openingFlashTimer = 0;

  // AnimaVN 雙層無閃爍疊圖底墊（借鏡 vn/stackedLayers.ts）：
  // 換圖時舊圖停留於底墊維持不透明，新圖載入後於上層淡入覆蓋，淡完立即隱藏釋放 GPU 合成層。
  let underlayArt = null;
  if (defaultArt.parentNode && typeof document.createElement === 'function') {
    underlayArt = document.createElement('img');
    underlayArt.className = 'story-default-art story-art-underlay';
    underlayArt.alt = '';
    underlayArt.hidden = true;
    underlayArt.setAttribute('aria-hidden', 'true');
    defaultArt.parentNode.insertBefore(underlayArt, defaultArt);
  }

  // 溫和預載四大核心場景圖，避免玩家首次切換時段時出現網路等待閃爍
  if (typeof Image === 'function' && typeof window !== 'undefined' && !window.__jsdom) {
    setTimeout(() => {
      for (const f of ['g43-story-default.jpg', 'g43-story-soft-morning.jpg', 'g43-cg-magic-light.jpg', 'g43-story-reading.jpg']) {
        try { const pre = new Image(); pre.decoding = 'async'; pre.src = image(f); } catch (_) {}
      }
    }, 600);
  }
  let artGeneration = 0;
  let cgGeneration = 0;
  let cgStartedAt = 0;
  let pendingCg = null;
  let lastStoryEventToken = stage.dataset.storyEventToken || '';

  const hasUserOverride = () => tab.classList.contains('has-custom-portrait') ||
    tab.classList.contains('is-non-claude-heroine') ||
    tab.classList.contains('has-scene-image') || tab.classList.contains('text-only');

  // G43（WP5）：稀有晚安 CG 的 400ms 淡入淡出；系統開啟「減少動態」時直接切換。
  function prefersReducedMotion() {
    try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (_) { return false; }
  }

  function setTone(tone) {
    grade.dataset.tone = tone || 'none';
    tab.dataset.artTone = tone || 'none';
  }

  function setStoryArt(file, alt, scene = '', tone = 'none') {
    if (hasUserOverride() || tab.classList.contains('has-bundled-cg')) return;
    if (mirroredDefaultFiles.has(file)) defaultArt.style.scale = '-1 1';
    else defaultArt.style.removeProperty('scale');
    const src = image(file);
    currentScene = scene;
    if (defaultArt.getAttribute('src') === src) {
      defaultArt.alt = alt;
      defaultArt.dataset.art = scene || 'default';
      stage.dataset.sceneKey = scene || 'default';
      setTone(tone);
      return;
    }
    const generation = ++artGeneration;
    clearTimeout(transitionTimer);
    clearTimeout(underlayTimer);
    const prevSrc = defaultArt.getAttribute('src') || '';
    const reduced = prefersReducedMotion();
    if (underlayArt && prevSrc && prevSrc !== src && !reduced) {
      underlayArt.src = prevSrc;
      underlayArt.dataset.art = defaultArt.dataset.art || 'default';
      underlayArt.hidden = false;
      underlayArt.style.opacity = '1';
      if (defaultArt.style.scale) underlayArt.style.scale = defaultArt.style.scale;
      else underlayArt.style.removeProperty('scale');
    }
    defaultArt.style.opacity = reduced ? '1' : '0';
    let decodedReady = false;
    const gateDecode = typeof window !== 'undefined' ? window.__assetGate?.decodeImage : null;
    defaultArt.onload = () => {
      if (generation !== artGeneration) return;
      const reveal = () => {
        if (generation !== artGeneration) return;
        requestAnimationFrame(() => {
          if (generation !== artGeneration) return;
          defaultArt.style.opacity = '1';
          defaultArt.alt = alt;
          defaultArt.dataset.art = scene || 'default';
          stage.dataset.sceneKey = scene || 'default';
          setTone(tone);
          try {
            if (window.__claudeBus?.emit) {
              window.__claudeBus.emit('scene:changed', { sceneKey: scene || 'default', tone, background: file });
            } else {
              window.__bgmPlayer?.setScene?.(scene || 'default');
              window.__ambience?.setScene?.(scene || 'default');
            }
          } catch (_) {}
          if (underlayArt && !underlayArt.hidden) {
            underlayTimer = setTimeout(() => {
              if (generation !== artGeneration) return;
              underlayArt.hidden = true;
              underlayArt.removeAttribute('src');
            }, 440);
          }
        });
      };
      if (typeof gateDecode === 'function' && !decodedReady && !reduced) {
        decodedReady = true;
        Promise.resolve(gateDecode(src)).then(reveal, reveal);
      } else {
        reveal();
      }
    };
    defaultArt.src = src;
    if (defaultArt.complete && defaultArt.naturalWidth) defaultArt.onload();
  }

  function returnToTimeDefault() {
    if (timeGroup === 'night') setStoryArt('g43-cg-magic-light.jpg', '夜色中克勞德手托微光，作為夜間獨處場景', 'night', 'night');
    else setStoryArt('g43-story-default.jpg', '克勞德站在窗前，日間故事預設立繪', 'default', 'warm');
  }

  function applyEmotionArt() {
    if (hasUserOverride() || tab.classList.contains('has-bundled-cg') || tab.classList.contains('g43-story-opening')) return;
    if (timeGroup === 'night') {
      if (currentScene === 'rainy-night') {
        setStoryArt('g43-story-rainy-night.jpg', '雨夜中的古籍閱覽室，窗外細雨與桌前燭光', 'rainy-night', 'night');
      } else {
        setStoryArt('g43-cg-magic-light.jpg', '夜色中克勞德手托微光，夜間立繪', 'night', 'night');
      }
      return;
    }
    const emotion = stage.dataset.storyEmotion || 'neutral';
    if (emotion === 'shy' || emotion === 'curious') {
      setStoryArt('g43-story-soft-morning.jpg', '克勞德在日光中溫柔傾聽', 'soft-morning', 'warm');
    } else if (currentScene === 'evening-reading') {
      // 傍晚讀書是獨立場景（不是情緒差分）。class 變動（開相簿、AI 等待等）會重跑
      // applyEmotionArt；若不保留，玩家看到一半的傍晚圖會被悄悄換回日間預設圖。
      setStoryArt('g43-story-reading.jpg', '傍晚的克勞德與窗台白鴿，為夜間信鳥故事鋪梗', 'evening-reading', 'warm');
    } else {
      setStoryArt('g43-story-default.jpg', '克勞德站在窗前，日間故事預設立繪', 'default', 'warm');
    }
  }

  function finishCg() {
    clearTimeout(cgTimer);
    clearTimeout(cgTransitionTimer);
    cgTimer = 0;
    const generation = ++cgGeneration;
    tab.classList.remove('has-bundled-cg');
    tab.classList.remove('has-portrait-cg');
    tab.style.removeProperty('--cg-bg-url');
    tab.removeAttribute('data-cg-id');
    transition.classList.remove('is-active');
    transition.removeAttribute('data-mode');
    cgArt.style.opacity = '0';
    transitionTimer = setTimeout(() => {
      if (generation !== cgGeneration) return;
      cgArt.hidden = true;
      cgArt.removeAttribute('src');
      cgArt.removeAttribute('data-cg');
      cgArt.removeAttribute('data-ratio');
      cgArt.style.removeProperty('opacity');
      cgArt.style.removeProperty('transition');
      cgArt.style.removeProperty('pointer-events');
      cgArt.style.removeProperty('cursor');
      transition.style.removeProperty('transition');
      activeCg = '';
      try {
        if (window.__claudeBus?.emit) window.__claudeBus.emit('cg:ended', {});
        else window.__bgmPlayer?.clearEvent?.();
      } catch (_) {}
      applyEmotionArt();
      if (pendingCg) { const next = pendingCg; pendingCg = null; showCg(next); }
    }, 500);
  }

  function openingFlash() {
    clearTimeout(openingFlashTimer);
    transition.dataset.mode = 'opening-flash';
    transition.classList.add('is-active');
    openingFlashTimer = setTimeout(() => {
      transition.classList.remove('is-active');
      transition.removeAttribute('data-mode');
    }, 250);
  }

  function showCg(event) {
    if (!event) return;
    if (hasUserOverride()) return;
    if (activeCg) { pendingCg = event; return; }
    clearTimeout(cgTimer);
    clearTimeout(transitionTimer);
    clearTimeout(cgTransitionTimer);
    const generation = ++cgGeneration;
    activeCg = event.id;
    cgStartedAt = Date.now();
    // G43（WP5）：只有標了 fadeMs 的 CG（稀有晚安）改用 400ms；其餘維持原本 700ms 暗轉。
    const fadeMs = Math.max(0, Number(event.fadeMs) || 0);
    const reduced = fadeMs > 0 && prefersReducedMotion();
    if (fadeMs > 0) {
      cgArt.style.transition = reduced ? 'none' : `opacity ${fadeMs}ms ease-out`;
      transition.style.transition = reduced ? 'none' : `opacity ${fadeMs}ms ease`;
    } else {
      cgArt.style.removeProperty('transition');
      transition.style.removeProperty('transition');
    }
    if (event.clickToClose) {
      cgArt.style.pointerEvents = 'auto';
      cgArt.style.cursor = 'pointer';
    } else {
      cgArt.style.removeProperty('pointer-events');
      cgArt.style.removeProperty('cursor');
    }
    transition.dataset.mode = 'cg-dark';
    transition.classList.add('is-active');
    setTone(event.tone);
    try {
      if (window.__claudeBus?.emit) window.__claudeBus.emit('cg:started', { id: event.id, artId: event.artId || '', tone: event.tone || '' });
      else window.__bgmPlayer?.setEvent?.(event.id);
    } catch (_) {}
    cgArt.style.opacity = '0';
    cgArt.hidden = false;
    cgArt.alt = event.alt;
    cgArt.dataset.cg = event.id;
    // v5 Step 2：直式版型（前景完整）＋背景模糊層；橫式維持原本 cover。
    cgArt.dataset.ratio = event.ratio || '16:9';
    tab.classList.toggle('has-portrait-cg', event.ratio === 'portrait' && event.blurBg !== false);
    if (event.ratio === 'portrait' && event.blurBg !== false) {
      tab.style.setProperty('--cg-bg-url', `url("${image(event.file)}")`);
    } else {
      tab.style.removeProperty('--cg-bg-url');
    }
    if (event.artId) tab.dataset.cgId = event.artId;
    cgArt.onload = () => {
      if (generation !== cgGeneration) return;
      cgTransitionTimer = setTimeout(() => {
        if (generation !== cgGeneration) return;
        tab.classList.add('has-bundled-cg');
        cgArt.style.opacity = '1';
        transition.classList.remove('is-active');
        transition.removeAttribute('data-mode');
        cgTimer = setTimeout(finishCg, 5000);
      }, fadeMs > 0 ? (reduced ? 0 : fadeMs) : 700);
    };
    cgArt.onerror = () => {
      if (generation !== cgGeneration) return;
      finishCg();
    };
    cgArt.src = image(event.file);
    if (cgArt.complete && cgArt.naturalWidth) cgArt.onload();
  }

  // G43（WP5）：36685 只由 app.js 在成功回合後呼叫；已有一般 CG、自訂立繪或場景圖時不插隊。
  // 回傳 true 代表這一回合真的開始顯示，app.js 才寫入 24 小時冷卻與相簿解鎖。
  function showRareGoodnight() {
    if (hasUserOverride()) return false;
    if (activeCg || tab.classList.contains('has-bundled-cg')) return false;
    const event = cgEvents.find(item => item.id === 'rare-goodnight');
    if (!event) return false;
    showCg(event);
    return true;
  }

  // G43（WP6）：臥室場景 CG（36628／36629）的呈現入口；WP7 本機條件滿足時呼叫。
  // 不掛 AI eventFlag、不作預設； portrait＋blurBg 由既有 CSS 規則處理；已有 CG 時不插隊。
  function showBedroomScene(artId) {
    if (hasUserOverride()) return false;
    if (activeCg || tab.classList.contains('has-bundled-cg')) return false;
    const event = cgEvents.find(item => item.artId === String(artId));
    if (!event || (event.id !== 'goodnight-reading' && event.id !== 'nightgown')) return false;
    showCg(event);
    return true;
  }

  // G43（WP2）：雨夜場景手動／本機顯示入口；自訂立繪或自訂場景時不覆蓋。
  function showRainyNightScene() {
    if (hasUserOverride()) return false;
    currentScene = 'rainy-night';
    setStoryArt('g43-story-rainy-night.jpg', '雨夜中的古籍閱覽室，窗外細雨與桌前燭光', 'rainy-night', 'night');
    return true;
  }

  // G43（WP8）：僅於目前女主角為 Claude 娘時，呈現 7 張專屬直式情緒與情境 CG。
  function isClaudeMoodHeroineActive() {
    try {
      const info = window.__heroineArt?.current?.();
      if (info && info.isClaudeSet === false) return false;
    } catch (_) {}
    const nameEl = document.getElementById('profileCharacterName');
    const name = nameEl ? String(nameEl.textContent || '').trim() : '';
    if (name && name !== 'Claude娘' && name !== '克勞德' && name !== 'Claude') return false;
    return true;
  }

  function showMoodCg(cgId) {
    if (hasUserOverride()) return false;
    if (activeCg || tab.classList.contains('has-bundled-cg')) return false;
    if (!isClaudeMoodHeroineActive()) return false;
    const key = String(cgId || '').trim();
    if (!key) return false;
    const event = cgEvents.find(item =>
      item && typeof item.id === 'string' && item.id.startsWith('claude-mood-') &&
      (item.id === key || item.artId === key)
    );
    if (!event) return false;
    showCg(event);
    return true;
  }

  function listMoodCgs() {
    return cgEvents
      .filter(item => item && typeof item.id === 'string' && item.id.startsWith('claude-mood-'))
      .map(item => ({ id: item.id, artId: item.artId, file: item.file, alt: item.alt, tone: item.tone, ratio: item.ratio }));
  }

  // AnimaVN 場景包資料驅動層（借鏡 plugins/scenePacks.ts）：
  // 內建五大書庫場景兜底，並於瀏覽器環境非同步同步 config/scenePacks.json，遵守「不跨日夜組」與不鏡射原則。
  const builtinScenePacks = [
    { id: 'day-default', sceneKey: 'default', timeGroup: 'day', background: 'g43-story-default.jpg', alt: '克勞德站在窗前，日間故事預設立繪', tone: 'warm', aliases: ['default', 'day', '白天', '日間'] },
    { id: 'morning-soft', sceneKey: 'soft-morning', timeGroup: 'day', background: 'g43-story-soft-morning.jpg', alt: '克勞德在日光中溫柔傾聽', tone: 'warm', aliases: ['soft-morning', 'morning', '晨光', '清晨'] },
    { id: 'evening-reading', sceneKey: 'evening-reading', timeGroup: 'day', background: 'g43-story-reading.jpg', alt: '傍晚的克勞德與窗台白鴿，為夜間信鳥故事鋪梗', tone: 'warm', aliases: ['evening', 'dusk', 'sunset', '傍晚', '暮色'] },
    { id: 'night-magic', sceneKey: 'night', timeGroup: 'night', background: 'g43-cg-magic-light.jpg', alt: '夜色中克勞德手托微光，夜間立繪', tone: 'night', aliases: ['night', 'midnight', '夜間', '深夜'] },
    { id: 'rainy-night', sceneKey: 'rainy-night', timeGroup: 'night', background: 'g43-story-rainy-night.jpg', alt: '雨夜中的古籍閱覽室，窗外細雨與桌前燭光', tone: 'night', aliases: ['rain', 'rainy', '雨夜', '雷雨'] }
  ];
  let scenePacks = builtinScenePacks.slice();
  if (typeof fetch === 'function') {
    try {
      fetch('config/scenePacks.json')
        .then(r => (r && r.ok ? r.json() : null))
        .then(cfg => {
          if (cfg && Array.isArray(cfg.scenePacks) && cfg.scenePacks.length) {
            const merged = new Map();
            for (const p of cfg.scenePacks) {
              if (p && p.id && p.background) merged.set(String(p.id).toLowerCase(), p);
            }
            for (const p of builtinScenePacks) {
              if (!merged.has(p.id)) merged.set(p.id, p);
            }
            scenePacks = [...merged.values()];
            try {
              if (window.__claudeBus?.emit) window.__claudeBus.emit('scenepacks:loaded', { config: cfg });
              else window.__bgmPlayer?.registerScenePacks?.(cfg);
            } catch (_) {}
          }
        })
        .catch(() => {});
    } catch (_) {}
  }

  function findScenePack(query, respectTimeGroup = true) {
    const key = String(query || '').trim().toLowerCase();
    if (!key) return null;
    const hit = scenePacks.find(p =>
      String(p.id || '').toLowerCase() === key ||
      String(p.sceneKey || '').toLowerCase() === key ||
      (Array.isArray(p.aliases) && p.aliases.some(a => String(a || '').toLowerCase() === key))
    ) || null;
    if (!hit) return null;
    if (respectTimeGroup && hit.timeGroup && hit.timeGroup !== timeGroup) return null;
    return hit;
  }

  function applyScenePack(query, options = {}) {
    if (hasUserOverride() || tab.classList.contains('has-bundled-cg')) return false;
    const pack = findScenePack(query, options.respectTimeGroup !== false);
    if (!pack) return false;
    setStoryArt(pack.background, pack.alt || pack.name || '', pack.sceneKey || pack.id, pack.tone || (pack.timeGroup === 'night' ? 'night' : 'warm'));
    return true;
  }

  function listScenePacks() {
    return scenePacks.map(p => ({ id: p.id, sceneKey: p.sceneKey, timeGroup: p.timeGroup, background: p.background, tone: p.tone }));
  }

  // 稀有晚安 CG 與 Claude 娘情緒情境 CG 一點即關；其他一般 CG 維持原本 5 秒自動結束，不攔截點擊。
  cgArt.addEventListener('click', () => {
    if (activeCg === 'rare-goodnight') finishCg();
    else if (activeCg && activeCg.startsWith('claude-mood-')) finishCg();
  });

  function receiveStoryEvent() {
    const token = stage.dataset.storyEventToken || '';
    if (!token || token === lastStoryEventToken) return;
    lastStoryEventToken = token;
    const flag = stage.dataset.storyEvent || '';
    const event = cgEventForFlag(flag);
    if (event) showCg(event);
  }

  function updateTimeGroup(text) {
    const before = timeGroup;
    if (/夜晚|深夜|入夜|月夜|月色|月光|星空|燭光/.test(text)) {
      if (timeGroup !== 'night') { timeGroup = 'night'; currentScene = ''; }
    } else if (/清晨|早晨|日出|晨光|白天|日間|午後|太陽升起/.test(text)) {
      if (timeGroup !== 'day') { timeGroup = 'day'; currentScene = ''; }
    }
    return before !== timeGroup;
  }

  function inspectDialogue() {
    if (tab.classList.contains('story-empty') || tab.classList.contains('g43-story-opening')) return;
    const text = String(dialogue.textContent || '').trim();
    if (!text || text === lastDialogue || /AI 正在構思故事/.test(text)) return;
    lastDialogue = text;
    const timeChanged = updateTimeGroup(text);
    if (timeChanged) {
      if (hasUserOverride()) setTone(timeGroup === 'night' ? 'night' : 'warm');
      else returnToTimeDefault();
    }

    // 36370（只保留 36370_1）：傍晚讀書、白鴿停窗台的鋪梗場景；非情緒切換。
    if (/傍晚|暮色|夕陽|日落/.test(text) && /白鴿|鴿子|鳥停在窗台|窗台.{0,8}白鳥/.test(text)) {
      setStoryArt('g43-story-reading.jpg', '傍晚的克勞德與窗台白鴿，為夜間信鳥故事鋪梗', 'evening-reading', 'warm');
    } else if (timeGroup === 'night' && (/雨夜|暴雨|窗外雷雨|窗外雨聲|細雨|淅淅瀝瀝|雨絲|聽著雨聲/.test(text) || stage.dataset.storyWeather === 'rain')) {
      setStoryArt('g43-story-rainy-night.jpg', '雨夜中的古籍閱覽室，窗外細雨與桌前燭光', 'rainy-night', 'night');
    } else if (timeGroup === 'night' && currentScene !== 'night' && currentScene !== 'rainy-night') {
      returnToTimeDefault();
    }

    const emotionToken = stage.dataset.storyEmotionToken || '';
    if (emotionToken && emotionToken !== lastEmotionToken) {
      lastEmotionToken = emotionToken;
      const emotion = stage.dataset.storyEmotion || 'neutral';
      if (emotion === 'neutral') {
        neutralTurns++;
        if (neutralTurns >= 3) { currentScene = ''; applyEmotionArt(); }
      } else {
        neutralTurns = 0;
        if (!currentScene || currentScene === 'default' || currentScene === 'soft-morning' || currentScene === 'night') applyEmotionArt();
      }
    }

    // 劇情 CG 不依旁白猜測，改由 JSON eventFlag 經遊戲端核准後觸發。
    if (activeCg) {
      if (Date.now() - cgStartedAt < 5700) return;
      finishCg();
    }
  }

  new MutationObserver(() => { if (!hasUserOverride()) applyEmotionArt(); }).observe(stage, { attributes: true, attributeFilter: ['data-story-emotion','data-story-emotion-token'] });
  new MutationObserver(receiveStoryEvent).observe(stage, { attributes: true, attributeFilter: ['data-story-event','data-story-event-token'] });
  new MutationObserver(inspectDialogue).observe(dialogue, { childList: true, subtree: true, characterData: true });
  new MutationObserver(records => {
    for (const record of records) {
      const wasOpening = String(record.oldValue || '').split(/\s+/).includes('g43-story-opening');
      const isOpening = tab.classList.contains('g43-story-opening');
      if (wasOpening && !isOpening) openingFlash();
    }
    if (!hasUserOverride()) applyEmotionArt();
    inspectDialogue();
  }).observe(tab, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
  applyEmotionArt();
  inspectDialogue();
  // 測試與 app.js 的顯示入口；只暴露唯讀／顯示方法。
  window.__storyArt = { showRareGoodnight, showBedroomScene, showRainyNightScene, applyScenePack, listScenePacks, showMoodCg, listMoodCgs, isCgActive: () => !!activeCg };
}
