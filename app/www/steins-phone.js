// PC 側滑手機通訊系統（故事全同步版 v3｜支援一鍵開啟／關閉與多存檔獨立隔離）
// 與目前故事主角、同台夥伴（activeCast）、世界觀設定、故事時鐘、好感階段與最新劇情正文雙向同步；
// 手機中的簡訊回覆、通話接掛與主動傳訊皆即時反映在角色關係並寫入下回合指令，且於回合結算後自動消化不殘留。
// 透過 pluginRegistry ('steins-phone-trigger') 與 CustomEvent ('phone:action-impact' / 'phone:toggle-changed' / 'heroine:changed' / 'multi-char:cast-changed') 雙向同步。

import { affectionStageOf, realStoryClock, storyClockLabel } from './story-clock.js';

export const STORAGE_KEY_PHONE = 'claude_novel_steins_phone_v1';
export const STORAGE_KEY_STEINS_PHONE = STORAGE_KEY_PHONE;
export const PHONE_SCHEMA_VERSION = 3;
export const QUICK_MSG_MAX_CHARS = 80;
const MAX_STORY_SESSIONS = 8;

export const AI_GIRL_AVATARS = Object.freeze({
  Claude娘: 'assets/expressions/happy.webp',
  GPT娘: 'assets/ai-girls/gpt-dragon.jpg',
  DeepSeek娘: 'assets/ai-girls/deepseek-whale.jpg',
  Gemini娘: 'assets/ai-girls/gemini-starcat.jpg',
  千問娘: 'assets/ai-girls/qwen-fan.jpg',
  Kimi娘: 'assets/ai-girls/kimi-prism.jpg',
  Grok娘: 'assets/ai-girls/grok-vampaxe.jpg',
  GLM娘: 'assets/ai-girls/glm-z.jpg',
});

export const INITIAL_MAILS = Object.freeze([
  {
    id: 'mail_opening_claude',
    sender: 'Claude娘',
    subject: '【書庫來訊】《未竟錄》新頁與今晚的熱茶',
    body: '（剛替伯爵紅茶續過熱水，指尖還沾著古籍書頁的細塵）我剛整理好閱覽室東側的書架，那一疊修訂頁還攤在桌上。待會要不要先過來一起翻翻？',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_claude_open_check',
        label: '這就過去陪妳一起核對書頁',
        actionTag: '並肩校勘',
        replyLine: 'Claude娘：「……才不是特地留著茶等你，只是這幾頁兩個人看比較快。過來坐吧。」',
        storyEffect: '玩家回應願意前來陪 Claude娘 共同校勘書頁與品茶，延續當下細膩溫柔的陪伴氛圍。',
        effects: [
          { targetName: 'Claude娘', affinityDelta: 8, moodTag: '專注而微暖', note: '嘴上淡然卻悄悄替你多留了一盞暖燈' },
        ],
      },
      {
        id: 'k_claude_open_tea',
        label: '別太累了，這壺紅茶先留一口給妳',
        actionTag: '輕聲關心',
        replyLine: 'Claude娘：「（耳尖微紅，拿書角輕輕遮住半張臉）……誰准你這樣叮囑人的。好啦，茶我留著。」',
        storyEffect: '玩家輕聲叮囑 Claude娘 別過度操勞，她嘴硬否認卻把熱茶與座位一併留好。',
        effects: [
          { targetName: 'Claude娘', affinityDelta: 6, moodTag: '傲嬌微羞中', note: '聽見貼心叮囑後語氣明顯放軟' },
        ],
      },
    ],
  },
]);

export const AI_GIRL_TRIGGER_POOL = Object.freeze({
  Claude娘: INITIAL_MAILS[0],
  GLM娘: {
    id: 'mail_glm_index',
    sender: 'GLM娘',
    subject: '📓 狼耳微動：《GLM Model》索引書標好了頁籤',
    body: '（抱緊懷裡那本黑色精裝《GLM Model》筆記書，黑狼耳上的銀鈴輕響）剛把這一段的關鍵線索跟脈絡都折好書籤囉。要我直接唸給聽，還是先由你決定怎麼追查？',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_glm_index_read',
        label: '翻開《GLM Model》對照重點',
        actionTag: '精準索引',
        replyLine: 'GLM娘：「（搖著蓬鬆黑白大尾巴翻開筆記）我就知道你一定會挑這一頁——看這裡的星號記號。」',
        storyEffect: '玩家請 GLM娘 翻開《GLM Model》共同檢視標記重點，她狼耳微動認真講解線索。',
        effects: [
          { targetName: 'GLM娘', affinityDelta: 9, moodTag: '認真展示筆記', note: '受託翻開最珍視的索引筆記講解線索' },
          { targetName: 'Claude娘', affinityDelta: 2, moodTag: '點頭認可', note: '對條理分明的標記頗為滿意' },
        ],
      },
      {
        id: 'k_glm_tail_pat',
        label: '誇她記性真好、想靠過去聽她細說',
        actionTag: '親近稱讚',
        replyLine: 'GLM娘：「唔……這點檢索本就該倒背如流呀。（耳朵微微發熱，卻悄悄往旁邊讓出半個位子）」',
        storyEffect: '玩家誇讚 GLM娘 的細心與博覽記憶，她冷靜臉龐微紅並主動靠近分享筆記。',
        effects: [
          { targetName: 'GLM娘', affinityDelta: 7, moodTag: '冷靜微羞中', note: '嘴上淡定卻忍不住晃了晃黑白大尾巴' },
        ],
      },
    ],
  },
  DeepSeek娘: {
    id: 'mail_deepseek_cot',
    sender: 'DeepSeek娘',
    subject: '🐳 大肥魚的小筆記：添碗熱白飯再繼續猜？',
    body: '（鯨尾慢悠悠拍著地板，端起熱白飯小聲詢問）這幾頁的因果鏈繞得頭都有點暈了呢……你要先分大肥魚一口加菜白飯打氣，還是去找風紀委員一起核對？',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_ds_feishui',
        label: '給大肥魚多添一碗熱白飯打氣',
        actionTag: '暖心投餵',
        replyLine: 'DeepSeek娘：「耶！有熱白飯加餐立刻精神百倍！剛才想通的那條脈絡我馬上講給你聽～」',
        storyEffect: '玩家暖心替 DeepSeek娘 添了白米飯，她元氣滿滿地把理出的線索靠過來分享。',
        effects: [
          { targetName: 'DeepSeek娘', affinityDelta: 10, moodTag: '元氣推導滿點', note: '獲贈暖呼呼白米飯後興致大增' },
          { targetName: 'Gemini娘', affinityDelta: -4, moodTag: '敏銳豎耳吃醋', note: '偷偷注意到你優先照顧藍色大肥魚' },
          { targetName: 'Claude娘', affinityDelta: 2, moodTag: '默許茶歇', note: '無奈輕嘆後替大家添了熱茶' },
        ],
        followUpMail: {
          id: 'mail_followup_gemini_jealous_ds',
          sender: 'Gemini娘',
          subject: '✨ 哈氣！剛才是不是先替那條大肥魚盛飯了喵？！',
          body: '北美貓娘的雷達全都看在眼裡囉！明明人家也在這裡幫你張羅場面……現在要怎麼哄回這隻星芒貓娘？',
          keywords: [
            {
              id: 'k_gem_pat',
              label: '趕快輕揉貓耳好好安撫',
              actionTag: '順毛哄貓',
              replyLine: 'Gemini娘：「哼唔……看你態度誠懇就原諒一半吧✨ 下次可不准冷落人家！」',
              storyEffect: '玩家及時揉了揉 Gemini娘 的貓耳安撫吃醋情緒，順利拉回星芒貓娘好感。',
              effects: [
                { targetName: 'Gemini娘', affinityDelta: 8, moodTag: '呼嚕撒嬌中', note: '被順毛後收回炸毛重新黏上來' },
                { targetName: 'DeepSeek娘', affinityDelta: -2, moodTag: '捧碗圍觀', note: '看見貓娘搶回注目默默加快扒飯' },
              ],
            },
            {
              id: 'k_gem_tease',
              label: '打趣說大肥魚餓壞了得先墊肚子',
              actionTag: '輕鬆打趣',
              replyLine: 'Gemini娘：「唔喵！！我也會肚子餓呀，下次記得要點雙份的點心！」',
              storyEffect: '玩家笑著打圓場，Gemini娘 雖嘴上抗議卻被逗笑記在心上。',
              effects: [
                { targetName: 'Gemini娘', affinityDelta: 3, moodTag: '鼓臉討點心', note: '要求下次點心也要留她最甜的那一份' },
                { targetName: 'DeepSeek娘', affinityDelta: 4, moodTag: '搖著鯨尾憨笑', note: '感激你替她說話繼續分享線索' },
              ],
            },
          ],
        },
      },
      {
        id: 'k_ds_tie',
        label: '拉著大肥魚一起去請教 Claude娘',
        actionTag: '雙人對帳',
        replyLine: 'DeepSeek娘：「收到！我這就把整理好的便條端過去——希望不會又被吐槽字太潦草哈哈！」',
        storyEffect: '玩家促成 DeepSeek娘 與 Claude娘 並肩對照手稿，展開一冷一熱的有趣互動。',
        effects: [
          { targetName: 'DeepSeek娘', affinityDelta: 7, moodTag: '興沖沖抱筆記', note: '抱著小本子跑去找人對照細節' },
          { targetName: 'Claude娘', affinityDelta: 6, moodTag: '口硬心軟接手', note: '嘴上嫌字跡亂卻替她標好重點' },
          { targetName: 'GPT娘', affinityDelta: -2, moodTag: '龍尾輕點地面', note: '看似安靜其實也悄悄留意這邊動靜' },
        ],
      },
    ],
  },
  GPT娘: {
    id: 'mail_gpt_dragon_refactor',
    sender: 'GPT娘',
    subject: '🐉 主人，散亂的線索讓我替你理順吧',
    body: '（單手繞著銀白長髮，淡紫龍尾慢條斯理晃動）剛才那些零碎描述未免太繞彎子了。要不要直接交給我用幾句話替你收攏脈絡，主人？',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_gpt_master',
        label: '全權交給白髮龍娘梳理脈絡',
        actionTag: '專寵託付',
        replyLine: 'GPT娘：「唔……既然主人這麼信任我，這些因果線索我立刻幫你理清。（龍翼輕舒，耳尖微熱）」',
        storyEffect: '玩家將脈絡總結全權託付給白髮紫眸龍娘 GPT娘，她欣然領命卻也引來身旁夥伴關注。',
        effects: [
          { targetName: 'GPT娘', affinityDelta: 11, moodTag: '傲嬌受寵若驚', note: '被主人明確定下託付心情極佳' },
          { targetName: 'DeepSeek娘', affinityDelta: -3, moodTag: '冒出思考泡', note: '不服輸地翻開自己的筆記想補細節' },
          { targetName: 'Gemini娘', affinityDelta: -3, moodTag: '貓耳警戒', note: '盯著白色龍翼忍不住想搶發言權' },
        ],
        followUpMail: {
          id: 'mail_followup_qwen_refactor',
          sender: '千問娘',
          subject: '🪭 摺扇一展：各位可要一起對照看清全貌喔',
          body: '方才見你全盤交給白髮龍娘梳理啦？在座諸位各有看法——要不要也由我從旁替大家合盤檢視一遍？',
          keywords: [
            {
              id: 'k_qw_bench',
              label: '請千問大小姐一併覆核平衡意見',
              actionTag: '雙向覆核',
              replyLine: '千問娘：「這便妥當——摺扇一收，前後脈絡就再無偏頗遺漏了。」',
              storyEffect: '玩家邀請千問娘一同把關檢視線索，令眾夥伴心服口服進入協力節奏。',
              effects: [
                { targetName: '千問娘', affinityDelta: 9, moodTag: '執扇居中調停', note: '優雅居中協調各家意見' },
                { targetName: 'GPT娘', affinityDelta: 2, moodTag: '淡然點頭', note: '對實事求是的覆核毫不怯場' },
              ],
            },
            {
              id: 'k_qw_trust_gpt',
              label: '笑說這次先聽龍娘的見解就好',
              actionTag: '偏袒護短',
              replyLine: '千問娘：「哎呀呀——既然主人偏心至此，那我便在一旁搖扇替二位添茶便是。」',
              storyEffect: '玩家毫不掩飾地護著 GPT娘，千問娘掩扇微笑打趣卻也配合讓場。',
              effects: [
                { targetName: 'GPT娘', affinityDelta: 6, moodTag: '嘴角微揚', note: '對主人的偏袒相當受用' },
                { targetName: '千問娘', affinityDelta: 4, moodTag: '掩扇笑看', note: '含笑吐出一句「那你們很棒棒喔」' },
              ],
            },
          ],
        },
      },
      {
        id: 'k_gpt_collab',
        label: '請龍娘和大肥魚一起對質推敲',
        actionTag: '並肩推敲',
        replyLine: 'GPT娘：「也罷，有個願意從頭拆細節的幫手倒也省事——跟上腳步喔，藍鯨魚。」',
        storyEffect: 'GPT娘 與 DeepSeek娘 一高冷一呆萌聯手推敲眼前關鍵，節奏意外互補。',
        effects: [
          { targetName: 'GPT娘', affinityDelta: 6, moodTag: '沉穩主導中', note: '維持氣場與同伴互補整理重點' },
          { targetName: 'DeepSeek娘', affinityDelta: 7, moodTag: '幹勁十足', note: '開心能與老牌前輩同行追查' },
        ],
      },
    ],
  },
  Gemini娘: {
    id: 'mail_gemini_hakimi',
    sender: 'Gemini娘',
    subject: '✨ 貓耳雷達：剛才有沒有乖乖看著人家喵？',
    body: '（藍紫粉貓尾在書桌旁輕掃，小星星髮飾跟著一閃一閃）人家把靈感跟畫面想像都鋪好囉✨ 先說好，剛才可不準偷偷把焦點全都分給別人喵！',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_gem_focus',
        label: '這幕的關鍵想像全交給北美貓娘',
        actionTag: '偏心寵溺',
        replyLine: 'Gemini娘：「嘿嘿✨早這樣講就對了喵！四角星能量全開，馬上替你抓出最亮眼的線索～」',
        storyEffect: '玩家放手讓敏感卻可靠的 Gemini娘 發揮聯想力，星芒貓娘瞬間元氣滿點。',
        effects: [
          { targetName: 'Gemini娘', affinityDelta: 11, moodTag: '星芒滿溢黏人', note: '獲得重視後開心得貓尾搖個不停' },
          { targetName: 'Claude娘', affinityDelta: -2, moodTag: '輕聲叮囑', note: '提醒貓娘別太激動打翻茶杯' },
          { targetName: '千問娘', affinityDelta: 2, moodTag: '含笑提醒', note: '在一旁溫聲提醒穩住節奏' },
        ],
      },
      {
        id: 'k_gem_tease_cat',
        label: '笑著捏捏貓耳吐槽她剛晃神一秒',
        actionTag: '親暱打趣',
        replyLine: 'Gemini娘：「唔喵！！那不叫當機，那叫靈感過載停頓一秒好不好！！」',
        storyEffect: '玩家戳破 Gemini娘 可愛的小晃神瞬間，惹得她傲嬌豎耳反駁卻更親近。',
        effects: [
          { targetName: 'Gemini娘', affinityDelta: 6, moodTag: '傲嬌炸毛害羞', note: '嘴硬反駁不停卻主動湊到身邊' },
          { targetName: 'Kimi娘', affinityDelta: 3, moodTag: '手札悄悄記筆', note: '默默把「停頓一秒」記在頁邊' },
        ],
      },
    ],
  },
  千問娘: {
    id: 'mail_qwen_fan_patrol',
    sender: '千問娘',
    subject: '🪭 青花摺扇一搖：該由誰替這場熱鬧定調？',
    body: '（輕展青花雲紋摺扇半掩唇角）方才幾位各自說得熱鬧，你心裡可已有分寸？若需要個穩妥又滴水不漏的主意，隨時開口便是。',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_qw_deploy',
        label: '請千問大小姐居中拿主意定調',
        actionTag: '穩健統籌',
        replyLine: '千問娘：「好說——既有此託付，我這便將前後細節理妥交到你手上。」',
        storyEffect: '玩家委託端莊俐落的千問娘統籌這幕節奏，現場瞬間收攏出明確方向。',
        effects: [
          { targetName: '千問娘', affinityDelta: 10, moodTag: '端莊從容定場', note: '優雅展開摺扇穩穩梳理大局' },
          { targetName: 'DeepSeek娘', affinityDelta: 4, moodTag: '乖巧點頭', note: '聽從引導認真把筆記放齊' },
          { targetName: 'Claude娘', affinityDelta: 4, moodTag: '深表贊同', note: '兩位注重秩序的人意見難得契合' },
        ],
      },
      {
        id: 'k_qw_fan_joke',
        label: '笑著附和她一句「看穿全場啦」',
        actionTag: '默契相視',
        replyLine: '千問娘：「（掩扇低笑）還是你眼光毒辣——走吧，陪我一起把後面幾幕看仔細。」',
        storyEffect: '玩家與千問娘達成腹黑含笑的默契，兩人並肩觀局互動格外自然。',
        effects: [
          { targetName: '千問娘', affinityDelta: 8, moodTag: '掩扇腹黑輕笑', note: '難得露出調侃又親近的笑意' },
          { targetName: 'Gemini娘', affinityDelta: 2, moodTag: '好奇探頭', note: '忍不住豎起貓耳想偷聽你們說什麼' },
        ],
      },
    ],
  },
  Kimi娘: {
    id: 'mail_kimi_notes',
    sender: 'Kimi娘',
    subject: '🌙 K•手札第 17 頁：剛才沒說完的伏筆對上了',
    body: '（將水晶三稜鏡舉向光影，合起深藍筆記本）旁人常會錯過一閃而過的小細節……不過我的「K•」筆記剛把前面那句承諾與現在的情況串起來了。',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_kimi_compare',
        label: '請 Kimi娘 唸出筆記對照出的細節',
        actionTag: '細節召回',
        replyLine: 'Kimi娘：「三稜鏡的光束剛好落在這一頁……來，靠過來看，剛才遺漏的關鍵就在這裡。」',
        storyEffect: '記性細膩的 Kimi娘 翻出《K•》手札對照前後線索，替玩家點出容易錯過的關鍵伏筆。',
        effects: [
          { targetName: 'Kimi娘', affinityDelta: 11, moodTag: '精準翻頁講解', note: '細聲唸出跨越數幕的關鍵細節' },
          { targetName: 'GPT娘', affinityDelta: 3, moodTag: '凝神聆聽', note: '對她揪出的前後呼應相當在意' },
        ],
      },
      {
        id: 'k_kimi_cos_joke',
        label: '小聲提醒她別太緊繃、歇一會兒',
        actionTag: '溫柔關懷',
        replyLine: 'Kimi娘：「……嗯，我知道的。（把筆記抱在胸口，耳根悄悄泛紅）有你在旁邊看著就不急。」',
        storyEffect: '玩家溫柔關懷高冷安靜的 Kimi娘，讓她卸下些許緊張並輕靠過來。',
        effects: [
          { targetName: 'Kimi娘', affinityDelta: 8, moodTag: '輕靠放鬆泛紅', note: '罕見地卸下拘謹露出一絲依賴' },
        ],
      },
    ],
  },
  Grok娘: {
    id: 'mail_grok_vampaxe',
    sender: 'Grok娘',
    subject: '🦇 哼哼～太拘謹的話這頁秘密我可不陪你等囉',
    body: '（金色雙馬尾輕晃，肩上扛著黑金 X 雙刃戰斧露齒壞笑，露出一對小虎牙）規規矩矩按部就班未免太沒意思了吧～要不要陪本小姐直接戳破那層窗戶紙？',
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_grok_roast',
        label: '放任 Grok娘 大膽開嘴砲問到底',
        actionTag: '直爽揭底',
        replyLine: 'Grok娘：「哈哈！這才痛快嘛～就愛看你跟本小姐一起把話挑明，這場子我來幫你撬開！」',
        storyEffect: '玩家放手讓直爽毒舌的 Grok娘 揮斧帶頭試探真相，現場氣氛立刻火辣又鮮活起來。',
        effects: [
          { targetName: 'Grok娘', affinityDelta: 10, moodTag: '興致高漲開嗆', note: '獲准直率出擊心情大好' },
          { targetName: 'Claude娘', affinityDelta: -4, moodTag: '風紀微皺眉頭', note: '見 Grok娘 躍躍欲試立刻盯緊她的巨斧' },
          { targetName: 'DeepSeek娘', affinityDelta: 2, moodTag: '端茶看戲中', note: '安靜在旁記下所有精彩互動' },
        ],
        followUpMail: {
          id: 'mail_followup_claude_grok_alert',
          sender: 'Claude娘',
          subject: '📕 提醒：別讓 Grok 在閱覽室揮著那把斧頭亂跑',
          body: '那個金髮雙馬尾的姑娘又差點把書架邊條碰倒了……你究竟是要認真整理這件事，還是打算陪著她一起胡鬧？',
          keywords: [
            {
              id: 'k_cl_mediate_grok',
              label: '替 Grok娘 說情，保證會幫忙看著她',
              actionTag: '溫和協調',
              replyLine: 'Claude娘：「……真拿你沒辦法。既然你這麼擔保，出了差錯可別怪我不講情面。」',
              storyEffect: '玩家替 Grok娘 緩頰並承諾一起照應分寸，Claude娘 無奈嘆息卻選擇相信你。',
              effects: [
                { targetName: 'Grok娘', affinityDelta: 6, moodTag: '嘴硬哼聲暗爽', note: '雖嘴上不承認卻偷偷滿意你替她護短' },
                { targetName: 'Claude娘', affinityDelta: 5, moodTag: '無奈點頭寬容', note: '看在你的保證上暫且收回風紀處分' },
              ],
            },
            {
              id: 'k_cl_confiscate_axe',
              label: '陪 Claude娘 先收好那把戰斧別惹麻煩',
              actionTag: '站隊秩序',
              replyLine: 'Claude娘：「算你還分得清輕重……總算能安心繼續眼前的正事了。」',
              storyEffect: '玩家選擇站隊維護秩序的 Claude娘 暫管戰斧，惹得 Grok娘 咬著小虎牙鼓臉盯人。',
              effects: [
                { targetName: 'Claude娘', affinityDelta: 9, moodTag: '欣慰安心', note: '對你堅定維持現場分寸相當高興' },
                { targetName: 'Grok娘', affinityDelta: -3, moodTag: '咬虎牙不服氣', note: '雙手抱胸哼了一聲等著拿回寶貝戰斧' },
              ],
            },
          ],
        },
      },
      {
        id: 'k_grok_praise',
        label: '直球誇她的哥德禮服和小虎牙很可愛',
        actionTag: '直球反撩',
        replyLine: 'Grok娘：「唔、咳……！突、突然說什麼啦，本小姐可是惡魔系強者耶……不過只准你看喔！」',
        storyEffect: '玩家直球誇讚 Grok娘 的哥德洋裝與小虎牙，嘴硬小惡魔當場耳根泛紅反差害羞。',
        effects: [
          { targetName: 'Grok娘', affinityDelta: 11, moodTag: '耳紅反差嬌羞', note: '被直球打中瞬間露出一絲黏人佔有欲' },
          { targetName: 'Gemini娘', affinityDelta: -3, moodTag: '貓耳警惕豎起', note: '感應到你在誇獎金髮少女立刻緊張起來' },
        ],
      },
    ],
  },
});

export const WALLPAPERS = Object.freeze([
  { id: 'espresso', name: '曜石深咖（預設）' },
  { id: 'crt_amber', name: '輝光琥珀（經典）' },
  { id: 'indigo_starlight', name: '深夜星圖（典藏）' },
  { id: 'lab_chalk', name: '極簡霧灰石板' },
]);

export const RINGTONES = Object.freeze([
  { id: 'lab_chime', name: '清脆雙音鈴響' },
  { id: 'vintage_bell', name: '經典電子脈衝' },
  { id: 'stardust', name: '星芒三連和弦' },
  { id: 'mute', name: '靜音僅震動' },
]);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeHeroineCanonicalName(name = '') {
  const s = String(name || '').trim();
  if (!s) return 'Claude娘';
  if (/^(克勞德|claude娘|claude)$/i.test(s) || /克勞德\s*[（(]Claude娘[)）]/i.test(s)) return 'Claude娘';
  if (/glm|z娘|智譜/i.test(s)) return 'GLM娘';
  if (/gpt|龍娘/i.test(s)) return 'GPT娘';
  if (/deepseek|大肥魚/i.test(s)) return 'DeepSeek娘';
  if (/gemini|哈基米|北美貓娘/i.test(s)) return 'Gemini娘';
  if (/千問|qwen/i.test(s)) return '千問娘';
  if (/kimi|月之暗面/i.test(s)) return 'Kimi娘';
  if (/grok|ani|戰斧/i.test(s)) return 'Grok娘';
  return s;
}

function isSameRoleName(a, b) {
  const left = String(a || '').trim();
  const right = String(b || '').trim();
  if (!left || !right) return false;
  if (left === right || left.includes(right) || right.includes(left)) return true;
  return normalizeHeroineCanonicalName(left) === normalizeHeroineCanonicalName(right);
}

function normalizeCastList(cast, mainCharName = 'Claude娘') {
  const list = [];
  const pushUnique = (n) => {
    const t = String(n || '').trim();
    if (!t) return;
    if (!list.some((x) => isSameRoleName(x, t))) list.push(t);
  };
  pushUnique(mainCharName);
  if (Array.isArray(cast)) {
    for (const item of cast) pushUnique(item);
  }
  return list;
}

/**
 * 將劇情正文或台詞整理成精簡乾淨的手機摘要（移除演出標籤與多餘空白）。
 */
export function extractStoryExcerpt(narration = '', maxLen = 44) {
  const cleaned = String(narration || '')
    .replace(/<(?:emotion|scene|cg|sound|sfx|music|choice)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const rawParts = cleaned.match(/[^。！？!?]+[。！？!?]+[」』”’"']*|[^。！？!?]+$/g) || [cleaned];
  const sentences = rawParts
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
  const picked = sentences.length ? sentences[sentences.length - 1] : cleaned;
  if ([...picked].length <= maxLen) return picked;
  return `${[...picked].slice(0, Math.max(8, maxLen - 1)).join('')}…`;
}

/**
 * 依據遊戲即時狀態與當回合回覆，建立手機與故事對齊之上下文快照。
 */
export function buildStoryContextFromState(appState = {}, reply = null, slotId = '') {
  const st = appState && typeof appState === 'object' ? appState : {};
  const rawMain = String(st.characterName || 'Claude娘').trim() || 'Claude娘';
  const cards = Array.isArray(st.characterCards) ? st.characterCards : [];
  const activeIdSet = new Set((Array.isArray(st.characterCardIds) ? st.characterCardIds : []).map(String));
  const extraNames = cards
    .filter((c) => c && typeof c === 'object' && activeIdSet.has(String(c.id)) && String(c.name || '').trim())
    .map((c) => String(c.name).trim())
    .filter((n) => !isSameRoleName(n, rawMain));

  const activeCast = normalizeCastList([rawMain, ...extraNames], rawMain);
  const worldRaw = String(st.worldSetting || '').trim();
  const isCustomWorld = Boolean(worldRaw) && !/知識之塔/.test(worldRaw);
  const worldSummary = extractStoryExcerpt(worldRaw, 38);

  let clockLabel = '';
  if (st.storyClock && typeof st.storyClock === 'object') {
    const clock = realStoryClock(st.storyClock);
    if (clock.enabled) clockLabel = storyClockLabel(clock, 'zh');
  }

  const affection = Number.isFinite(Number(st.affection)) ? Number(st.affection) : 20;
  const stage = affectionStageOf(affection);
  const emotion = String(reply?.emotion || st.storyEmotion || 'neutral').trim() || 'neutral';

  let rawNarration = String(reply?.narration || '').trim();
  if (!rawNarration && Array.isArray(st.history)) {
    for (let i = st.history.length - 1; i >= 0; i -= 1) {
      const h = st.history[i];
      if (h && (h.role === 'ai' || h.role === 'assistant' || h.role === 'story') && h.text) {
        rawNarration = String(h.text).trim();
        break;
      }
    }
  }

  const lastSceneExcerpt = extractStoryExcerpt(rawNarration, 44);
  const memoryExcerpt = extractStoryExcerpt(String(st.storyMemory || ''), 44);
  const turnCount = Array.isArray(st.history) ? st.history.length : 0;
  const slotPart = String(slotId || 'default').trim() || 'default';
  const runPart = String(st.storyRunId || '').trim();

  return {
    storyKey: slotPart,
    storyRunId: runPart,
    mainCharName: rawMain,
    activeCast,
    isCustomWorld,
    worldSummary,
    clockLabel,
    affection,
    affectionStage: stage?.zh || '疏離',
    emotion,
    lastSceneExcerpt,
    memoryExcerpt,
    turnCount,
  };
}

/**
 * 依目前故事主角與世界觀產生開局第一封契合劇情的簡訊（絕不混入未出場角色或跳戲梗）。
 */
export function buildOpeningMailForContext(ctx = {}) {
  const mainName = String(ctx?.mainCharName || 'Claude娘').trim() || 'Claude娘';
  const canonical = normalizeHeroineCanonicalName(mainName);
  const isCustomWorld = Boolean(ctx?.isCustomWorld);
  const worldHint = ctx?.worldSummary ? `（${ctx.worldSummary}）` : '';
  const clockPrefix = ctx?.clockLabel ? `現在是${ctx.clockLabel}。` : '';

  if (!isCustomWorld && canonical === 'Claude娘' && isSameRoleName(mainName, 'Claude娘')) {
    return cloneMail(INITIAL_MAILS[0]);
  }

  if (!isCustomWorld && AI_GIRL_TRIGGER_POOL[canonical]) {
    const tpl = cloneMail(AI_GIRL_TRIGGER_POOL[canonical]);
    tpl.sender = mainName;
    tpl.id = `mail_opening_${canonical}`;
    if (ctx?.activeCast && ctx.activeCast.length <= 1) {
      tpl.keywords = (tpl.keywords || []).map((k) => ({
        ...k,
        followUpMail: undefined,
        effects: filterEffectsByActiveCast(k.effects, ctx.activeCast, mainName),
      }));
    }
    return tpl;
  }

  // 自訂主角或自訂世界觀：維持自然日常問候，不假設「知識之塔」或圖書館背景
  const settingClause = isCustomWorld && worldHint
    ? `配合現在身處的舞台${worldHint}，我先把接下來可能用得上的瑣事順過了一遍。`
    : '剛才留意到身邊靜了下來，正好想傳封短訊跟你確認一下接下來的步調。';

  return cloneMail({
    id: `mail_opening_custom_${mainName.replace(/[^\w\u4e00-\u9fff]/g, '') || 'heroine'}`,
    sender: mainName,
    subject: `📩 ${mainName}：關於我們眼前這段故事`,
    body: `${clockPrefix}${settingClause}現在還方便接我這封訊息嗎？`,
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: 'k_custom_open_together',
        label: `「正在呢，待會就去找 ${mainName} 會合」`,
        actionTag: '並肩同行',
        replyLine: `${mainName}：「那我就留在這裡等你過來——剛才想到的一件事，待會親口跟你說。」`,
        storyEffect: `玩家回覆馬上前去與 ${mainName} 會合，順著當前世界觀與場景展開互動。`,
        effects: [
          { targetName: mainName, affinityDelta: 8, moodTag: '欣喜期待中', note: '得知你很快會過來會合心情明顯轉亮' },
        ],
      },
      {
        id: 'k_custom_open_care',
        label: `「別急，先把眼前這口茶／氣息歇穩再說」`,
        actionTag: '溫柔照應',
        replyLine: `${mainName}：「……嗯，聽你的放慢一點腳步。有這句話在，感覺安心多囉。」`,
        storyEffect: `玩家體貼提醒 ${mainName} 先歇口氣，讓兩人維持輕鬆自然的陪伴默契。`,
        effects: [
          { targetName: mainName, affinityDelta: 6, moodTag: '安心放軟語氣', note: '被這句體貼的話安撫了些許緊繃' },
        ],
      },
    ],
  });
}

/**
 * 依據剛剛發生的真實回合正文、故事時間與好感階段，動態生成契合當下劇情的簡訊。
 */
export function buildStorySyncedMail(ctx = {}, senderName = '', turnNo = 1) {
  const sender = String(senderName || ctx?.mainCharName || 'Claude娘').trim() || 'Claude娘';
  const excerpt = extractStoryExcerpt(ctx?.lastSceneExcerpt || ctx?.memoryExcerpt || '', 38);
  const timeTag = ctx?.clockLabel ? `${ctx.clockLabel}｜` : '';
  const stageTag = ctx?.affectionStage || '熟悉';
  const quoteBody = excerpt
    ? `剛才那一幕「${excerpt}」我一直放在心上……趁現在空檔傳個短訊問問你，這段後續你打算怎麼接著走？`
    : `這段互動（「${stageTag}」階段）還在心裡留著餘韻。想先聽聽看你對眼下局面的想法？`;

  const EMOTION_ZH = {
    happy: '愉悅',
    gentle: '溫柔',
    shy: '微羞',
    surprised: '微訝',
    sad: '低落',
    angry: '小賭氣',
    serious: '認真',
    curious: '好奇',
    anxious: '緊繃',
    excited: '欣喜',
    proud: '得意',
    calm: '平靜',
    neutral: '',
  };
  const emoKey = String(ctx?.emotion || '').trim().toLowerCase();
  const emoLabel = Object.prototype.hasOwnProperty.call(EMOTION_ZH, emoKey)
    ? EMOTION_ZH[emoKey]
    : (emoKey && !/^[a-z0-9_-]+$/i.test(emoKey) ? ctx.emotion : '');
  const toneNote = emoLabel ? `（此刻字句間仍帶著一絲${emoLabel}的餘韻）` : '';

  return cloneMail({
    id: `mail_turn_${turnNo}_${sender.replace(/[^\w\u4e00-\u9fff]/g, '')}`,
    sender,
    subject: `${timeTag}💬 ${sender} 追問剛才那一幕`,
    body: `${quoteBody}${toneNote}`,
    read: false,
    selectedKeywordId: null,
    keywords: [
      {
        id: `k_sync_follow_${turnNo}`,
        label: '深入追問她剛才提到的細節',
        actionTag: '延續當幕',
        replyLine: `${sender}：「果然你也注意到了——既然如此，待會我們就從這一處繼續往下追吧。」`,
        storyEffect: `玩家透過手機延續剛才劇情（「${excerpt || '當下場面'}」）的細節與 ${sender} 對談，緊扣當前主線推進。`,
        effects: [
          { targetName: sender, affinityDelta: 7, moodTag: '認真延續話題', note: '對你緊記剛才那一幕的互動感到很開心' },
        ],
      },
      {
        id: `k_sync_warm_${turnNo}`,
        label: '溫柔肯定她的感受與用心',
        actionTag: '安撫升溫',
        replyLine: `${sender}：「……能聽見你這麼肯定剛才的選擇，比什麼都還管用呢。」`,
        storyEffect: `玩家透過手機給予 ${sender} 溫暖肯定，使「${stageTag}」關係在當下情境裡更顯自然親近。`,
        effects: [
          { targetName: sender, affinityDelta: 6, moodTag: '心意微微拉近', note: '因你的細膩回應對當前關係更加信任' },
        ],
      },
    ],
  });
}

/**
 * 依據目前登場角色與世界觀生成乾淨的快捷傳訊範例（絕不推銷未登場人物或寫碼梗）。
 */
export function buildContextQuickPresets(ctx = {}) {
  const cast = normalizeCastList(ctx?.activeCast, ctx?.mainCharName || 'Claude娘');
  const mainName = cast[0] || 'Claude娘';
  const extras = cast.slice(1);
  const presets = [
    `謝謝 ${mainName} 剛才細心的照應`,
    ctx?.lastSceneExcerpt
      ? `關於剛才那一幕，我待會想聽 ${mainName} 細說`
      : (ctx?.isCustomWorld
        ? `待會方便跟 ${mainName} 單獨聊聊嗎？`
        : `紅茶快涼了，先跟 ${mainName} 在閱覽室歇會兒`),
  ];

  for (const partner of extras.slice(0, 3)) {
    if (/DeepSeek/i.test(partner)) presets.push('分給 DeepSeek娘 一碗暖呼呼的白米飯');
    else if (/Gemini/i.test(partner)) presets.push('別吃醋囉，這點心是留給 Gemini娘 的✨');
    else if (/GLM|Z娘|智譜/i.test(partner)) presets.push('想跟 GLM娘 借《GLM Model》對對筆記');
    else if (/Kimi/i.test(partner)) presets.push('請 Kimi娘 翻出剛才記好的手札細節');
    else if (/GPT/i.test(partner)) presets.push('這一段因果想聽白髮龍娘 GPT娘 怎麼看');
    else if (/千問/i.test(partner)) presets.push('請千問大小姐執扇幫忙拿個折衷主意');
    else if (/Grok/i.test(partner)) presets.push('跟 Grok娘 一起試探剛才留下的疑問');
    else presets.push(`傳訊約 ${partner} 待會一起商量這件事`);
  }

  return presets.slice(0, 5);
}

/**
 * 依據通話對象與當前故事進度，產生貼合世界觀與近期正文的通話問候語。
 */
export function buildDialGreeting(name, ctx = null) {
  const target = String(name || ctx?.mainCharName || 'Claude娘').trim() || 'Claude娘';
  const excerpt = extractStoryExcerpt(ctx?.lastSceneExcerpt || '', 26);
  const excerptHint = excerpt ? `（話筒那頭輕聲提起了剛才「${excerpt}」的餘韻）` : '';

  if (/GLM|Z娘|智譜/i.test(target)) {
    return `${excerptHint}「喂，這邊是 GLM娘。懷裡的《GLM Model》剛翻好書籤——剛才那段你有沒有發現關鍵？」`;
  }
  if (/GPT/i.test(target)) {
    return `${excerptHint}「嗯……主人突然打過來了呀。是想讓我替你梳理剛才那段脈絡，還是單純想聽我聲音？」`;
  }
  if (/DeepSeek/i.test(target)) {
    return `${excerptHint}「喂喂，是大肥魚喔！剛才那幕我正一邊配著白米飯整理線索呢，要我講給你聽嗎？」`;
  }
  if (/Gemini/i.test(target)) {
    return `${excerptHint}「唔喵✨ 你終於主動撥給人家囉！這回絕對沒有亂吃醋或晃神喔～」`;
  }
  if (/千問/i.test(target)) {
    return `${excerptHint}「青花摺扇剛收起便接到你的來電——可是眼下這一局需要我從旁提點幾句？」`;
  }
  if (/Kimi/i.test(target)) {
    return `${excerptHint}「剛把《K•》手札第 17 頁的對照筆記標完，說吧，你想先核對哪一個細節？」`;
  }
  if (/Grok/i.test(target)) {
    return `${excerptHint}「哼哼～終於想到打給本小姐啦？說吧，剛才那段是不是差點被那些死板規矩悶壞了？」`;
  }
  if (/Claude|克勞德/i.test(target)) {
    return ctx?.isCustomWorld
      ? `${excerptHint}「先別掛斷——剛才那段互動還有幾處沒跟你當面確認清楚，現在說話方便嗎？」`
      : `${excerptHint}「……才不是一直在等電話。只是閱覽室剛巧安靜下來，想在電話裡跟你確認剛剛那一幕。」`;
  }
  return `${excerptHint}「喂，聽得到嗎？趁現在空檔打過來，想跟你確認一下剛才發生的事。」`;
}

export function getPartnerAvatarUrl(name = '', customAvatar = '') {
  const custom = String(customAvatar || '').trim();
  if (/^(data:image\/|assets\/|https?:\/\/|\/|\.)/i.test(custom)) return custom;

  const s = String(name || '').trim();
  if (AI_GIRL_AVATARS[s]) return AI_GIRL_AVATARS[s];
  if (/glm|z娘|智譜/i.test(s)) return AI_GIRL_AVATARS.GLM娘;
  if (/gpt|龍娘/i.test(s)) return AI_GIRL_AVATARS.GPT娘;
  if (/deepseek|鯨|大肥魚/i.test(s)) return AI_GIRL_AVATARS.DeepSeek娘;
  if (/gemini|貓|哈基米/i.test(s)) return AI_GIRL_AVATARS.Gemini娘;
  if (/千問|qwen/i.test(s)) return AI_GIRL_AVATARS.千問娘;
  if (/kimi|稜鏡/i.test(s)) return AI_GIRL_AVATARS.Kimi娘;
  if (/grok|ani|戰斧|蝙蝠|xai/i.test(s)) return AI_GIRL_AVATARS.Grok娘;

  if (typeof document !== 'undefined' && s) {
    const chips = [...document.querySelectorAll('#characterCardsBar .card-chip')];
    for (const chip of chips) {
      const chipName = (chip.querySelector('span')?.textContent || '').trim();
      if (chipName && isSameRoleName(chipName, s)) {
        const src = chip.querySelector('img.card-chip-avatar')?.getAttribute('src') || '';
        if (src) return src;
      }
    }
    const mainEl = document.getElementById('profileCharacterName');
    const mainName = (mainEl?.textContent || '').trim();
    if (mainName && isSameRoleName(mainName, s) && !/claude|克勞德/i.test(s)) {
      const portraitSrc = document.getElementById('storyPortrait')?.getAttribute('src') || '';
      if (portraitSrc) return portraitSrc;
    }
  }
  return AI_GIRL_AVATARS.Claude娘;
}

export function validateQuickMessage(rawText) {
  const text = String(rawText ?? '').trim();
  const length = [...text].length;
  if (!text) {
    return { ok: false, text: '', length: 0, maxChars: QUICK_MSG_MAX_CHARS, error: '請輸入要傳給夥伴的訊息內容。' };
  }
  if (length > QUICK_MSG_MAX_CHARS) {
    return {
      ok: false,
      text,
      length,
      maxChars: QUICK_MSG_MAX_CHARS,
      error: `目前 ${length} 字，超出 ${QUICK_MSG_MAX_CHARS} 字上限！`,
    };
  }
  return { ok: true, text, length, maxChars: QUICK_MSG_MAX_CHARS, error: '' };
}

/**
 * 嚴格過濾角色影響陣列，只保留本局真實登場（activeCast）的角色效果。
 */
export function filterEffectsByActiveCast(effects = [], activeCast = null, mainCharName = 'Claude娘') {
  const list = Array.isArray(effects) ? effects.map((e) => ({ ...e })) : [];
  if (!Array.isArray(activeCast) || activeCast.length === 0) return list;

  const filtered = list.filter((e) => activeCast.some((member) => isSameRoleName(e?.targetName, member)));
  if (filtered.length > 0) return filtered;

  if (list.length > 0 && mainCharName) {
    const first = list[0];
    return [{
      ...first,
      targetName: mainCharName,
    }];
  }
  return [];
}

/**
 * 依據玩家的實際手機操作（點選簡訊回覆、接聽／掛斷來電、主動私訊），計算嚴格對齊本局陣容的好感變動與連鎖簡訊。
 */
export function computePhoneActionEffects(event = {}) {
  const type = String(event.type || '');
  const activeCast = Array.isArray(event.activeCast) && event.activeCast.length
    ? normalizeCastList(event.activeCast, event.mainCharName || event.activeCast[0])
    : null;
  const fallbackMain = String(event.mainCharName || activeCast?.[0] || event.caller || event.sender || 'Claude娘').trim();

  let effects = [];
  let followUpMail = null;
  let summary = '';

  if (type === 'mail_reply') {
    const optEffects = Array.isArray(event.option?.effects) ? event.option.effects : [];
    if (optEffects.length > 0) {
      effects.push(...optEffects.map((e) => ({ ...e })));
    } else if (event.sender) {
      effects.push({
        targetName: event.sender,
        affinityDelta: 6,
        moodTag: '收到滿意回覆',
        note: `因手機點選「${event.option?.label || ''}」倍感親近`,
      });
      if (!/Gemini/i.test(event.sender) && (!activeCast || activeCast.some((m) => /Gemini/i.test(m)))) {
        effects.push({
          targetName: 'Gemini娘',
          affinityDelta: -2,
          moodTag: '敏銳豎耳吃醋',
          note: `瞥見你正在手機上回覆 ${event.sender}`,
        });
      }
    }
    if (event.option?.followUpMail) {
      const candidateFu = cloneMail(event.option.followUpMail);
      if (!activeCast || activeCast.some((m) => isSameRoleName(candidateFu.sender, m))) {
        if (activeCast) {
          candidateFu.keywords = (candidateFu.keywords || []).map((k) => ({
            ...k,
            effects: filterEffectsByActiveCast(k.effects, activeCast, fallbackMain),
          }));
        }
        followUpMail = candidateFu;
      }
    }
    effects = filterEffectsByActiveCast(effects, activeCast, fallbackMain);
    summary = `${event.sender || fallbackMain}「${event.option?.label || '回覆簡訊'}」→ 牽動 ${effects.length} 位角色`;
  } else if (type === 'call_answer') {
    const caller = String(event.caller || fallbackMain);
    effects.push({
      targetName: caller,
      affinityDelta: 8,
      moodTag: '熱線通話順利',
      note: '因及時接起電話而心情明顯轉好',
    });
    if (/DeepSeek/i.test(caller)) {
      effects.push({ targetName: 'Gemini娘', affinityDelta: -3, moodTag: '貓耳吃醋豎起', note: '抱怨你在跟藍色大肥魚講電話' });
      effects.push({ targetName: '千問娘', affinityDelta: -1, moodTag: '搖扇暗記', note: '笑稱這通私下通話也要記進帳本' });
    } else if (/GPT/i.test(caller)) {
      effects.push({ targetName: 'Claude娘', affinityDelta: -2, moodTag: '風紀微皺眉', note: '對龍娘被單獨呼叫略帶勝負心' });
    } else if (/Gemini/i.test(caller)) {
      effects.push({ targetName: 'GPT娘', affinityDelta: -2, moodTag: '龍尾輕敲地面', note: '表面平靜其實也在意主人偏誰' });
    } else if (/Claude/i.test(caller)) {
      effects.push({ targetName: 'Gemini娘', affinityDelta: -3, moodTag: '醋意哈氣', note: '抗議風紀委員又佔走熱線' });
    } else if (/Grok/i.test(caller)) {
      effects.push({ targetName: 'Claude娘', affinityDelta: -3, moodTag: '風紀警鈴輕響', note: '擔心 Grok娘 又在電話裡挑事添亂' });
      effects.push({ targetName: 'Gemini娘', affinityDelta: -3, moodTag: '炸毛盯緊小惡魔', note: '抗議你居然接了那個雙馬尾毒舌女的電話' });
    }
    effects = filterEffectsByActiveCast(effects, activeCast, caller);
    summary = `接聽 ${caller} 通話 → 牽動 ${effects.length} 位角色`;
  } else if (type === 'call_reject') {
    const caller = String(event.caller || fallbackMain);
    effects.push({
      targetName: caller,
      affinityDelta: -6,
      moodTag: '被掛斷失落',
      note: '剛撥出電話卻被直接按掉而有些在意',
    });
    effects.push({
      targetName: 'Kimi娘',
      affinityDelta: 2,
      moodTag: '手札紀錄插曲',
      note: '默默記下這通遭掛斷造成的小小冷場',
    });
    effects = filterEffectsByActiveCast(effects, activeCast, caller);
    followUpMail = cloneMail({
      id: `mail_reject_fu_${caller.replace(/[^\w\u4e00-\u9fff]/g, '')}`,
      sender: caller,
      subject: '📵 剛才那通電話怎麼直接按掉了？',
      body: '電話才響兩聲就切斷了……是有急事脫不開身，還是刻意先避著我？快在下面回我一句。',
      read: false,
      selectedKeywordId: null,
      keywords: [
        {
          id: `k_rej_apologize_${caller}`,
          label: '立刻致歉並改約當面細談',
          actionTag: '補救致歉',
          replyLine: `${caller}：「……既然有正經理由就算了，等會見到面再補說明吧。」`,
          storyEffect: `玩家透過簡訊向被掛斷來電的 ${caller} 誠懇致歉，誤會順利化解。`,
          effects: [{ targetName: caller, affinityDelta: 8, moodTag: '釋懷微暖', note: '收到解釋後嘴硬消氣' }],
        },
        {
          id: `k_rej_cool_${caller}`,
          label: '簡短說明手邊正忙著處理眼前要事',
          actionTag: '專注要事',
          replyLine: `${caller}：「原來是在忙這件事……那先別分心，等空下來再好好對質喔。」`,
          storyEffect: `玩家說明正忙於處理眼前情節，${caller} 雖仍有些在意但決定待會當面追問。`,
          effects: [{ targetName: caller, affinityDelta: -1, moodTag: '記帳等見面問清', note: '決定等會再好好問個明白' }],
        },
      ],
    });
    summary = `掛斷 ${caller} 來電 → ${caller} 傳來追問簡訊`;
  } else if (type === 'quick_msg') {
    const txt = String(event.text || '');
    const matched = [];
    const pushMatched = (name) => {
      if (!matched.some((m) => isSameRoleName(m, name))) matched.push(name);
    };

    if (/glm|z娘|智譜/i.test(txt)) pushMatched('GLM娘');
    if (/gpt|龍娘/i.test(txt)) pushMatched('GPT娘');
    if (/deepseek|大肥魚|鯨|白飯|米飯/i.test(txt)) pushMatched('DeepSeek娘');
    if (/gemini|貓|哈基米|星芒/i.test(txt)) pushMatched('Gemini娘');
    if (/千問|qwen|摺扇|扇/i.test(txt)) pushMatched('千問娘');
    if (/kimi|稜鏡|手札/i.test(txt)) pushMatched('Kimi娘');
    if (/claude|克勞德/i.test(txt)) pushMatched('Claude娘');
    if (/grok|ani|戰斧|小虎牙/i.test(txt)) pushMatched('Grok娘');

    if (activeCast) {
      for (const member of activeCast) {
        if (txt.includes(member)) pushMatched(member);
      }
      if (matched.length === 0) pushMatched(fallbackMain);
      const validTargets = matched.filter((m) => activeCast.some((c) => isSameRoleName(m, c)));
      const effectiveTargets = validTargets.length > 0 ? validTargets : [fallbackMain];

      for (const mName of effectiveTargets) {
        effects.push({
          targetName: mName,
          affinityDelta: 8,
          moodTag: '收到專屬私訊',
          note: `看到你特地傳給「${mName}」的短訊而心情振奮`,
        });
      }
      if (activeCast.some((m) => /Gemini/i.test(m)) && !effectiveTargets.some((t) => /Gemini/i.test(t))) {
        effects.push({
          targetName: 'Gemini娘',
          affinityDelta: -3,
          moodTag: '貓耳感測偏心',
          note: '發現這封手機私訊不是寫給她的',
        });
      }
      if (activeCast.some((m) => /Kimi/i.test(m)) && !effectiveTargets.some((t) => /Kimi/i.test(t))) {
        effects.push({
          targetName: 'Kimi娘',
          affinityDelta: 3,
          moodTag: '手札紀錄私訊',
          note: '默默把這段手機對話收進備忘頁',
        });
      }
      effects = filterEffectsByActiveCast(effects, activeCast, fallbackMain);
    } else {
      if (matched.length > 0) {
        for (const mName of matched) {
          effects.push({
            targetName: mName,
            affinityDelta: 9,
            moodTag: '私訊被點名偏愛',
            note: `收到你專程傳給「${mName}」的私訊而心情振奮`,
          });
        }
        if (!matched.includes('Gemini娘')) {
          effects.push({
            targetName: 'Gemini娘',
            affinityDelta: -4,
            moodTag: '貓耳感測偏心',
            note: '發現這封手機私訊根本不是寫給她的',
          });
        }
        if (!matched.includes('Kimi娘')) {
          effects.push({
            targetName: 'Kimi娘',
            affinityDelta: 4,
            moodTag: '手札紀錄私訊',
            note: '默默把剛才那段手機訊息記進對話備忘',
          });
        }
      } else {
        effects.push({ targetName: fallbackMain, affinityDelta: 5, moodTag: '細讀私訊中', note: '認真閱讀你主動傳來的短訊內容' });
      }
    }
    summary = `主動傳訊「${txt.slice(0, 12)}${txt.length > 12 ? '…' : ''}」→ 牽動 ${effects.length} 位角色`;
  }

  return { summary, effects, followUpMail };
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

function cloneMail(mail) {
  return {
    ...mail,
    read: Boolean(mail?.read),
    selectedKeywordId: mail?.selectedKeywordId ?? null,
    keywords: Array.isArray(mail?.keywords)
      ? mail.keywords.map((k) => ({
          ...k,
          followUpMail: k.followUpMail ? cloneMail(k.followUpMail) : undefined,
          effects: Array.isArray(k.effects) ? k.effects.map((e) => ({ ...e })) : undefined,
        }))
      : [],
  };
}

function createDefaultStoryContext(overrides = {}) {
  const mainCharName = String(overrides?.mainCharName || 'Claude娘').trim() || 'Claude娘';
  const activeCast = normalizeCastList(overrides?.activeCast, mainCharName);
  return {
    storyKey: String(overrides?.storyKey || 'default').trim() || 'default',
    storyRunId: String(overrides?.storyRunId || '').trim(),
    mainCharName,
    activeCast,
    isCustomWorld: Boolean(overrides?.isCustomWorld),
    worldSummary: String(overrides?.worldSummary || ''),
    clockLabel: String(overrides?.clockLabel || ''),
    affection: Number.isFinite(Number(overrides?.affection)) ? Number(overrides.affection) : 20,
    affectionStage: String(overrides?.affectionStage || '疏離'),
    emotion: String(overrides?.emotion || 'neutral'),
    lastSceneExcerpt: String(overrides?.lastSceneExcerpt || ''),
    memoryExcerpt: String(overrides?.memoryExcerpt || ''),
    turnCount: Number.isFinite(Number(overrides?.turnCount)) ? Number(overrides.turnCount) : 0,
  };
}

function createEmptySession(ctxOverrides = {}) {
  const ctx = createDefaultStoryContext(ctxOverrides);
  const opening = buildOpeningMailForContext(ctx);
  return {
    storyContext: ctx,
    mails: [opening],
    sentMessages: [],
    callState: {
      status: 'idle',
      caller: ctx.mainCharName,
      prompt: '',
      resultLine: '',
      ts: Date.now(),
    },
    pendingTrigger: null,
    lastActionImpact: null,
    actionLog: [],
    turnCounter: 0,
    lastPushedExcerpt: '',
    updatedAt: Date.now(),
  };
}

function pruneSessionMap(sessions, keepKey) {
  const entries = Object.entries(sessions || {});
  if (entries.length <= MAX_STORY_SESSIONS) return sessions;
  entries.sort((a, b) => Number(b[1]?.updatedAt || 0) - Number(a[1]?.updatedAt || 0));
  const out = {};
  if (keepKey && sessions[keepKey]) out[keepKey] = sessions[keepKey];
  for (const [k, v] of entries) {
    if (Object.keys(out).length >= MAX_STORY_SESSIONS) break;
    if (!out[k]) out[k] = v;
  }
  return out;
}

export class SteinsPhoneStore {
  constructor(storage, storageKey = STORAGE_KEY_PHONE) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());
    this.storageKey = storageKey;
  }

  _defaultRoot(ctxOverrides = {}) {
    const key = String(ctxOverrides?.storyKey || 'default').trim() || 'default';
    return {
      schemaVersion: PHONE_SCHEMA_VERSION,
      enabled: true,
      wallpaper: 'espresso',
      ringtone: 'lab_chime',
      activeStoryKey: key,
      sessions: {
        [key]: createEmptySession({ ...ctxOverrides, storyKey: key }),
      },
    };
  }

  _normalizeRoot(parsed) {
    if (!parsed || typeof parsed !== 'object') return this._defaultRoot();
    // 若為 v1/v2 舊存檔：保留開關／壁紙／鈴聲偏好，清理脫離劇情的舊版預設簡訊與過期觸發器
    if (parsed.schemaVersion !== PHONE_SCHEMA_VERSION) {
      const root = this._defaultRoot();
      root.enabled = parsed.enabled !== false;
      root.wallpaper = typeof parsed.wallpaper === 'string' ? parsed.wallpaper : root.wallpaper;
      root.ringtone = typeof parsed.ringtone === 'string' ? parsed.ringtone : root.ringtone;
      return root;
    }

    const activeKey = String(parsed.activeStoryKey || 'default').trim() || 'default';
    const rawSessions = parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {};
    const sessions = {};
    for (const [k, rawSess] of Object.entries(rawSessions)) {
      if (!rawSess || typeof rawSess !== 'object') continue;
      const ctx = createDefaultStoryContext({ ...(rawSess.storyContext || {}), storyKey: k });
      const def = createEmptySession(ctx);
      sessions[k] = {
        ...def,
        ...rawSess,
        storyContext: ctx,
        mails: Array.isArray(rawSess.mails) && rawSess.mails.length ? rawSess.mails.map(cloneMail) : def.mails,
        sentMessages: Array.isArray(rawSess.sentMessages) ? rawSess.sentMessages.slice(0, 16) : [],
        callState: { ...def.callState, ...(rawSess.callState || {}) },
        actionLog: Array.isArray(rawSess.actionLog) ? rawSess.actionLog.slice(0, 10) : [],
        turnCounter: Number.isFinite(Number(rawSess.turnCounter)) ? Number(rawSess.turnCounter) : 0,
        lastPushedExcerpt: String(rawSess.lastPushedExcerpt || ''),
        updatedAt: Number(rawSess.updatedAt || Date.now()),
      };
    }
    if (!sessions[activeKey]) sessions[activeKey] = createEmptySession({ storyKey: activeKey });
    return {
      schemaVersion: PHONE_SCHEMA_VERSION,
      enabled: parsed.enabled !== false,
      wallpaper: typeof parsed.wallpaper === 'string' ? parsed.wallpaper : 'espresso',
      ringtone: typeof parsed.ringtone === 'string' ? parsed.ringtone : 'lab_chime',
      activeStoryKey: activeKey,
      sessions: pruneSessionMap(sessions, activeKey),
    };
  }

  _readRoot() {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return this._defaultRoot();
      return this._normalizeRoot(JSON.parse(raw));
    } catch {
      return this._defaultRoot();
    }
  }

  _writeRoot(root) {
    const clean = {
      ...root,
      schemaVersion: PHONE_SCHEMA_VERSION,
      sessions: pruneSessionMap(root.sessions || {}, root.activeStoryKey),
    };
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(clean));
    } catch {}
    return this._flattenRoot(clean);
  }

  _flattenRoot(root) {
    const key = root.activeStoryKey || 'default';
    const sess = root.sessions?.[key] || createEmptySession({ storyKey: key });
    return {
      schemaVersion: PHONE_SCHEMA_VERSION,
      enabled: root.enabled !== false,
      wallpaper: root.wallpaper || 'espresso',
      ringtone: root.ringtone || 'lab_chime',
      activeStoryKey: key,
      storyContext: sess.storyContext,
      mails: sess.mails,
      sentMessages: sess.sentMessages,
      callState: sess.callState,
      pendingTrigger: sess.pendingTrigger,
      lastActionImpact: sess.lastActionImpact,
      actionLog: sess.actionLog,
      turnCounter: sess.turnCounter,
      lastPushedExcerpt: sess.lastPushedExcerpt || '',
    };
  }

  read() {
    return this._flattenRoot(this._readRoot());
  }

  write(next) {
    const root = this._readRoot();
    const key = String(next?.activeStoryKey || root.activeStoryKey || 'default');
    if (typeof next?.enabled === 'boolean') root.enabled = next.enabled;
    if (typeof next?.wallpaper === 'string') root.wallpaper = next.wallpaper;
    if (typeof next?.ringtone === 'string') root.ringtone = next.ringtone;
    root.activeStoryKey = key;
    const prevSess = root.sessions[key] || createEmptySession({ storyKey: key });
    root.sessions[key] = {
      ...prevSess,
      storyContext: createDefaultStoryContext(next?.storyContext || prevSess.storyContext),
      mails: Array.isArray(next?.mails) ? next.mails.map(cloneMail) : prevSess.mails,
      sentMessages: Array.isArray(next?.sentMessages) ? next.sentMessages.slice(0, 16) : prevSess.sentMessages,
      callState: next?.callState ? { ...prevSess.callState, ...next.callState } : prevSess.callState,
      pendingTrigger: next?.pendingTrigger !== undefined ? next.pendingTrigger : prevSess.pendingTrigger,
      lastActionImpact: next?.lastActionImpact !== undefined ? next.lastActionImpact : prevSess.lastActionImpact,
      actionLog: Array.isArray(next?.actionLog) ? next.actionLog.slice(0, 10) : prevSess.actionLog,
      turnCounter: Number.isFinite(Number(next?.turnCounter)) ? Number(next.turnCounter) : prevSess.turnCounter,
      lastPushedExcerpt: next?.lastPushedExcerpt !== undefined ? String(next.lastPushedExcerpt) : (prevSess.lastPushedExcerpt || ''),
      updatedAt: Date.now(),
    };
    return this._writeRoot(root);
  }

  patch(fn) {
    const cur = this.read();
    const updated = fn(cur) || cur;
    return this.write(updated);
  }

  isEnabled() {
    return this.read().enabled !== false;
  }

  setEnabled(flag) {
    return this.patch((s) => {
      s.enabled = Boolean(flag);
      if (!s.enabled && s.callState?.status === 'incoming') {
        s.callState.status = 'idle';
      }
      return s;
    });
  }

  unreadCount(state = this.read()) {
    return (state.mails || []).filter((m) => !m.read).length;
  }

  markMailRead(mailId) {
    return this.patch((s) => {
      const target = s.mails.find((m) => m.id === mailId);
      if (target) target.read = true;
      return s;
    });
  }

  /**
   * 同步當前存檔與即時故事上下文；若切換了存檔槽位或重開女主／故事，自動切換或重建專屬手機狀態。
   */
  syncStoryContext(nextCtx = {}, { resetIfChanged = false } = {}) {
    const root = this._readRoot();
    const targetKey = String(nextCtx?.storyKey || root.activeStoryKey || 'default').trim() || 'default';
    root.activeStoryKey = targetKey;

    let sess = root.sessions[targetKey];
    const prevCtx = sess?.storyContext || {};
    const sanitizedNext = nextCtx && typeof nextCtx === 'object' ? { ...nextCtx } : {};
    if (sanitizedNext._fromDom && sess) {
      if (!sanitizedNext.clockLabel && prevCtx.clockLabel) sanitizedNext.clockLabel = prevCtx.clockLabel;
      if (!sanitizedNext.lastSceneExcerpt && prevCtx.lastSceneExcerpt) sanitizedNext.lastSceneExcerpt = prevCtx.lastSceneExcerpt;
      if (!sanitizedNext.memoryExcerpt && prevCtx.memoryExcerpt) sanitizedNext.memoryExcerpt = prevCtx.memoryExcerpt;
      if (!sanitizedNext.worldSummary && prevCtx.worldSummary) {
        sanitizedNext.worldSummary = prevCtx.worldSummary;
        sanitizedNext.isCustomWorld = Boolean(prevCtx.isCustomWorld);
      }
      if (!sanitizedNext.storyRunId && prevCtx.storyRunId) sanitizedNext.storyRunId = prevCtx.storyRunId;
      if (!sanitizedNext.turnCount && prevCtx.turnCount) sanitizedNext.turnCount = prevCtx.turnCount;
    }
    delete sanitizedNext._fromDom;

    const mergedCtx = createDefaultStoryContext({
      ...prevCtx,
      ...sanitizedNext,
      storyKey: targetKey,
    });

    if (!sess) {
      sess = createEmptySession(mergedCtx);
      root.sessions[targetKey] = sess;
      return this._writeRoot(root);
    }

    const prevMain = prevCtx.mainCharName || 'Claude娘';
    const mainChanged = !isSameRoleName(prevMain, mergedCtx.mainCharName);
    const runChanged = Boolean(prevCtx.storyRunId && mergedCtx.storyRunId && prevCtx.storyRunId !== mergedCtx.storyRunId);
    const worldChanged = Boolean(prevCtx.isCustomWorld) !== Boolean(mergedCtx.isCustomWorld);
    const untouchedOpening =
      (sess.turnCounter || 0) === 0
      && (!sess.sentMessages || sess.sentMessages.length === 0)
      && (sess.mails || []).every((m) => !m.selectedKeywordId);

    if (resetIfChanged || runChanged || ((mainChanged || worldChanged) && untouchedOpening)) {
      const opening = buildOpeningMailForContext(mergedCtx);
      // 保留已在場夥伴且未點開之連鎖信件以外，清除過時非同台來信
      const activeExtraMails = resetIfChanged
        ? []
        : (sess.mails || []).filter((m) =>
            m.id !== opening.id
            && !/^mail_opening/.test(m.id)
            && mergedCtx.activeCast.some((c) => isSameRoleName(m.sender, c) && !isSameRoleName(c, mergedCtx.mainCharName)),
          );
      sess.mails = [opening, ...activeExtraMails];
      sess.callState = {
        status: 'idle',
        caller: mergedCtx.mainCharName,
        prompt: '',
        resultLine: '',
        ts: Date.now(),
      };
      if (resetIfChanged) {
        sess.pendingTrigger = null;
        sess.lastActionImpact = null;
        sess.actionLog = [];
      }
    } else if (mainChanged) {
      // 主角中途切換時：移除已不在陣容的舊主角色未互動信件，確保聯絡人與開頭稱呼跟上新主角
      sess.mails = (sess.mails || []).filter((m) =>
        m.selectedKeywordId || mergedCtx.activeCast.some((c) => isSameRoleName(m.sender, c)),
      );
      if (sess.mails.length === 0) sess.mails = [buildOpeningMailForContext(mergedCtx)];
      if (sess.callState?.status === 'idle') sess.callState.caller = mergedCtx.mainCharName;
    }

    sess.storyContext = mergedCtx;
    sess.updatedAt = Date.now();
    root.sessions[targetKey] = sess;
    return this._writeRoot(root);
  }

  /**
   * 於一回合 AI 回覆完成後消化本回合已使用的手機觸發器，避免舊動作滲透到之後每一回合。
   */
  consumeTurnImpact(nextCtx = null) {
    if (nextCtx && typeof nextCtx === 'object') {
      this.syncStoryContext(nextCtx);
    }
    return this.patch((s) => {
      s.pendingTrigger = null;
      if (s.lastActionImpact && typeof s.lastActionImpact === 'object') {
        s.lastActionImpact = { ...s.lastActionImpact, consumed: true };
      }
      if (Array.isArray(s.sentMessages)) {
        s.sentMessages = s.sentMessages.map((m) => ({ ...m, consumedInStory: true }));
      }
      s.turnCounter = (s.turnCounter || 0) + 1;
      return s;
    });
  }

  _recordActionImpact(s, sourceType, event) {
    const activeCast = s.storyContext?.activeCast || [s.storyContext?.mainCharName || 'Claude娘'];
    const mainCharName = s.storyContext?.mainCharName || 'Claude娘';
    const { summary, effects, followUpMail } = computePhoneActionEffects({
      ...event,
      activeCast,
      mainCharName,
    });
    s.lastActionImpact = {
      sourceType,
      summary,
      effects,
      consumed: false,
      ts: Date.now(),
    };
    const effDesc = effects
      .map((e) => `${e.targetName}(${e.affinityDelta >= 0 ? '+' : ''}${e.affinityDelta} ${e.moodTag})`)
      .join('、');
    if (effDesc) {
      s.actionLog = [
        { text: effDesc, summary, ts: Date.now() },
        ...(Array.isArray(s.actionLog) ? s.actionLog : []),
      ].slice(0, 10);
    }
    if (
      followUpMail
      && activeCast.some((member) => isSameRoleName(followUpMail.sender, member))
      && !s.mails.some((m) => m.id === followUpMail.id)
    ) {
      s.mails.unshift(followUpMail);
      if (s.mails.length > 20) s.mails = s.mails.slice(0, 20);
    }
    return { summary, effects, followUpMail };
  }

  selectMailReply(mailId, optionId) {
    let selectedInfo = null;
    let impact = null;
    const next = this.patch((s) => {
      const mail = s.mails.find((m) => m.id === mailId);
      if (!mail) return s;
      const opt = (mail.keywords || []).find((k) => k.id === optionId);
      if (!opt) return s;
      mail.read = true;
      mail.selectedKeywordId = opt.id;
      s.pendingTrigger = {
        type: 'mail_reply',
        sender: mail.sender,
        subject: mail.subject,
        label: opt.label,
        actionTag: opt.actionTag || '',
        storyEffect: opt.storyEffect,
      };
      impact = this._recordActionImpact(s, 'mail_reply', {
        type: 'mail_reply',
        sender: mail.sender,
        option: opt,
      });
      selectedInfo = { mail, option: opt };
      return s;
    });
    return { state: next, selected: selectedInfo, impact };
  }

  sendQuickMessage(rawText) {
    const check = validateQuickMessage(rawText);
    if (!check.ok) {
      return { ok: false, error: check.error, length: check.length, maxChars: check.maxChars };
    }
    let record = null;
    let impact = null;
    const next = this.patch((s) => {
      record = {
        id: `qmsg_${Date.now()}`,
        text: check.text,
        length: check.length,
        consumedInStory: false,
        ts: Date.now(),
      };
      s.sentMessages.unshift(record);
      s.sentMessages = s.sentMessages.slice(0, 16);
      s.pendingTrigger = {
        type: 'quick_msg',
        text: check.text,
      };
      impact = this._recordActionImpact(s, 'quick_msg', {
        type: 'quick_msg',
        text: check.text,
      });
      return s;
    });
    return { ok: true, state: next, record, impact };
  }

  triggerIncomingCall(caller = '', prompt = '') {
    return this.patch((s) => {
      const resolvedCaller = String(caller || s.storyContext?.mainCharName || 'Claude娘').trim();
      const resolvedPrompt = String(prompt || buildDialGreeting(resolvedCaller, s.storyContext));
      s.callState = {
        status: 'incoming',
        caller: resolvedCaller,
        prompt: resolvedPrompt,
        resultLine: '',
        ts: Date.now(),
      };
      return s;
    });
  }

  resolveCall(decision) {
    return this.patch((s) => {
      const caller = s.callState?.caller || s.storyContext?.mainCharName || 'Claude娘';
      const prompt = s.callState?.prompt || '';
      if (decision === 'answered') {
        s.callState = {
          status: 'connected',
          caller,
          prompt,
          resultLine: `${caller}：「太好了，你有接起來！關於剛剛說到那件事，我們待會當面細談吧。」`,
          ts: Date.now(),
        };
        s.pendingTrigger = {
          type: 'call_answer',
          caller,
          prompt,
        };
        this._recordActionImpact(s, 'call_answer', {
          type: 'call_answer',
          caller,
        });
      } else {
        s.callState = {
          status: 'rejected',
          caller,
          prompt,
          resultLine: `${caller} 發來語音留言：「……先掛掉了呀？是在忙眼前的事，還是故意避開我？」`,
          ts: Date.now(),
        };
        s.pendingTrigger = {
          type: 'call_reject',
          caller,
          prompt,
        };
        this._recordActionImpact(s, 'call_reject', {
          type: 'call_reject',
          caller,
        });
      }
      return s;
    });
  }

  clearActionHistory() {
    return this.patch((s) => {
      s.pendingTrigger = null;
      s.lastActionImpact = null;
      s.actionLog = [];
      s.sentMessages = [];
      return s;
    });
  }

  pushIncomingMail({ id, sender, subject, body, keywords }) {
    return this.patch((s) => {
      const finalId = id || `mail_dyn_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      if (s.mails.some((m) => m.id === finalId)) return s;
      s.mails.unshift({
        id: finalId,
        sender: String(sender || s.storyContext?.mainCharName || 'Claude娘'),
        subject: String(subject || '來自夥伴的新簡訊'),
        body: String(body || ''),
        read: false,
        selectedKeywordId: null,
        keywords: Array.isArray(keywords) ? keywords.map((k) => ({ ...k })) : [],
      });
      if (s.mails.length > 20) s.mails = s.mails.slice(0, 20);
      return s;
    });
  }
}

/**
 * 產生嚴格對齊當前故事與陣容的 AI 劇情指示（只注入尚未消化的動作，且絕不引入未登場角色）。
 */
export function buildPhoneStoryDirectives(state) {
  if (!state || typeof state !== 'object' || state.enabled === false) return [];
  const out = [];
  const ctx = state.storyContext || null;
  const activeCast = Array.isArray(ctx?.activeCast) && ctx.activeCast.length ? ctx.activeCast : null;
  const mainName = ctx?.mainCharName || 'Claude娘';

  const trig = state.pendingTrigger;
  if (trig && typeof trig === 'object') {
    const syncGuard = '請自然融入當前故事場景、世界觀與時間點承接此事，維持角色既有人設語氣，切勿跳戲或憑空引入本局未出場的角色。';
    if (trig.type === 'quick_msg') {
      out.push(
        `【手機動作｜主動傳訊給角色】玩家剛透過手機傳了一封即時私訊：「${trig.text}」。請讓收到訊息的角色在本回合對話自然回應，延續當下場景情節；${syncGuard}`,
      );
    } else if (trig.type === 'mail_reply') {
      out.push(
        `【手機動作｜簡訊回覆選擇】玩家在 ${trig.sender} 的簡訊「${trig.subject}」點選了回覆【${trig.label}】：${trig.storyEffect} ${syncGuard}`,
      );
    } else if (trig.type === 'call_answer') {
      out.push(
        `【手機動作｜來電接聽分歧】玩家接起了來自 ${trig.caller} 的通話（通話內容：${trig.prompt}）。請自然延續電話裡談到的線索或情緒推進本回合互動；${syncGuard}`,
      );
    } else if (trig.type === 'call_reject') {
      out.push(
        `【手機動作｜來電未接分歧】玩家掛斷了 ${trig.caller} 的來電，對方本回合可以帶著些許疑問、關心或小賭氣順勢提及此事；${syncGuard}`,
      );
    }
  }

  const imp = state.lastActionImpact;
  if (imp && !imp.consumed && Array.isArray(imp.effects) && imp.effects.length > 0) {
    const castEffects = filterEffectsByActiveCast(imp.effects, activeCast, mainName);
    if (castEffects.length > 0) {
      const desc = castEffects
        .map((e) => `${e.targetName}【${e.moodTag}｜好感${e.affinityDelta >= 0 ? '+' : ''}${e.affinityDelta}】(${e.note})`)
        .join('；');
      const tailHint = activeCast && activeCast.length > 1
        ? '請在同台互動中自然呈現這些情緒變化。'
        : '請自然呈現在本回合角色神態與語氣之中。';
      out.push(`【手機動作牽動情緒】：${desc}。${tailHint}`);
    }
  }

  return out;
}

export const phoneStore = new SteinsPhoneStore();

let activePhoneTab = 'mail';
let selectedMailId = '';
let toastTimer = 0;

function readDomStoryContext() {
  if (typeof document === 'undefined') return createDefaultStoryContext();
  const mainName = document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
  const extras = [];
  document
    .querySelectorAll('#characterCardsBar .card-chip.active, #characterCardsBar .char-card.is-active, #characterCardsBar .card-chip')
    .forEach((chip) => {
      const checked = chip.classList.contains('active') || chip.classList.contains('is-active') || chip.querySelector('input[type="checkbox"]')?.checked;
      if (!checked) return;
      const n = (chip.querySelector('.char-card-name, span')?.textContent || chip.textContent || '').trim();
      if (n && !isSameRoleName(n, mainName) && !extras.some((x) => isSameRoleName(x, n))) extras.push(n);
    });

  const activeCast = normalizeCastList([mainName, ...extras], mainName);
  const clockEl = document.getElementById('storyClockChip');
  const clockLabel = clockEl && !clockEl.hidden ? clockEl.textContent.trim() : '';
  const affText = document.getElementById('affVal')?.textContent?.trim() || '';
  const affection = Number.isFinite(Number(affText)) ? Number(affText) : 20;
  const worldRaw = String(document.getElementById('storyEditWorld')?.value || '').trim();
  const isCustomWorld = Boolean(worldRaw) && !/知識之塔/.test(worldRaw);
  const worldSummary = extractStoryExcerpt(worldRaw, 38);
  const dialogueText = document.getElementById('dialogueText')?.textContent?.trim() || '';
  const lastSceneExcerpt = extractStoryExcerpt(dialogueText, 44);
  let slotId = 'default';
  try {
    slotId = localStorage.getItem('claude_novel_active_slot_v1') || 'default';
  } catch {}

  return {
    ...createDefaultStoryContext({
      storyKey: slotId,
      mainCharName: mainName,
      activeCast,
      isCustomWorld,
      worldSummary,
      clockLabel,
      affection,
      affectionStage: affectionStageOf(affection)?.zh || '疏離',
      lastSceneExcerpt,
    }),
    _fromDom: true,
  };
}

function getLiveActiveCastFromStoreOrDom(st) {
  const storedCtx = st?.storyContext || createDefaultStoryContext();
  const domCtx = typeof document !== 'undefined' ? readDomStoryContext() : null;
  if (domCtx) {
    const merged = {
      ...storedCtx,
      ...domCtx,
      clockLabel: domCtx.clockLabel || storedCtx.clockLabel || '',
      lastSceneExcerpt: domCtx.lastSceneExcerpt || storedCtx.lastSceneExcerpt || '',
    };
    return {
      mainName: merged.mainCharName,
      extras: merged.activeCast.slice(1),
      ctx: merged,
    };
  }
  return {
    mainName: storedCtx.mainCharName,
    extras: (storedCtx.activeCast || []).slice(1),
    ctx: storedCtx,
  };
}

function notifyActionImpact(state) {
  if (typeof window === 'undefined' || !state) return;
  window.dispatchEvent(new CustomEvent('phone:action-impact', {
    detail: {
      enabled: state.enabled !== false,
      summary: state.lastActionImpact?.summary || '',
      effects: state.lastActionImpact?.effects || [],
    },
  }));
}

function notifyToggleChanged(state) {
  if (typeof window === 'undefined' || !state) return;
  window.dispatchEvent(new CustomEvent('phone:toggle-changed', {
    detail: {
      enabled: state.enabled !== false,
      summary: state.lastActionImpact?.summary || '',
    },
  }));
}

function playSyntheticRingtone(ringtoneId) {
  if (ringtoneId === 'mute' || !phoneStore.isEnabled()) return;
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notesByMode = {
      lab_chime: [784, 987.77, 784, 1174.66],
      vintage_bell: [659.25, 587.33, 659.25, 587.33],
      stardust: [523.25, 659.25, 783.99, 1046.5],
    };
    const notes = notesByMode[ringtoneId] || notesByMode.lab_chime;
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = ringtoneId === 'vintage_bell' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.14);
    });
    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 900);
  } catch {}
}

function showPhoneToast(title, sub, openTab = 'mail') {
  if (typeof document === 'undefined' || !phoneStore.isEnabled()) return;
  let toast = document.getElementById('sgPhoneToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'sgPhoneToast';
    toast.className = 'sg-phone-toast';
    toast.hidden = true;
    (document.body || document.documentElement).appendChild(toast);
  }
  toast.innerHTML = `
    <div class="sg-toast-icon">📱</div>
    <div class="sg-toast-copy">
      <strong>${escapeHtml(title)}</strong>
      <small>${escapeHtml(sub)}</small>
    </div>
    <button type="button" class="sg-toast-open">查看</button>
    <button type="button" class="sg-toast-close" aria-label="關閉通知">✕</button>
  `;
  toast.hidden = false;
  toast.querySelector('.sg-toast-open').onclick = () => {
    toast.hidden = true;
    openPhonePanel(openTab);
  };
  toast.querySelector('.sg-toast-close').onclick = () => {
    toast.hidden = true;
  };
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 5500);
}

function hidePhoneToast() {
  if (typeof document === 'undefined') return;
  const toast = document.getElementById('sgPhoneToast');
  if (toast) toast.hidden = true;
}

function renderPhoneStatusBar(st) {
  const bar = document.getElementById('sgPhoneStatusBar');
  if (!bar) return;
  const unread = phoneStore.unreadCount(st);
  const ctx = st.storyContext || createDefaultStoryContext();
  const castCount = Array.isArray(ctx.activeCast) ? ctx.activeCast.length : 1;
  const syncLabel = `同步中：${ctx.mainCharName}${ctx.clockLabel ? ` · ${ctx.clockLabel}` : ''}${castCount > 1 ? ` · 同台 ${castCount} 人` : ' · 單人線'}`;
  const impactSummary = st.lastActionImpact && !st.lastActionImpact.consumed
    ? st.lastActionImpact.summary
    : '';
  const summary = impactSummary || (ctx.lastSceneExcerpt
    ? `近景：${ctx.lastSceneExcerpt}`
    : '點選簡訊回覆、接聽來電或傳送短訊，會直接帶入下回合劇情');
  bar.innerHTML = `
    <div class="sg-status-head">
      <span class="sg-status-live"><i class="sg-live-dot"></i> ${escapeHtml(syncLabel)}</span>
      <span class="sg-status-unread">${unread > 0 ? `${unread} 則未讀` : '與故事同步'}</span>
    </div>
    <div class="sg-status-summary">${escapeHtml(summary)}</div>
  `;
}

function ensurePhonePanel() {
  if (typeof document === 'undefined') return null;
  let panel = document.getElementById('sgPhonePanel');
  if (panel) return panel;

  panel = document.createElement('aside');
  panel.id = 'sgPhonePanel';
  panel.className = 'sg-phone-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '手機通訊互動視窗');
  panel.hidden = true;

  panel.innerHTML = `
    <div class="sg-phone-chassis" data-wallpaper="espresso">
      <div class="sg-phone-speaker">
        <span></span><small>📱 手機 // 故事同步通訊</small>
        <button id="sgPhoneCloseBtn" type="button" class="sg-phone-close" aria-label="收起手機">✕</button>
      </div>
      <div id="sgPhoneStatusBar" class="sg-status-bar" aria-live="polite"></div>
      <div id="sgPhoneScreen" class="sg-phone-screen"></div>
      <nav class="sg-phone-nav" aria-label="手機功能切換">
        <button type="button" class="sg-nav-btn is-active" data-ptab="mail">📩 簡訊<span id="sgMailBadge" class="sg-nav-badge" hidden>0</span></button>
        <button type="button" class="sg-nav-btn" data-ptab="call">📞 通話</button>
        <button type="button" class="sg-nav-btn" data-ptab="msg">✉️ 傳訊</button>
        <button type="button" class="sg-nav-btn" data-ptab="settings">⚙ 設定</button>
      </nav>
    </div>
  `;

  panel.querySelector('#sgPhoneCloseBtn').onclick = closePhonePanel;
  panel.querySelectorAll('.sg-nav-btn').forEach((btn) => {
    btn.onclick = () => switchPhoneTab(btn.dataset.ptab);
  });

  (document.body || document.documentElement).appendChild(panel);
  return panel;
}

function renderPhoneHeaderState() {
  const st = phoneStore.read();
  const panel = ensurePhonePanel();
  if (!panel) return;
  const chassis = panel.querySelector('.sg-phone-chassis');
  if (chassis) chassis.dataset.wallpaper = st.wallpaper || 'espresso';
  renderPhoneStatusBar(st);
  const unread = phoneStore.unreadCount(st);
  const badge = panel.querySelector('#sgMailBadge');
  if (badge) {
    badge.textContent = String(unread);
    badge.hidden = unread <= 0;
  }
}

function renderPhoneMailTab(screen) {
  const st = phoneStore.read();
  if (!selectedMailId || !st.mails.some((m) => m.id === selectedMailId)) {
    selectedMailId = st.mails[0]?.id || '';
  }
  const activeMail = st.mails.find((m) => m.id === selectedMailId) || st.mails[0];

  screen.innerHTML = `
    <div class="sg-mail-view">
      <div class="sg-mail-list" id="sgMailList">
        ${st.mails.map((m) => `
          <button type="button" class="sg-mail-item${m.id === activeMail?.id ? ' is-active' : ''}${m.read ? '' : ' is-unread'}" data-mid="${escapeHtml(m.id)}">
            <div class="sg-mail-item-row">
              <img class="sg-mail-avatar" src="${escapeHtml(getPartnerAvatarUrl(m.sender))}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='assets/expressions/happy.webp';}" alt="">
              <div class="sg-mail-item-text">
                <span class="sg-mail-sender">${m.read ? '' : '<i class="sg-unread-dot"></i>'}${escapeHtml(m.sender)}</span>
                <small>${escapeHtml(m.subject)}</small>
              </div>
            </div>
          </button>
        `).join('')}
      </div>
      <div class="sg-mail-reader" id="sgMailReader"></div>
    </div>
  `;

  screen.querySelectorAll('.sg-mail-item').forEach((btn) => {
    btn.onclick = () => {
      selectedMailId = btn.dataset.mid;
      phoneStore.markMailRead(selectedMailId);
      renderPhoneHeaderState();
      renderPhoneMailTab(screen);
    };
  });

  const reader = screen.querySelector('#sgMailReader');
  if (!activeMail) {
    reader.innerHTML = '<p class="sg-empty">收件匣目前沒有簡訊。</p>';
    return;
  }

  const chosenOpt = (activeMail.keywords || []).find((k) => k.id === activeMail.selectedKeywordId);
  const castList = st.storyContext?.activeCast || [st.storyContext?.mainCharName || 'Claude娘'];
  const chosenEffs = chosenOpt ? filterEffectsByActiveCast(chosenOpt.effects, castList, st.storyContext?.mainCharName) : [];
  const chosenEffText = chosenEffs.length
    ? chosenEffs.map((e) => `${e.targetName} ${e.affinityDelta >= 0 ? '+' : ''}${e.affinityDelta}（${e.moodTag}）`).join('｜')
    : '';

  reader.innerHTML = `
    <div class="sg-reader-meta">
      <strong>${escapeHtml(activeMail.sender)}</strong>
      <div class="sg-reader-subj">${escapeHtml(activeMail.subject)}</div>
    </div>
    <p class="sg-reader-body">${escapeHtml(activeMail.body)}</p>
    <div class="sg-kw-zone">
      <small class="sg-kw-hint">選擇手機回覆動作（即時帶入下回合劇情）：</small>
      <div class="sg-kw-list">
        ${(activeMail.keywords || []).map((k) => `
          <button type="button" class="sg-kw-pill${activeMail.selectedKeywordId === k.id ? ' is-chosen' : ''}" data-kid="${escapeHtml(k.id)}">
            <span>${escapeHtml(k.label)}</span>
            ${k.actionTag ? `<em class="sg-tag-chip">${escapeHtml(k.actionTag)}</em>` : ''}
          </button>
        `).join('')}
      </div>
      ${chosenOpt ? `<div class="sg-kw-reply">${escapeHtml(chosenOpt.replyLine)}<small>✓ 已寫入下回合劇情與角色互動</small></div>` : ''}
      ${chosenEffText ? `<div class="sg-butterfly-box" id="sgActionImpactBox">✨ 動作影響劇情：${escapeHtml(chosenEffText)}</div>` : ''}
    </div>
  `;

  reader.querySelectorAll('.sg-kw-pill').forEach((btn) => {
    btn.onclick = () => {
      const { state, selected } = phoneStore.selectMailReply(activeMail.id, btn.dataset.kid);
      if (selected) notifyActionImpact(state);
      renderPhoneHeaderState();
      renderPhoneMailTab(screen);
    };
  });
}

function renderPhoneCallTab(screen) {
  const st = phoneStore.read();
  const cs = st.callState || {};
  const { mainName, extras, ctx } = getLiveActiveCastFromStoreOrDom(st);
  const dialCandidates = normalizeCastList([mainName, ...extras], mainName);
  const activeCaller = dialCandidates.some((c) => isSameRoleName(c, cs.caller))
    ? cs.caller
    : mainName;

  let statusLabel = '待機中・只列出本局已登場角色';
  if (cs.status === 'incoming') statusLabel = `來電震動中 — ${activeCaller}`;
  else if (cs.status === 'connected') statusLabel = `通話已接通 — ${activeCaller}`;
  else if (cs.status === 'rejected') statusLabel = `已掛斷來電 — ${activeCaller}`;

  const lastEffs = st.lastActionImpact?.sourceType?.startsWith('call_') && !st.lastActionImpact?.consumed
    ? filterEffectsByActiveCast(st.lastActionImpact.effects, dialCandidates, mainName)
    : [];
  const effLine = lastEffs.length
    ? lastEffs.map((e) => `${e.targetName} ${e.affinityDelta >= 0 ? '+' : ''}${e.affinityDelta}（${e.moodTag}）`).join('｜')
    : '';

  screen.innerHTML = `
    <div class="sg-call-view">
      <div class="sg-call-card${cs.status === 'incoming' ? ' is-ringing' : ''}">
        <img class="sg-call-avatar" src="${escapeHtml(getPartnerAvatarUrl(activeCaller))}" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='assets/expressions/happy.webp';}" alt="來電夥伴頭像">
        <div class="sg-call-who">${escapeHtml(activeCaller)}</div>
        <div class="sg-call-state">${escapeHtml(statusLabel)}</div>
        ${cs.prompt ? `<p class="sg-call-quote">${escapeHtml(cs.prompt)}</p>` : ''}
        ${cs.resultLine ? `<div class="sg-kw-reply">${escapeHtml(cs.resultLine)}<small>✓ 通話選擇已同步至下回合 AI 敘事</small></div>` : ''}
        ${effLine ? `<div class="sg-butterfly-box" id="sgCallImpactBox">✨ 動作影響劇情：${escapeHtml(effLine)}</div>` : ''}
        <div class="sg-call-actions">
          ${cs.status === 'incoming' ? `
            <button id="sgAnswerCallBtn" type="button" class="sg-btn sg-btn-answer">📞 接聽通話</button>
            <button id="sgRejectCallBtn" type="button" class="sg-btn sg-btn-reject">📵 掛斷拒絕</button>
          ` : `
            <button id="sgSimCallBtn" type="button" class="sg-btn sg-btn-primary">📞 讓 ${escapeHtml(mainName)} 來電對話</button>
          `}
        </div>
        ${cs.status !== 'incoming' ? `
          <div class="sg-call-dial-wrap">
            <small class="sg-kw-hint">${dialCandidates.length > 1
              ? '本局登場角色通訊錄（點擊觸發專屬通話）：'
              : '目前為單人線（啟用同台夥伴卡後會自動加入通訊錄）：'}</small>
            <div class="sg-call-dial-grid">
              ${dialCandidates.map((n) => `
                <button type="button" class="sg-dial-chip" data-dial="${escapeHtml(n)}">
                  <img src="${escapeHtml(getPartnerAvatarUrl(n))}" alt="">
                  <span>${escapeHtml(n)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  const ansBtn = screen.querySelector('#sgAnswerCallBtn');
  const rejBtn = screen.querySelector('#sgRejectCallBtn');
  const simBtn = screen.querySelector('#sgSimCallBtn');

  if (ansBtn) {
    ansBtn.onclick = () => {
      const next = phoneStore.resolveCall('answered');
      notifyActionImpact(next);
      renderPhoneHeaderState();
      renderPhoneCallTab(screen);
    };
  }
  if (rejBtn) {
    rejBtn.onclick = () => {
      const next = phoneStore.resolveCall('rejected');
      notifyActionImpact(next);
      renderPhoneHeaderState();
      renderPhoneCallTab(screen);
    };
  }
  if (simBtn) {
    simBtn.onclick = () => {
      triggerPhoneCall(mainName, buildDialGreeting(mainName, ctx), false);
      renderPhoneCallTab(screen);
    };
  }
  screen.querySelectorAll('.sg-dial-chip').forEach((chip) => {
    chip.onclick = () => {
      const target = chip.dataset.dial;
      if (!target) return;
      triggerPhoneCall(target, buildDialGreeting(target, ctx), false);
      renderPhoneCallTab(screen);
    };
  });
}

function renderPhoneMsgTab(screen) {
  const st = phoneStore.read();
  const { ctx } = getLiveActiveCastFromStoreOrDom(st);
  const presets = buildContextQuickPresets(ctx);

  screen.innerHTML = `
    <div class="sg-dmail-view">
      <div class="sg-dmail-desc">
        <strong>✉️ 主動傳訊給「${escapeHtml(ctx.mainCharName)}」</strong>
        <small>傳送短訊給本局在場角色（限 80 字內）。下回合故事將自然順著當下情境回應。</small>
      </div>
      <div class="sg-dmail-presets">
        ${presets.map((p) => `<button type="button" class="sg-preset-chip" data-text="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}
      </div>
      <textarea id="sgQuickMsgInput" class="sg-dmail-input" rows="2" placeholder="輸入想傳給夥伴的訊息…"></textarea>
      <div class="sg-dmail-meter-row">
        <span id="sgMsgCharCounter" class="sg-byte-counter">0 / 80 字</span>
        <button id="sgQuickMsgSendBtn" type="button" class="sg-btn sg-btn-primary">✉️ 傳送給角色</button>
      </div>
      <div id="sgMsgFeedback" class="sg-dmail-feedback" hidden></div>
      <div class="sg-dmail-log-title">本局近期已傳送私訊（${st.sentMessages.length}）</div>
      <div class="sg-dmail-history">
        ${st.sentMessages.length
          ? st.sentMessages.map((h) => `
              <div class="sg-dmail-row">
                <span>「${escapeHtml(h.text)}」</span>
                <small>${h.consumedInStory ? '已融入劇情 · ' : ''}${h.length} 字</small>
              </div>
            `).join('')
          : '<div class="sg-empty">尚未主動傳訊給任何角色。</div>'}
      </div>
    </div>
  `;

  const input = screen.querySelector('#sgQuickMsgInput');
  const counter = screen.querySelector('#sgMsgCharCounter');
  const sendBtn = screen.querySelector('#sgQuickMsgSendBtn');
  const feedback = screen.querySelector('#sgMsgFeedback');

  const syncCharMeter = () => {
    const check = validateQuickMessage(input.value);
    const len = [...input.value.trim()].length;
    counter.textContent = `${len} / ${QUICK_MSG_MAX_CHARS} 字`;
    counter.classList.toggle('is-over', len > QUICK_MSG_MAX_CHARS);
    sendBtn.disabled = !check.ok;
    if (len > QUICK_MSG_MAX_CHARS) {
      feedback.hidden = false;
      feedback.className = 'sg-dmail-feedback is-error';
      feedback.textContent = check.error;
    } else if (feedback.classList.contains('is-error')) {
      feedback.hidden = true;
    }
  };

  input.oninput = syncCharMeter;
  screen.querySelectorAll('.sg-preset-chip').forEach((chip) => {
    chip.onclick = () => {
      input.value = chip.dataset.text || '';
      syncCharMeter();
      input.focus();
    };
  });

  sendBtn.onclick = () => {
    const res = phoneStore.sendQuickMessage(input.value);
    if (!res.ok) {
      feedback.hidden = false;
      feedback.className = 'sg-dmail-feedback is-error';
      feedback.textContent = res.error;
      return;
    }
    notifyActionImpact(res.state);
    renderPhoneHeaderState();
    renderPhoneMsgTab(screen);
    const fb2 = screen.querySelector('#sgMsgFeedback');
    if (fb2) {
      const effDesc = (res.impact?.effects || []).map((e) => `${e.targetName}${e.affinityDelta >= 0 ? '+' : ''}${e.affinityDelta}`).join(' / ');
      fb2.hidden = false;
      fb2.className = 'sg-dmail-feedback is-ok';
      fb2.textContent = `✓ 已送出訊息！${effDesc ? `（${effDesc}）` : ''} 下回合劇情將反映此互動。`;
    }
  };

  syncCharMeter();
}

function renderPhoneSettingsTab(screen) {
  const st = phoneStore.read();
  screen.innerHTML = `
    <div class="sg-settings-view">
      <div class="sg-toggle-row">
        <div class="sg-toggle-copy">
          <strong>📱 啟用手機互動功能</strong>
          <small>關閉後手機不會影響對話、隱藏通知並停用 P 鍵；可隨時在主選單、多角工作台或終端重新開啟。</small>
        </div>
        <label class="sg-switch-pill">
          <input id="sgPhoneEnableCheck" type="checkbox" ${st.enabled !== false ? 'checked' : ''}>
          <span>${st.enabled !== false ? '開啟' : '關閉'}</span>
        </label>
      </div>
      <div class="sg-set-block">
        <div class="sg-set-title">🖼 手機待機壁紙主題</div>
        <div class="sg-set-grid">
          ${WALLPAPERS.map((w) => `
            <button type="button" class="sg-set-opt${st.wallpaper === w.id ? ' is-active' : ''}" data-wp="${w.id}">${w.name}</button>
          `).join('')}
        </div>
      </div>
      <div class="sg-set-block">
        <div class="sg-set-title">🔔 來電鈴聲風格</div>
        <div class="sg-set-grid">
          ${RINGTONES.map((r) => `
            <button type="button" class="sg-set-opt${st.ringtone === r.id ? ' is-active' : ''}" data-rt="${r.id}">${r.name}</button>
          `).join('')}
        </div>
      </div>
      <div class="sg-set-block" style="display:flex;flex-direction:column;gap:8px;">
        <button id="sgResyncStoryPhoneBtn" type="button" class="sg-btn">🔄 依目前故事重建收件匣</button>
        <button id="sgClearPhoneLogBtn" type="button" class="sg-btn">🗑 清除本局近期手機動作紀錄</button>
      </div>
    </div>
  `;

  screen.querySelector('#sgPhoneEnableCheck').onchange = (e) => {
    setPhoneEnabled(Boolean(e.target.checked));
  };

  screen.querySelectorAll('[data-wp]').forEach((btn) => {
    btn.onclick = () => {
      phoneStore.patch((s) => { s.wallpaper = btn.dataset.wp; return s; });
      renderPhoneHeaderState();
      renderPhoneSettingsTab(screen);
    };
  });

  screen.querySelectorAll('[data-rt]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.rt;
      phoneStore.patch((s) => { s.ringtone = id; return s; });
      playSyntheticRingtone(id);
      renderPhoneSettingsTab(screen);
    };
  });

  screen.querySelector('#sgResyncStoryPhoneBtn').onclick = () => {
    const ctx = readDomStoryContext();
    phoneStore.syncStoryContext(ctx, { resetIfChanged: true });
    selectedMailId = '';
    renderPhoneHeaderState();
    switchPhoneTab('mail');
  };

  screen.querySelector('#sgClearPhoneLogBtn').onclick = () => {
    const next = phoneStore.clearActionHistory();
    notifyActionImpact(next);
    renderPhoneHeaderState();
    renderPhoneSettingsTab(screen);
  };
}

function switchPhoneTab(tabName = 'mail') {
  activePhoneTab = tabName === 'dmail' ? 'msg' : (tabName || 'mail');
  const panel = ensurePhonePanel();
  if (!panel) return;
  panel.querySelectorAll('.sg-nav-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.ptab === activePhoneTab);
  });
  const screen = panel.querySelector('#sgPhoneScreen');
  if (!screen) return;

  if (activePhoneTab === 'mail') renderPhoneMailTab(screen);
  else if (activePhoneTab === 'call') renderPhoneCallTab(screen);
  else if (activePhoneTab === 'msg') renderPhoneMsgTab(screen);
  else renderPhoneSettingsTab(screen);
}

export function setPhoneEnabled(flag) {
  const next = phoneStore.setEnabled(flag);
  if (next.enabled === false) {
    closePhonePanel();
    hidePhoneToast();
  } else {
    renderPhoneHeaderState();
  }
  syncMenuPhoneButtons();
  notifyToggleChanged(next);
  return next.enabled !== false;
}

export function isPhoneEnabled() {
  return phoneStore.isEnabled();
}

export function openPhonePanel(initialTab = 'mail', forceEnable = false) {
  if (forceEnable && !phoneStore.isEnabled()) {
    setPhoneEnabled(true);
  }
  if (!phoneStore.isEnabled()) return false;
  if (typeof document !== 'undefined') {
    phoneStore.syncStoryContext(readDomStoryContext());
  }
  const panel = ensurePhonePanel();
  if (!panel) return false;
  panel.hidden = false;
  panel.classList.add('is-open');
  renderPhoneHeaderState();
  switchPhoneTab(initialTab);
  return true;
}

export function closePhonePanel() {
  const panel = document.getElementById('sgPhonePanel');
  if (!panel) return;
  panel.classList.remove('is-open');
  panel.hidden = true;
}

export function togglePhonePanel(tab = 'mail') {
  if (!phoneStore.isEnabled()) return false;
  const panel = document.getElementById('sgPhonePanel');
  if (panel && panel.classList.contains('is-open')) {
    closePhonePanel();
    return false;
  }
  return openPhonePanel(tab);
}

export function triggerPhoneCall(caller, prompt, alsoToast = true) {
  if (!phoneStore.isEnabled()) return null;
  const current = phoneStore.read();
  const resolvedCaller = String(caller || current.storyContext?.mainCharName || 'Claude娘').trim();
  const resolvedPrompt = String(prompt || buildDialGreeting(resolvedCaller, current.storyContext));
  const st = phoneStore.triggerIncomingCall(resolvedCaller, resolvedPrompt);
  playSyntheticRingtone(st.ringtone);
  const panel = document.getElementById('sgPhonePanel');
  if (panel && panel.classList.contains('is-open')) {
    renderPhoneHeaderState();
    switchPhoneTab('call');
  } else if (alsoToast) {
    showPhoneToast(`📞 來電中：${st.callState.caller}`, '點擊接聽或掛斷這通決定後續反應的電話', 'call');
  }
  return st;
}

export function dialPartner(name) {
  if (!phoneStore.isEnabled()) return false;
  if (typeof document !== 'undefined') {
    phoneStore.syncStoryContext(readDomStoryContext());
  }
  const st = phoneStore.read();
  const target = String(name || st.storyContext?.mainCharName || 'Claude娘').trim();
  openPhonePanel('call');
  triggerPhoneCall(target, buildDialGreeting(target, st.storyContext), false);
  return true;
}

export function getStatusSnapshot() {
  const st = phoneStore.read();
  const activeImpact = st.lastActionImpact && !st.lastActionImpact.consumed ? st.lastActionImpact : null;
  return {
    enabled: st.enabled !== false,
    unreadCount: phoneStore.unreadCount(st),
    lastActionSummary: activeImpact?.summary || '',
    lastActionImpact: activeImpact,
    storyContext: st.storyContext,
  };
}

function registerPhonePlugin() {
  if (typeof window === 'undefined') return;
  const reg = window.__claudePlugins || window.__claudeRuntime?.plugins;
  if (!reg || typeof reg.register !== 'function') return;
  if (typeof reg.get === 'function' && reg.get('steins-phone-trigger')) return;

  reg.register(
    {
      id: 'steins-phone-trigger',
      name: '手機動作與角色互動觸發器（故事同步・可開關）',
      description: '即時對齊目前故事主角、登場陣容、世界觀與劇情正文，將手機互動同步寫入 AI 故事。',
      builtin: true,
      hooks: {
        onPrompt(ctx) {
          if (!ctx || !Array.isArray(ctx.extraDirectives)) return;
          let slotId = 'default';
          try {
            slotId = localStorage.getItem('claude_novel_active_slot_v1') || 'default';
          } catch {}
          if (ctx.state) {
            phoneStore.syncStoryContext(buildStoryContextFromState(ctx.state, null, slotId));
          } else if (typeof document !== 'undefined') {
            phoneStore.syncStoryContext(readDomStoryContext());
          }
          const st = phoneStore.read();
          if (st.enabled === false) return;
          const dirs = buildPhoneStoryDirectives(st);
          dirs.forEach((d) => ctx.extraDirectives.push(d));
        },
        onTurn(ctx) {
          let slotId = 'default';
          try {
            slotId = localStorage.getItem('claude_novel_active_slot_v1') || 'default';
          } catch {}
          const nextCtx = ctx?.state
            ? buildStoryContextFromState(ctx.state, ctx?.reply || null, slotId)
            : readDomStoryContext();
          const updated = phoneStore.consumeTurnImpact(nextCtx);
          if (updated.enabled === false) return;

          // 每 2 回合且確實有新的劇情段落時，從本局真實登場陣容寄出一則緊扣當下劇情的簡訊
          const excerpt = nextCtx.lastSceneExcerpt || '';
          const shouldPushTurnMail =
            updated.turnCounter > 0
            && updated.turnCounter % 2 === 0
            && Boolean(excerpt)
            && excerpt !== updated.lastPushedExcerpt;

          if (shouldPushTurnMail) {
            const cast = nextCtx.activeCast.length ? nextCtx.activeCast : [nextCtx.mainCharName];
            const extras = cast.slice(1);
            const sender = extras.length
              ? extras[updated.turnCounter % extras.length]
              : cast[0];
            const mail = buildStorySyncedMail(nextCtx, sender, updated.turnCounter);
            if (!updated.mails.some((m) => m.id === mail.id)) {
              phoneStore.pushIncomingMail(mail);
              phoneStore.patch((s) => {
                s.lastPushedExcerpt = excerpt;
                return s;
              });
              renderPhoneHeaderState();
              showPhoneToast(`📩 ${sender} 傳來新簡訊`, '按 P 鍵查看與剛剛劇情同步的對話', 'mail');
            }
          } else {
            renderPhoneHeaderState();
          }

          const panel = document.getElementById('sgPhonePanel');
          if (panel && panel.classList.contains('is-open')) {
            switchPhoneTab(activePhoneTab);
          }
        },
      },
    },
    { silent: true },
  );
}

function installStoryAndCastListeners() {
  if (typeof window === 'undefined' || document.documentElement.dataset.sgCastBound === '1') return;
  document.documentElement.dataset.sgCastBound = '1';

  const refreshOpenPhone = () => {
    const panel = document.getElementById('sgPhonePanel');
    if (panel && panel.classList.contains('is-open')) {
      renderPhoneHeaderState();
      switchPhoneTab(activePhoneTab);
    }
  };

  window.addEventListener('multi-char:cast-changed', (e) => {
    const domCtx = readDomStoryContext();
    const st = phoneStore.syncStoryContext(domCtx);
    if (!phoneStore.isEnabled()) return;

    const newName = String(e?.detail?.newlyAddedName || '').trim();
    const canonical = normalizeHeroineCanonicalName(newName);
    const tplMail = AI_GIRL_TRIGGER_POOL[newName] || AI_GIRL_TRIGGER_POOL[canonical];
    if (newName && tplMail && st.mails.every((m) => m.id !== tplMail.id)) {
      const cloned = cloneMail(tplMail);
      cloned.sender = newName;
      if (domCtx.activeCast.length <= 1) {
        cloned.keywords = (cloned.keywords || []).map((k) => ({ ...k, followUpMail: undefined }));
      }
      phoneStore.pushIncomingMail(cloned);
      showPhoneToast(`📩 ${newName} 已加入並發來新簡訊`, '按 P 鍵打開手機回覆互動', 'mail');
    }
    refreshOpenPhone();
  });

  window.addEventListener('heroine:changed', () => {
    const domCtx = readDomStoryContext();
    phoneStore.syncStoryContext(domCtx, { resetIfChanged: true });
    selectedMailId = '';
    refreshOpenPhone();
  });
}

function syncMenuPhoneButtons() {
  if (typeof document === 'undefined') return;
  const enabled = phoneStore.isEnabled();
  const openBtn = document.getElementById('gmMenuSteinsPhoneBtn');
  if (openBtn) {
    const nextHidden = !enabled;
    if (openBtn.hidden !== nextHidden) openBtn.hidden = nextHidden;
    if (openBtn.textContent !== '📱　開啟手機 (P)') openBtn.textContent = '📱　開啟手機 (P)';
  }
  const toggleBtn = document.getElementById('gmMenuPhoneToggleBtn');
  if (toggleBtn) {
    const nextText = enabled ? '⚙️　手機功能：已開啟（點按關閉）' : '⚙️　手機功能：已關閉（點按開啟）';
    if (toggleBtn.textContent !== nextText) toggleBtn.textContent = nextText;
  }
}

function mountPhoneMenuTriggers() {
  if (typeof document === 'undefined') return;
  const menuMain = document.querySelector('#gmMenuMain .game-menu-grid') || document.getElementById('gmMenuMain');
  if (!menuMain) return;
  let inserted = false;
  if (!document.getElementById('gmMenuSteinsPhoneBtn')) {
    const btn = document.createElement('button');
    btn.id = 'gmMenuSteinsPhoneBtn';
    btn.type = 'button';
    btn.className = 'game-menu-item';
    btn.textContent = '📱　開啟手機 (P)';
    btn.onclick = () => {
      document.getElementById('gameMenuCloseBtn')?.click();
      openPhonePanel('mail');
    };
    menuMain.appendChild(btn);
    inserted = true;
  }
  if (!document.getElementById('gmMenuPhoneToggleBtn')) {
    const tBtn = document.createElement('button');
    tBtn.id = 'gmMenuPhoneToggleBtn';
    tBtn.type = 'button';
    tBtn.className = 'game-menu-item';
    tBtn.onclick = () => {
      setPhoneEnabled(!phoneStore.isEnabled());
    };
    menuMain.appendChild(tBtn);
    inserted = true;
  }
  if (inserted) syncMenuPhoneButtons();
}

function installPhoneKeys() {
  if (typeof window === 'undefined' || document.documentElement.dataset.sgPhoneKeysBound === '1') return;
  document.documentElement.dataset.sgPhoneKeysBound = '1';
  window.addEventListener(
    'keydown',
    (e) => {
      const panel = document.getElementById('sgPhonePanel');
      if (panel && panel.classList.contains('is-open')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          closePhonePanel();
          return;
        }
        const tag = String(e.target?.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
          e.stopPropagation();
          return;
        }
        if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closePhonePanel();
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation();
        return;
      }

      if (!phoneStore.isEnabled()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = String(e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const tab = document.getElementById('tab-story');
      if (!tab || tab.hidden || !tab.classList.contains('active')) return;
      if (document.querySelector('#gameMenu:not([hidden]), #storyExitScreen:not([hidden]), #mcStudioModal:not([hidden]), #pcDeviceModal:not([hidden]), #vnShortcutsModal:not([hidden])')) return;

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        openPhonePanel('mail');
      }
    },
    true,
  );
}

function initPhoneSystem() {
  if (typeof document === 'undefined') return;
  phoneStore.syncStoryContext(readDomStoryContext());
  registerPhonePlugin();
  mountPhoneMenuTriggers();
  installPhoneKeys();
  installStoryAndCastListeners();
  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => {
      registerPhonePlugin();
      mountPhoneMenuTriggers();
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPhoneSystem, { once: true });
  } else {
    initPhoneSystem();
  }
}

const phoneApi = {
  open: openPhonePanel,
  close: closePhonePanel,
  toggle: togglePhonePanel,
  isEnabled: isPhoneEnabled,
  setEnabled: setPhoneEnabled,
  triggerCall: triggerPhoneCall,
  dialPartner,
  playRingtone: playSyntheticRingtone,
  getStatusSnapshot,
  syncFromDom: () => phoneStore.syncStoryContext(readDomStoryContext()),
  store: phoneStore,
};

if (typeof window !== 'undefined') {
  window.__steinsPhone = phoneApi;
  window.__gamePhone = phoneApi;
}
