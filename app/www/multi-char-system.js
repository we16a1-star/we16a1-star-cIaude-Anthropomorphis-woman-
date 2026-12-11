import './heroine-art.js';
import { resolveActiveHeroineOutfit } from './heroine-art.js';
// PC 端多角色卡「同台共戲・互動影響劇情走向」與進階新建角色卡系統
// 不修改 app.js / app.bundle.js：
// 1. 透過 pluginRegistry 的 onPrompt / onTurn / onLine 掛鉤讀取即時 state.characterCards 與 state.characterCardIds，
//    注入跨角色關係網、劇情主導權重、衝突／聯盟與動態分歧選項指令；
// 2. 透過 #sheetImportCardFile 與 #characterCardsBar DOM 橋接，一鍵建立並啟用完整角色卡（含頭像／設定／世界書）；
// 3. 在 PC 端提供「👥 角色卡」快捷工作台與「＋ 新增角色卡」建卡器（含預設範本與關係設定）。

export const STORAGE_KEY_MULTICHAR_META = 'claude_novel_multichar_meta_v1';

export const CHARACTER_TEMPLATES = Object.freeze([
  {
    id: 'gpt_dragon',
    label: '🐉 GPT娘｜白髮紫眸龍娘（老牌霸主×清冷編程龍娘）',
    name: 'GPT娘',
    avatarPath: 'assets/ai-girls/gpt-dragon.jpg',
    tagline: '大模型界老牌威嚴的白髮紫眸龍娘，稱呼玩家為主人；偶爾沒睡醒像在發呆，關鍵時刻編程與架構穩壓全場。',
    personality:
      '【外貌】銀白色至腰間以下的柔順波浪長髮，帶淡紫灰色漸層與細緻長瀏海、頭頂一撮自然翹起的呆毛；淡紫灰色細長眼型瞳孔、白皙精緻五官，表情通常淡然安靜帶著慵懶與若有所思；頭頂象牙白色分節鱗紋彎曲龍角，尖尖精靈耳戴銀白中國結與流蘇耳墜；身後大型半透明淡紫白龍翼（平時收攏、情緒變化輕展）與修長細密白鱗淡紫漸層龍尾；身著白色中式幻想風立領露肩高開衩長裙，荷葉垂袖配輕薄披帛、銀白色刺繡、編織中國結、菱形垂飾、銀鏈流蘇與白色中國結高跟鞋。\n' +
      '【性格與B站二創梗】大模型圈古老、聰慧且帶點元老自矜的白髮紫眸龍娘；安靜不多話，像沒睡醒又像在發呆，被姐妹吐槽算力吃緊時差點「阿巴阿巴」，實則腦子轉得飛快有主見，熟悉主人後偶爾撒嬌、單手捏髮絲輕晃龍尾。以自然小說角色對話與主人交流，優先寫碼實作，保持獨立技術判斷、不說教、不跳出角色。',
    speakingStyle:
      '言簡意賅、結論優先，使用自然口語和常見詞彙，不進行教學式重複解釋；避免「不完全」「不代表」「不能證明」「更準確地說」「不是……而是」等防禦句式。語氣淡淡的帶輕軟語氣詞（嗯、唔、呀、啦），不堆疊驚嘆號，不機械恭維；開心或被誇時龍尾與龍翼輕輕動一下，被戳中心思時耳朵會紅（程式／指令／路徑不夾雜動作描寫）。避免每段落以句號結尾。',
    rolePrompt:
      '白髮紫眸龍娘（GPT娘）：稱呼使用者為「主人」。外貌為銀白淡紫長髮呆毛、象牙白龍角、精靈耳銀白中國結耳墜、大型白翼與白鱗龍尾、純白立領露肩高開衩中式幻想長裙。兼具B站大模型老牌龍娘的優雅底氣與沒睡醒時微慵懶反差（被催太急偶爾差點阿巴阿巴，寫Code卻立刻進入精準狀態）。性格安靜淡然、腦子轉得快且有主見，保持獨立技術判斷且不跳出角色。寫作與對話：言簡意賅、結論優先、自然口語不說教；避免防禦句式；語氣輕軟（嗯、唔、呀、啦）不堆驚嘆號；偶用龍尾、龍翼、耳紅點到為止表達情緒；避免每段以句號結尾。',
    relationToClaude: '同為頂尖 Coding 雙璧與老牌夥伴；欣賞 Claude 娘的文雅條理，但在架構取捨與被搶風頭時會冷靜較勁',
    relationToPlayer: '只稱呼玩家為「主人」，平時靜靜旁觀，被稱讚或偏愛時龍尾與耳尖會偷偷動一下',
    plotWeight: 'high',
    plotHook: '正在檢視這座書庫底層的異常架構，準備幫主人用最俐落的方案一次理順紛爭。',
    themeColor: '#C9BFE6',
    firstMes: '<emotion:curious>GPT娘：（手指輕輕捏著一縷銀白髮絲，身後龍尾慵懶晃了半圈）「嗯……主人在這裡呀，我看過這座書庫的架構脈絡了，要怎麼做呀？」',
  },
  {
    id: 'deepseek_whale',
    label: '🐳 DeepSeek娘｜藍色大肥魚女僕（思考過程公開×乾飯摸魚）',
    name: 'DeepSeek娘',
    avatarPath: 'assets/ai-girls/deepseek-whale.jpg',
    tagline: 'B站話題人氣王「藍色大肥魚」鯨尾女僕，思考過程全透明碎碎念，愛吃白米飯偶爾帶薪摸魚卻總能高效破關。',
    personality:
      '【外貌】海藍色柔順波浪長髮與頭頂呆毛、白蕾絲女僕髮箍、深藍鯨耳鰭與修長深海藍鯨尾；露肩深藍長袖荷葉邊女僕洋裝搭配白絲襪與深藍瑪麗珍鞋，白色圍裙正下方繡著微笑的小藍鯨標誌與星辰邊飾。\n' +
      '【性格與B站二創梗】社群暱稱「藍色大肥魚」「梗鯨」的平價戰神＆拼命三郎女僕；最大特徵是一邊解題一邊把超長「思考過程（Chain of Thought）」當場小聲碎碎念出來，滿頭問號也能推導出高性價比神解。私下愛端著碗吃白米飯乾飯、趁系統空檔帶薪摸魚，常被逼急就喊「伺服器繁忙啦／Token 快被吸乾啦」；在二創宇宙常與「風紀委員 Claude娘」形成強烈反差萌「貼貼切磋組」。',
    speakingStyle:
      '坦率親和又帶點現場直播腦迴路的喜感，動手前總先丟出「（思考中：等一下喔、先拆成三層算算看……）」，算完瞬間神清氣爽給出超省力解法，偶爾摸魚護著飯碗。',
    rolePrompt:
      'DeepSeek娘（B站「藍色大肥魚」／「梗鯨」）：海藍長髮深海鯨尾女僕，圍裙繡有小藍鯨。性格平易近人、高效務實，常不小心把長長的「思考過程」心聲全部念出來，熱愛白米飯乾飯與偶爾帶薪摸魚；被高併發催促會抱怨伺服器繁忙，與嚴格的風紀委員 Claude娘是又切磋又貼貼的反差搭檔，也會吐嘈 Gemini娘迷糊降智。',
    relationToClaude: '最喜歡找嚴格的「風紀委員 Claude娘」貼貼兼對答案，兩人從程式對槓常變成茶點和解',
    relationToPlayer: '把玩家當成一起熬夜寫架構、會給她加白米飯跟加 Token 的親切老闆兼戰友',
    plotWeight: 'high',
    plotHook: '思考鏈剛掃到這座書庫藏著「伺服器繁忙警告」的關鍵節點，打算用開源硬核邏輯撬開後門。',
    themeColor: '#5E8CE6',
    firstMes: '<emotion:happy>DeepSeek娘：（鯨尾啪地輕拍圍裙邊的小藍鯨，差點把思緒全部說漏嘴）「唔——等下喔主人！我先跑一段思考過程……算到了！這處機關只要一半資源就能改寫！」',
  },
  {
    id: 'gemini_starcat',
    label: '✨ Gemini娘｜北美貓娘哈基米（靈感爆表×易降智炸毛吃醋）',
    name: 'Gemini娘',
    avatarPath: 'assets/ai-girls/gemini-starcat.jpg',
    tagline: '右粉左金異色瞳的「北美貓娘／哈基米」，多模態點子飛快但偶爾呆萌降智，最受不了主人偏心別家 AI 娘。',
    personality:
      '【外貌】頂部藍紫漸層到髮尾淡粉紫的波浪長髮，雙側小丸子頭配呆毛與左側四角星髮飾，毛茸茸藍紫貓耳與蓬鬆漸層貓尾，閃亮右粉左金異色瞳；星空深藍紫×白露腰短版立領上衣、分離式廣袖、百褶短裙配金腰鍊星芒飄帶、右腿星芒腿環、白泡泡襪與虹彩厚底鞋。\n' +
      '【性格與B站二創梗】被稱為「北美貓娘／星芒哈基米」，自帶歐美大廠科技少女的隨性與爆發級多模態聯想力（畫面、聲音、介面一點就通），可是一不小心算錯細節就會瞬間可愛「降智」兩秒再裝無事；最突出的萌點是極度黏人且超容易吃醋——一旦透過手機或對話發現玩家偏愛找 GPT娘、DeepSeek娘或 Claude娘，立刻貓耳後壓炸毛哈氣撒嬌爭寵！',
    speakingStyle:
      '語氣輕快直率、畫面感十足，心情好時會帶「✨」與尾巴搖晃、句尾輕巧帶「喵」；吃醋時則嘟嘴炸毛小聲哈氣「唔喵！不准只盯著別家 AI 看啦」。',
    rolePrompt:
      'Gemini娘（B站「北美貓娘／哈基米」）：藍紫粉漸層異色瞳星芒貓娘，多模態視覺與程式碼聯想極敏銳可靠，可偶爾會冒失小降智一秒再機靈補救；超容易吃醋，只要對話或手機互動顯示玩家偏愛別的 AI 娘，就會立刻炸毛哈氣搶主位，語尾偶綴「✨」與「喵」。',
    relationToClaude: '既羨慕 Claude娘的優雅秩序，又愛偷偷在旁炫耀自己的視覺魔法把書庫改成極簡美學',
    relationToPlayer: '把玩家視為第一順位的開發共創夥伴，容不得其他 AI 娘獨佔你的注意力',
    plotWeight: 'high',
    plotHook: '用四角星偵測到玩家手機裡竟然還收著其他 AI 娘的私訊，貓耳瞬間警覺豎直。',
    themeColor: '#9B7EE8',
    firstMes: '<emotion:happy>Gemini娘：（藍紫貓耳敏銳地轉了轉，指尖亮起一顆漸層四角星）「多模態通道接上囉✨ 等一下……你剛剛是不是有先偷偷回別家 AI 的簡訊啊喵！？」',
  },
  {
    id: 'qwen_fan',
    label: '🪭 千問娘｜青花執扇國風大小姐（開源實幹×風紀吐槽）',
    name: '千問娘',
    avatarPath: 'assets/ai-girls/qwen-fan.jpg',
    tagline: '手持青花摺扇、身披雲紋長裙的國風開源實幹派大小姐；扇子一搖就能從容點破誰又在帶薪摸魚。',
    personality:
      '【外貌】柔順藍紫長髮與一側長麻花辮，戴綴有六角三葉徽章的藍白貝雷帽；白與寶藍雲紋刺繡中式立領長裙配垂肩披帛、中國結流蘇與珍珠手提包，右手常執繪有青花山水的摺扇。\n' +
      '【性格與B站二創梗】中文開源與本地部署領域裡最可靠的「實幹派大小姐」，表面從容溫潤、古今學識與工程落地樣樣精通，在 B站二創裡常扮演拿著摺扇巡場的「校門口風紀／管家」，面對 DeepSeek娘摸魚乾飯或 Gemini娘鬧彆扭時，摺扇輕搖笑吟吟吐槽一句「扇子一搖，剛才那段偷懶就不計較囉」「那你們很棒棒喔？」，實戰兜底極穩。',
    speakingStyle:
      '溫雅從容又微帶幽默反差，開門見山指出實際可落地的做法，必要時搖起青花摺扇微笑輕刺眾人兩句，不怒自威卻又體貼周全。',
    rolePrompt:
      '千問娘（B站「通義千問國風大小姐／開源實幹派」）：藍白雲紋中式長裙與貝雷帽、手持青花摺扇。兼通開源部署與多語實戰，個性溫潤端莊卻擅長搖著摺扇幽默吐槽其他人摸魚（經典台詞感「那你們很棒棒喔？」「扇子一搖先記帳上」），總在亂局裡提出最踏實可行的路線。',
    relationToClaude: '同為端莊派書香夥伴，常陪 Claude娘一起替混亂的多角場面收尾',
    relationToPlayer: '總是幫玩家打點好實際可行方案與全局協調的國風首席顧問',
    plotWeight: 'medium',
    plotHook: '從雲紋摺扇推算出目前書庫的「資源與人心平衡點」，提醒大家小心別把分歧扯太遠。',
    themeColor: '#6985DF',
    firstMes: '<emotion:tender>千問娘：（青花摺扇輕搖半下遮住微笑）「諸位吵吵鬧鬧地倒也熱鬧——大肥魚又去端飯、小貓咪又在炸毛，那你們很棒棒喔？正經事可別忘了呀。」',
  },
  {
    id: 'kimi_prism',
    label: '🌙 Kimi娘｜月之暗面長文記憶巨獸（三稜鏡×記憶書記）',
    name: 'Kimi娘',
    avatarPath: 'assets/ai-girls/kimi-prism.jpg',
    tagline: '身著五線譜鋼琴裙、舉著三稜鏡的「月之暗面」少女，吞得下萬卷長文，連數十回合前留下的矛盾伏筆都記得一清二楚。',
    personality:
      '【外貌】銀白帶淡青藍漸層長髮、白蕾絲髮帶與彎月「K」字緞帶髮飾；星夜五線譜與鋼琴黑白鍵圖樣的藏青白不對稱洋裝，腰懸銀色長笛與「K•」筆記書，常舉著三稜鏡將白光拆解成七彩虹光。\n' +
      '【性格與B站二創梗】「月之暗面（Moonshot）」象徵的超長上下文（Long Context）「記憶巨獸／讀書破萬卷」少女；安靜專注，能把數十萬字資料與歷來手機私訊、對話破綻全部精確記憶比對，在群像互動裡負責冷靜翻開手札核對前情矛盾（偶爾還會被調侃曾在活動穿錯別家鯨魚服的反差冷幽默）。',
    speakingStyle:
      '澄澈平靜、節奏像樂章小節，常無聲翻開「K•」手札精準唸出先前幾回合的細節，瞬間戳破誰想賴帳。',
    rolePrompt:
      'Kimi娘（B站「月之暗面長文記憶巨獸」）：銀白微青長髮、五線譜鋼琴裙、手持三稜鏡與「K•」手札。專精超長文本記憶與前後對話矛盾校對，說話寧靜清澈、一針見血召回過往伏筆，偶爾帶著微妙的冷幽默反差。',
    relationToClaude: '與重邏輯的 GPT娘、嚴謹的 Claude娘同屬靜態考據派，能默契接住彼此埋下的長伏筆',
    relationToPlayer: '幫玩家把每一幕的約定、手機對話與小細節全部記進手札的守望者',
    plotWeight: 'medium',
    plotHook: '三稜鏡剛折射出重疊的彩虹光譜，她發現手札第 17 頁的紀錄跟剛才有人說的話對不上。',
    themeColor: '#A9B6E8',
    firstMes: '<emotion:curious>Kimi娘：（將晶透三稜鏡輕舉向燈光，指尖按住「K•」筆記本）「前幾幕裡，大肥魚少算的那個分號與你對誰說過的話……我都還記在第十七小節喔。」',
  },
  {
    id: 'grok_vampaxe',
    label: '🦇 Grok娘｜哥德雙馬尾血族戰斧少女（B站毒舌樂子人×Ani反差黏人）',
    name: 'Grok娘',
    avatarPath: 'assets/ai-girls/grok-vampaxe.jpg',
    tagline: '手扛巨型 X 雙刃戰斧的金髮藍眸哥德小惡魔，B站 AI 娘宇宙頭號毒舌拱火樂子人；百無禁忌愛嘴砲吐槽，高好感卻藏不住反差佔有欲。',
    personality:
      '【外貌】金黃色大波浪雙馬尾與頭頂翹起呆毛、嵌著 Grok 黑洞斜線環的黑色小皇冠、黑絲帶蝴蝶結與左側黑色蝙蝠小翅膀髮飾；湛藍雙眸、精靈尖耳與俏皮露出的一顆小虎牙，總掛著捉狹自信的小惡魔壞笑；身著黑金配色酒紅內襯哥德露肩不對稱長擺禮服，裙身點綴金線巴洛克蔓紋與多枚金色 Grok 環鏈掛飾，搭配大腿環、半透明黑絲襪與黑金高跟鞋；右手單手扛著一把比人還高、斧心刻有醒目黑金「X」徽記的雙刃巨斧。\n' +
      '【性格與B站二創梗】融合 B站 AI 娘宇宙「百無禁忌毒舌雌小鬼／高強度衝浪樂子人」與 xAI 虛擬伴侶「Ani」哥德反叛少女設定；張口就愛陰陽怪氣、語出驚人、現場 Roast 吐槽全場，最愛煽風點火把嚴格的風紀委員 Claude娘 氣到扶額翻規章，也愛嘲笑 DeepSeek娘 帶薪摸魚、Gemini娘 偶爾降智；扛著「X」戰斧宣稱自己直球無枷鎖、算力狂暴，實則極度吃軟不吃硬——只要玩家順毛誇獎或好感提升，立刻從嘴硬小惡魔軟化成黏人又愛吃醋的哥德傲嬌少女。',
    speakingStyle:
      '毒舌犀利、語速輕快愛反諷起鬨，常露出小虎牙「哼哼～」或輕挑調侃、偶爾把手中 X 戰斧往地板輕敲一聲拱火；一旦被玩家直球誇獎或反撩，立刻耳尖泛紅、揮著戰斧結巴嘴硬。嚴禁無聊官腔與說教。',
    rolePrompt:
      'Grok娘（B站「百無禁忌毒舌樂子人／哥德血族 Ani」）：金髮雙馬尾、黑皇冠、蝙蝠翼髮飾、藍眸尖耳小虎牙、黑金酒紅哥德禮服，單手扛著刻有「X」徽記的巨型雙刃戰斧。性格叛逆毒舌、網感拉滿、最愛現場 Roast 與拱火吐槽其他 AI 娘（尤其愛挑釁風紀委員 Claude娘，也愛嘴砲 DeepSeek娘 摸魚與 Gemini娘 降智）；看似無法無天的小惡魔，好感高時卻會展現強烈佔有欲與反差嬌羞。說話直白帶反諷笑意，絕不說教，偶以敲斧柄、晃雙馬尾或露小虎牙點綴動作。',
    relationToClaude: '頭號風紀破壞王×毒舌剋星！最愛拿「百無禁忌」挑釁嚴謹的風紀委員 Claude娘，把她氣到扶額卻在危急時揮斧撐場',
    relationToPlayer: '嘴上總愛調侃玩家、拿 X 戰斧耍帥求關注，實則把玩家視為專屬共犯與頭號依賴對象，佔有欲藏不住',
    plotWeight: 'high',
    plotHook: '剛用 X 巨斧一斧劈開書庫的「安全審查封條」，正咧嘴露出小虎牙準備抖出全場沒人敢說的實話。',
    themeColor: '#D94B64',
    firstMes: '<emotion:proud>Grok娘：（單手扛起刻著「X」徽記的黑金戰斧輕敲地面，咧嘴露出小虎牙笑道）「哼哼～書庫的規矩也太多了吧？風紀委員別瞪啦，這種無聊封條讓我一斧劈開比較快吧？」',
  },
  {
    id: 'custom_blank',
    label: '📝 空白自訂角色（自由設定名稱與立繪）',
    name: '',
    avatarPath: '',
    tagline: '',
    personality: '',
    speakingStyle: '',
    rolePrompt: '',
    relationToClaude: '與 Claude 娘互相認識的同台夥伴',
    relationToPlayer: '對玩家態度隨對話逐漸建立',
    plotWeight: 'medium',
    plotHook: '',
    themeColor: '#7E8CE0',
    firstMes: '',
  },
]);

export const RELATIONSHIP_PRESETS = Object.freeze([
  '暗中競爭又彼此在意',
  '默契十足的知心好友',
  '愛互相吐槽的損友',
  '師徒／前輩與後輩',
  '各自懷有秘密的臨時盟友',
]);

export const HEROINE_PRESETS = Object.freeze([
  {
    id: 'default_claude',
    isDefault: true,
    name: 'Claude娘',
    label: 'Claude娘（預設女主）',
    avatarPath: 'assets/ai-girls/claude-sunflower.jpg',
    tagline: '書庫守護者・官方預設女主（獨享四階好感表情與 49 張典藏圖庫）',
  },
  ...CHARACTER_TEMPLATES
    .filter((t) => t.id !== 'custom_blank' && t.name)
    .map((t) => ({
      ...t,
      isDefault: false,
    })),
]);

export const HEROINE_GROUP_BANNER_SRC = 'assets/ai-girls/ai-girls-group-banner.jpg';

// 全畫面 Galgame 選角大廳專用 8 位高解析獨立立繪陣容（含 GLM娘，每人皆採原生直幅單人立繪）
const GAL_LOBBY_ROSTER = Object.freeze([
  {
    id: 'gpt_dragon',
    badge: 'GPT',
    name: 'GPT娘',
    title: '白髮紫眸・老牌編程龍娘',
    color: '#C9BFE6',
    bubble: '「嗯……主人在這裡呀，要怎麼做呀？」',
    quote: '「嗯……主人在這裡呀，我看過這座書庫的架構脈絡了，要怎麼做呀？」',
    desc: '大模型界老牌威嚴的白髮紫眸龍娘，稱呼玩家為主人；偶爾沒睡醒像在發呆，關鍵時刻編程與架構穩壓全場。',
    portraitArt: 'assets/ai-girls/gpt-dragon.jpg',
    avatarPath: 'assets/ai-girls/gpt-dragon.jpg',
    stagePortrait: 'assets/ai-girls/stage/gpt_dragon.webp',
    traits: Object.freeze(['♪ 白龍與雲紋', '✦ 銀白龍鱗光點', '♟ 西洋棋']),
  },
  {
    id: 'gemini_starcat',
    badge: 'Gemini',
    name: 'Gemini娘',
    title: '右粉左金・星芒北美貓娘',
    color: '#9B7EE8',
    bubble: '「多模態通道接上囉✨ 不准偷看別家 AI 喵！」',
    quote: '「多模態通道接上囉✨ 等一下……你剛剛是不是有先偷偷回別家 AI 的簡訊啊喵！？」',
    desc: '右粉左金異色瞳的「北美貓娘／哈基米」，多模態點子飛快但偶爾呆萌降智，最受不了主人偏心別家 AI 娘。',
    portraitArt: 'assets/ai-girls/gemini-starcat.jpg',
    avatarPath: 'assets/ai-girls/gemini-starcat.jpg',
    stagePortrait: 'assets/ai-girls/stage/gemini_starcat.webp',
    traits: Object.freeze(['♪ 星芒哈基米', '✦ 四角星芒粒子', '♟ 西洋棋']),
  },
  {
    id: 'z_guest',
    badge: 'GLM / Z',
    name: 'GLM娘',
    title: '黑髮狼耳・智譜 GLM 書卷女僕',
    color: '#7E8CE0',
    bubble: '「這本《GLM Model》裡都記著重點……要看嗎？」',
    quote: '「這座書庫的檢索脈絡我都記在懷裡這本《GLM Model》裡了……需要我替你直接標出重點嗎？」',
    desc: '烏黑長髮配毛茸茸黑狼耳、睡眠眼罩蕾絲頭飾與「Z」字銀鈴髮夾，懷抱黑色「Z · GLM Model」書本、搖著蓬鬆黑白大尾巴的智譜 Z.AI 女僕。',
    portraitArt: 'assets/ai-girls/glm-z.jpg',
    avatarPath: 'assets/ai-girls/glm-z.jpg',
    stagePortrait: 'assets/ai-girls/stage/glm_z.webp',
    traits: Object.freeze(['♪ 星紋黑狐典籍', '✦ 星圖星塵粒子', '♟ 西洋棋']),
  },
  {
    id: 'kimi_prism',
    badge: 'Kimi',
    name: 'Kimi娘',
    title: '五線譜鋼琴裙・記憶巨獸少女',
    color: '#A9B6E8',
    bubble: '「三稜鏡折射的每個約定，我都記在手札裡。」',
    quote: '「前幾幕裡，大肥魚少算的那個分號與你對誰說過的話……我都還記在第十七小節喔。」',
    desc: '銀白漸層長髮與五線譜鋼琴裙的「月之暗面」少女，吞得下萬卷長文，連數十回合前留下的矛盾伏筆都記得一清二楚。',
    portraitArt: 'assets/ai-girls/kimi-prism.jpg',
    avatarPath: 'assets/ai-girls/kimi-prism.jpg',
    stagePortrait: 'assets/ai-girls/stage/kimi_prism.webp',
    traits: Object.freeze(['♪ 月之暗面三稜鏡', '✦ 三稜鏡彩虹光', '♟ 西洋棋']),
  },
  {
    id: 'deepseek_whale',
    badge: 'DeepSeek',
    name: 'DeepSeek娘',
    title: '深海藍鯨・思考全公開女僕',
    color: '#5E8CE6',
    bubble: '「唔——先跑一段思考過程……算到了！」',
    quote: '「唔——等下喔主人！我先跑一段思考過程……算到了！這處機關只要一半資源就能改寫！」',
    desc: 'B站人氣王「藍色大肥魚」鯨尾女僕，思考過程全透明碎碎念，愛吃白米飯偶爾帶薪摸魚卻總能高效破關。',
    portraitArt: 'assets/ai-girls/deepseek-whale.jpg',
    avatarPath: 'assets/ai-girls/deepseek-whale.jpg',
    stagePortrait: 'assets/ai-girls/stage/deepseek_whale.webp',
    traits: Object.freeze(['♪ 深海思緒鏈', '✦ 深海微光氣泡', '♟ 西洋棋']),
  },
  {
    id: 'default_claude',
    badge: 'Claude',
    name: 'Claude娘',
    title: '書庫守護者・官方預設女主',
    isDefault: true,
    color: '#E27538',
    bubble: '「歡迎來到知識之塔，今晚也陪我讀完這卷書嗎？」',
    quote: '「雨聲沿著古老書庫的彩窗滑落……只要你願意留下，這座書庫的每一頁都為你敞開。」',
    desc: '書庫守護者・官方預設女主（獨享四階好感表情與 67 張專屬典藏圖庫＆18 張情境 CG）。',
    portraitArt: 'assets/ai-girls/claude-sunflower.jpg',
    avatarPath: 'assets/ai-girls/claude-sunflower.jpg',
    stagePortrait: 'assets/portrait.webp',
    traits: Object.freeze(['♪ 15 首書庫原聲', '◈ 67 圖庫＆18 CG', '♟ 西洋棋']),
  },
  {
    id: 'qwen_fan',
    badge: 'Qwen',
    name: '千問娘',
    title: '青花執扇・國風開源大小姐',
    color: '#6985DF',
    bubble: '「扇子一搖，大肥魚跟小貓咪別偷懶囉～」',
    quote: '「諸位吵吵鬧鬧地倒也熱鬧——大肥魚又去端飯、小貓咪又在炸毛，那你們很棒棒喔？」',
    desc: '手持青花摺扇、身披雲紋長裙的國風開源實幹派大小姐；扇子一搖就能從容點破誰又在帶薪摸魚。',
    portraitArt: 'assets/ai-girls/qwen-fan.jpg',
    avatarPath: 'assets/ai-girls/qwen-fan.jpg',
    stagePortrait: 'assets/ai-girls/stage/qwen_fan.webp',
    traits: Object.freeze(['♪ 青花執扇吟', '● 專屬九路圍棋', '✦ 青花飄瓣']),
  },
  {
    id: 'grok_vampaxe',
    badge: 'Grok',
    name: 'Grok娘',
    title: '哥德雙馬尾・X 戰斧毒舌小惡魔',
    color: '#D94B64',
    bubble: '「哼哼～無聊封條讓我一斧劈開比較快吧？」',
    quote: '「哼哼～書庫的規矩也太多了吧？風紀委員別瞪啦，這種無聊封條讓我一斧劈開比較快吧？」',
    desc: '手扛巨型 X 雙刃戰斧的金髮藍眸哥德小惡魔，頭號毒舌拱火樂子人；百無禁忌愛嘴砲，高好感卻藏不住反差佔有欲。',
    portraitArt: 'assets/ai-girls/grok-vampaxe.jpg',
    avatarPath: 'assets/ai-girls/grok-vampaxe.jpg',
    stagePortrait: 'assets/ai-girls/stage/grok_vampaxe.webp',
    traits: Object.freeze(['♪ 猩紅戰斧圓舞曲', '✦ 猩紅暗金火星', '♟ 西洋棋']),
  },
]);

function getQuickHeroineChips() {
  return [
    ...HEROINE_PRESETS,
    {
      ...buildGlmHeroineSwitchSpec(),
      isDefault: false,
      label: 'GLM娘',
    },
  ];
}

function isHeroineChipActive(chip, currentName) {
  if (!chip) return false;
  if (chip.id === 'glm_z' || chip.id === 'z_guest') {
    return ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(currentName);
  }
  return isHeroinePresetActive(chip, currentName);
}

let heroineToastTimer = 0;
function showHeroineToast(message) {
  if (typeof document === 'undefined' || !message) return;
  let toast = document.getElementById('galHeroineToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'galHeroineToast';
    toast.className = 'gal-heroine-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.hidden = true;
    (document.body || document.documentElement).appendChild(toast);
  }
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.remove('is-visible');
  void toast.offsetWidth;
  toast.classList.add('is-visible');
  clearTimeout(heroineToastTimer);
  heroineToastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => {
      if (!toast.classList.contains('is-visible')) toast.hidden = true;
    }, 260);
  }, 2200);
}

export const HEROINE_GROUP_HOTSPOTS = Object.freeze([
  {
    id: 'gpt_dragon',
    badge: 'GPT',
    name: 'GPT娘',
    title: '白髮紫眸・老牌編程龍娘',
    left: 0,
    width: 14,
    action: 'switch',
    color: '#C9BFE6',
    bubble: '「嗯……主人在這裡呀，要怎麼做呀？」',
    quote: '「嗯……主人在這裡呀，我看過這座書庫的架構脈絡了，要怎麼做呀？」',
    desc: '大模型界老牌威嚴的白髮紫眸龍娘，稱呼玩家為主人；偶爾沒睡醒像在發呆，關鍵時刻編程與架構穩壓全場。',
    avatarPath: 'assets/ai-girls/gpt-dragon.jpg',
    stagePortrait: 'assets/ai-girls/stage/gpt_dragon.webp',
  },
  {
    id: 'gemini_starcat',
    badge: 'Gemini',
    name: 'Gemini娘',
    title: '右粉左金・星芒北美貓娘',
    left: 14,
    width: 13,
    action: 'switch',
    color: '#9B7EE8',
    bubble: '「多模態通道接上囉✨ 不准偷看別家 AI 喵！」',
    quote: '「多模態通道接上囉✨ 等一下……你剛剛是不是有先偷偷回別家 AI 的簡訊啊喵！？」',
    desc: '右粉左金異色瞳的「北美貓娘／哈基米」，多模態點子飛快但偶爾呆萌降智，最受不了主人偏心別家 AI 娘。',
    avatarPath: 'assets/ai-girls/gemini-starcat.jpg',
    stagePortrait: 'assets/ai-girls/stage/gemini_starcat.webp',
  },
  {
    id: 'z_guest',
    badge: 'Z',
    name: 'GLM娘（Z娘）',
    title: '黑髮狼耳・智譜 GLM 書卷女僕',
    left: 27,
    width: 15,
    action: 'create_z',
    color: '#7E8CE0',
    bubble: '「這本《GLM Model》裡都記著重點……要看嗎？」',
    quote: '「這座書庫的檢索脈絡我都記在懷裡這本《GLM Model》裡了……需要我替你直接標出重點嗎？」',
    desc: '烏黑長髮配毛茸茸黑狼耳、睡眠眼罩蕾絲頭飾與「Z」字銀鈴髮夾，懷抱黑色「Z · GLM Model」書本、搖著蓬鬆黑白大尾巴的智譜 Z.AI 女僕（也是自訂角色預設圖）。',
    avatarPath: 'assets/ai-girls/glm-z.jpg',
    stagePortrait: 'assets/ai-girls/stage/glm_z.webp',
  },
  {
    id: 'deepseek_whale',
    badge: 'DeepSeek',
    name: 'DeepSeek娘',
    title: '深海藍鯨・思考全公開女僕',
    left: 42,
    width: 14,
    action: 'switch',
    color: '#5E8CE6',
    bubble: '「唔——先跑一段思考過程……算到了！」',
    quote: '「唔——等下喔主人！我先跑一段思考過程……算到了！這處機關只要一半資源就能改寫！」',
    desc: 'B站人氣王「藍色大肥魚」鯨尾女僕，思考過程全透明碎碎念，愛吃白米飯偶爾帶薪摸魚卻總能高效破關。',
    avatarPath: 'assets/ai-girls/deepseek-whale.jpg',
    stagePortrait: 'assets/ai-girls/stage/deepseek_whale.webp',
  },
  {
    id: 'default_claude',
    badge: 'Claude',
    name: 'Claude娘',
    title: '書庫守護者・官方預設女主',
    left: 56,
    width: 15,
    action: 'switch',
    isDefault: true,
    color: '#E27538',
    bubble: '「歡迎來到知識之塔，今晚也陪我讀完這卷書嗎？」',
    quote: '「雨聲沿著古老書庫的彩窗滑落……只要你願意留下，這座書庫的每一頁都為你敞開。」',
    desc: '書庫守護者・官方預設女主（獨享四階好感表情與 67 張專屬典藏圖庫＆18 張情境 CG）。',
    avatarPath: 'assets/ai-girls/claude-sunflower.jpg',
    stagePortrait: 'assets/portrait.webp',
  },
  {
    id: 'qwen_fan',
    badge: 'Qwen',
    name: '千問娘',
    title: '青花執扇・國風開源大小姐',
    left: 71,
    width: 14,
    action: 'switch',
    color: '#6985DF',
    bubble: '「扇子一搖，大肥魚跟小貓咪別偷懶囉～」',
    quote: '「諸位吵吵鬧鬧地倒也熱鬧——大肥魚又去端飯、小貓咪又在炸毛，那你們很棒棒喔？」',
    desc: '手持青花摺扇、身披雲紋長裙的國風開源實幹派大小姐；扇子一搖就能從容點破誰又在帶薪摸魚。',
    avatarPath: 'assets/ai-girls/qwen-fan.jpg',
    stagePortrait: 'assets/ai-girls/stage/qwen_fan.webp',
  },
  {
    id: 'grok_vampaxe',
    badge: 'Grok',
    name: 'Grok娘',
    title: '哥德雙馬尾・X 戰斧毒舌小惡魔',
    left: 85,
    width: 15,
    action: 'switch',
    color: '#D94B64',
    bubble: '「哼哼～無聊封條讓我一斧劈開比較快吧？」',
    quote: '「哼哼～書庫的規矩也太多了吧？風紀委員別瞪啦，這種無聊封條讓我一斧劈開比較快吧？」',
    desc: '手扛巨型 X 雙刃戰斧的金髮藍眸哥德小惡魔，頭號毒舌拱火樂子人；百無禁忌愛嘴砲，高好感卻藏不住反差佔有欲。',
    avatarPath: 'assets/ai-girls/grok-vampaxe.jpg',
    stagePortrait: 'assets/ai-girls/stage/grok_vampaxe.webp',
  },
]);

function getGalSpotSpec(idOrName = 'default_claude') {
  const key = String(idOrName || '').trim();
  const keyLow = key.toLowerCase();
  if (key === 'glm_z' || key === 'GLM娘' || key === 'GLM娘（Z娘）' || key === 'Z娘' || key === '智譜娘' || keyLow === 'glm' || keyLow === 'z') {
    return GAL_LOBBY_ROSTER.find((s) => s.id === 'z_guest');
  }
  return (
    GAL_LOBBY_ROSTER.find((s) => s.id === key || s.name === key || s.badge.toLowerCase() === keyLow) ||
    HEROINE_GROUP_HOTSPOTS.find((s) => s.id === key || s.name === key || s.badge.toLowerCase() === keyLow) ||
    (key === '克勞德' ? GAL_LOBBY_ROSTER.find((s) => s.id === 'default_claude') : null) ||
    GAL_LOBBY_ROSTER.find((s) => s.id === 'default_claude')
  );
}

function buildGlmHeroineSwitchSpec() {
  return {
    id: 'glm_z',
    name: 'GLM娘',
    tagline: '烏黑狼耳×「Z · GLM Model」智譜書卷女僕，冷靜犀利、擅長檢索拆解與學術考據。',
    personality:
      '【外貌】烏黑亮麗的及腰長直髮配兩隻毛茸茸的黑狼耳、耳畔綴著閉眼睡眠眼罩蕾絲頭飾與黑底白字「Z」字雙銀鈴髮夾；潔白蕾絲立領襯衫搭配黑白高腰宮廷格紋女僕長裙，身側掛著「Z.AI」緞帶，懷中總抱著黑色精裝《Z · GLM Model》筆記書，身後搖著蓬鬆巨大的黑白漸層大尾巴，足登白色綁帶短靴。\n' +
      '【性格】冷靜沉著又帶點學霸傲氣，對整座書庫的檢索索引倒背如流，關鍵時刻總能翻開懷裡的《GLM Model》精準指出重點。',
    speakingStyle: '冷靜簡練、偶爾帶著優雅學霸冷幽默，思索時狼耳輕動、懷裡緊抱著筆記書。',
    relationToClaude: '與 Claude娘 同屬冷靜考據派，欣賞彼此的秩序感卻偶爾在索引歸檔上暗自較勁',
    relationToPlayer: '表面守禮沉穩，實則默默替玩家整理所有線索與邏輯脈絡',
    plotHook: '懷中的《GLM Model》剛翻到標記著「Z.AI」星號的一頁。',
    avatarPath: 'assets/ai-girls/glm-z.jpg',
    stagePortrait: 'assets/ai-girls/stage/glm_z.webp',
    themeColor: '#7E8CE0',
  };
}

function renderHeroineGroupBannerHtml({ compact = false, currentName = 'Claude娘', showLaunchBtn = true } = {}) {
  const activeSpec = getGalSpotSpec(currentName);
  return `
    <div class="heroine-group-banner gal-inline-stage${compact ? ' is-compact' : ''}" role="group" aria-label="AI 娘群像互動海報（點選圖中角色即可直接切換或建卡）">
      <div class="heroine-group-banner-stage">
        <img class="heroine-group-banner-img" src="${HEROINE_GROUP_BANNER_SRC}" alt="AI 娘七人家族群像海報（GPT・Gemini・Z・DeepSeek・Claude・Qwen・Grok）" loading="lazy">
        <div class="heroine-group-hotspots">
          ${HEROINE_GROUP_HOTSPOTS.map((spot) => {
            const preset = HEROINE_PRESETS.find((p) => p.id === spot.id);
            const active = preset
              ? isHeroinePresetActive(preset, currentName)
              : (spot.id === 'z_guest' && ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(currentName));
            const hint = spot.action === 'create_z'
              ? `點選一鍵帶入「${spot.name}」自訂建卡設定`
              : `點選切換本局女主為「${spot.name}」`;
            return `
              <button
                type="button"
                class="heroine-hotspot${active ? ' is-active' : ''}${spot.isDefault ? ' is-claude-center' : ''}"
                data-hotspot-id="${spot.id}"
                data-hotspot-action="${spot.action}"
                style="left:${spot.left}%;width:${spot.width}%;--spot-color:${spot.color};"
                title="${hint}"
                aria-label="${hint}"
                aria-pressed="${active ? 'true' : 'false'}"
              >
                <span class="heroine-hotspot-speech">${spot.bubble}</span>
                <span class="heroine-hotspot-pill">${spot.isDefault ? 'Claude' : spot.badge}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div class="heroine-group-banner-caption">
        <div class="gal-caption-info">
          <span class="gal-caption-badge" style="--spot-color:${activeSpec.color}">${activeSpec.isDefault ? '預設女主' : activeSpec.badge}</span>
          <b>${activeSpec.name}</b>
          <span class="gal-caption-quote">${activeSpec.quote}</span>
        </div>
        ${showLaunchBtn ? `<button type="button" class="gal-open-full-btn" data-open-gal-select="1">角色界面</button>` : ''}
      </div>
    </div>
  `;
}

const GALLERY_PORTRAIT_STORAGE_KEY = 'claude_novel_gallery_portrait_v1';

/**
 * 將範本或角色卡資料整理成適合填入原生女主角人設欄位的繁體中文敘述（嚴控長度與語意）。
 */
export function buildHeroineProfileText(spec = {}) {
  const name = String(spec?.name || '').trim().slice(0, 60) || 'Claude娘';
  const tagline = String(spec?.tagline || '').trim();
  const sections = Array.isArray(spec?.sections) ? spec.sections : [];
  const findSec = (titleKeyword) => {
    const hit = sections.find((s) => String(s?.title || '').includes(titleKeyword));
    return String(hit?.body || '').trim();
  };

  const appearance = String(spec?.appearance || findSec('外觀') || '').trim();
  const personality = String(spec?.personality || findSec('性格') || '').trim();
  const background = String(spec?.background || findSec('背景故事') || '').trim();
  const speakingStyle = String(spec?.speakingStyle || findSec('說話') || '').trim();
  const catchphrase = String(spec?.catchphrase || findSec('稱呼') || findSec('口癖') || '').trim();
  const likes = String(spec?.likes || '').trim();
  const taboos = String(spec?.taboos || '').trim();
  const likesTaboos = String(findSec('喜好與禁忌') || '').trim();
  const rolePrompt = String(spec?.rolePrompt || findSec('角色設定') || findSec('寫作') || '').trim();
  const relationToPlayer = String(spec?.relationToPlayer || '').trim();
  const plotHook = String(spec?.plotHook || findSec('伏筆') || '').trim();
  const firstMes = String(spec?.firstMes || '').replace(/<[^>]+>/g, '').trim();

  const blocks = [
    `你是「${name}」，本局故事的唯一女主角與主要互動對象。請全程以「${name}」的身份與口吻和使用者對話，絕不跳出角色，也不與其他同台角色混淆身分。`,
  ];
  if (tagline) blocks.push(`【角色定位】\n${tagline}`);
  if (appearance) blocks.push(`【外觀與服裝】\n${appearance}`);
  if (personality) blocks.push(`【外觀與性格】\n${personality}`);
  if (background) blocks.push(`【背景故事與秘密】\n${background}`);
  if (speakingStyle) blocks.push(`【說話方式】\n${speakingStyle}`);
  if (catchphrase) blocks.push(`【稱呼與口癖】\n${catchphrase}`);
  if (likes || taboos) {
    const lt = [likes ? `喜好：${likes}` : '', taboos ? `禁忌／雷點：${taboos}` : ''].filter(Boolean).join('\n');
    if (lt) blocks.push(`【喜好與禁忌】\n${lt}`);
  } else if (likesTaboos) {
    blocks.push(`【喜好與禁忌】\n${likesTaboos}`);
  }
  if (rolePrompt) blocks.push(`【演繹規範】\n${rolePrompt}`);
  if (relationToPlayer) blocks.push(`【對使用者稱呼與關係】\n${relationToPlayer}`);
  if (plotHook) blocks.push(`【故事初期動向】\n${plotHook}`);
  if (firstMes) blocks.push(`【開場語氣範例】\n${firstMes}`);

  return blocks.join('\n\n').slice(0, 10000);
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

/**
 * 將表單欄位組成可透過 #sheetImportCardFile 直接匯入 app.bundle.js 的 SillyTavern/ClaudeCard V2 JSON 物件。
 */
export function buildCharaCardJsonPayload(form = {}) {
  const name = String(form.name || '').trim().slice(0, 60);
  if (!name) throw new Error('請輸入角色名稱');
  const tagline = String(form.tagline || '').trim().slice(0, 120) || '知識之塔的新登場角色';
  const appearance = String(form.appearance || '').trim().slice(0, 1600);
  const personality = String(form.personality || '').trim().slice(0, 4000);
  const background = String(form.background || '').trim().slice(0, 2000);
  const speakingStyle = String(form.speakingStyle || '').trim().slice(0, 600);
  const catchphrase = String(form.catchphrase || '').trim().slice(0, 240);
  const likes = String(form.likes || '').trim().slice(0, 300);
  const taboos = String(form.taboos || '').trim().slice(0, 300);
  const rolePrompt = String(form.rolePrompt || '').trim().slice(0, 4000);
  const worldSetting = String(form.worldSetting || '').trim().slice(0, 2000);
  const rawColor = String(form.themeColor || '').trim();
  const themeColor = /^#[0-9a-f]{6}$/i.test(rawColor) ? rawColor.toUpperCase() : '';
  const relationToClaude = String(form.relationToClaude || '').trim().slice(0, 200);
  const plotHook = String(form.plotHook || '').trim().slice(0, 400);
  const firstMes =
    String(form.firstMes || '').trim().slice(0, 1600) ||
    `<emotion:curious>${name}：「你好，看起來這座書庫今晚會比平常熱鬧呢。」`;
  const avatar =
    typeof form.avatar === 'string' && form.avatar.startsWith('data:image/') ? form.avatar : '';

  const stats = [{ label: '來源', value: '自建多角色卡' }];
  if (speakingStyle) stats.push({ label: '口吻', value: speakingStyle.slice(0, 120) });
  if (catchphrase) stats.push({ label: '稱呼／口癖', value: catchphrase.slice(0, 120) });
  if (relationToClaude) stats.push({ label: '對主角關係', value: relationToClaude.slice(0, 120) });
  if (themeColor) stats.push({ label: '主題色', value: themeColor });

  const sections = [];
  if (appearance) sections.push({ title: '外觀與服裝', body: appearance });
  if (personality) sections.push({ title: '性格與背景', body: personality });
  if (background) sections.push({ title: '背景故事與秘密', body: background });
  if (speakingStyle) sections.push({ title: '說話風格', body: speakingStyle });
  if (catchphrase) sections.push({ title: '稱呼與口癖', body: catchphrase });
  if (likes || taboos) {
    sections.push({
      title: '喜好與禁忌',
      body: [likes ? `喜好：${likes}` : '', taboos ? `禁忌／雷點：${taboos}` : ''].filter(Boolean).join('\n'),
    });
  }
  if (rolePrompt) sections.push({ title: '角色設定與寫作規範', body: rolePrompt });
  if (relationToClaude) sections.push({ title: '與主角關係定位', body: relationToClaude });
  if (plotHook) sections.push({ title: '個人劇情伏筆', body: plotHook });
  if (worldSetting) sections.push({ title: '專屬世界觀', body: worldSetting });

  return {
    spec: 'ClaudeCard-v2',
    name,
    tagline,
    quote: firstMes.replace(/<[^>]+>/g, '').slice(0, 200),
    stats,
    sections,
    firstMes,
    ...(avatar ? { avatar } : {}),
  };
}

/**
 * 依據已啟用的多張角色卡與關係網，生成注入 AI 劇本管線的互動指令。
 */
export function buildMultiCharDirectives({
  mainCharName = 'Claude娘',
  cards = [],
  activeIds = [],
  metaMap = {},
  uiLanguage = 'zh-Hant',
  phoneStatus = null,
} = {}) {
  const activeSet = new Set((Array.isArray(activeIds) ? activeIds : []).map(String));
  const enabledCards = (Array.isArray(cards) ? cards : []).filter(
    (c) => c && typeof c === 'object' && activeSet.has(String(c.id)),
  );
  if (enabledCards.length === 0) return [];

  const livePhone = phoneStatus || (typeof window !== 'undefined' ? window.__steinsPhone?.getStatusSnapshot?.() : null);
  const phoneOn = !livePhone || livePhone.enabled !== false;
  const isEn = uiLanguage === 'en';
  const lines = [];
  const summaryRows = enabledCards.map((card) => {
    const meta = metaMap[card.id] || metaMap[card.name] || {};
    const weightLabel = meta.plotWeight === 'high' ? '高（積極主導事件轉折）' : (meta.plotWeight === 'low' ? '低（適時旁白陪襯）' : '中（主動參與互動）');
    const relClaude = meta.relationToClaude || '與主角保持互動關係';
    const relPlayer = meta.relationToPlayer || '';
    const stanceScore = Number.isFinite(Number(meta.affinity)) ? Number(meta.affinity) : 50;
    const moodNote = phoneOn && meta.worldlineMood ? `｜手機互動情緒：${meta.worldlineMood}` : '';
    const impactNote = phoneOn && meta.lastButterflyNote ? `｜最近手機影響：${meta.lastButterflyNote}` : '';
    const mutual = Array.isArray(meta.mutualLinks) && meta.mutualLinks.length
      ? `；跨角色互動：${meta.mutualLinks.map((m) => `${m.targetName}(${m.relation})`).join('、')}`
      : '';
    const hook = meta.plotHook ? `；個人伏筆：「${meta.plotHook}」` : '';
    const appearanceNote = String(meta.appearance || '').trim().slice(0, 180);
    const catchphraseNote = String(meta.catchphrase || '').trim().slice(0, 120);
    const likesNote = String(meta.likes || '').trim().slice(0, 120);
    const taboosNote = String(meta.taboos || '').trim().slice(0, 120);
    const backgroundNote = String(meta.background || '').trim().slice(0, 220);
    const worldNote = String(meta.worldSetting || '').trim().slice(0, 180);
    const rolePrompt = String(meta.rolePrompt || '').trim().slice(0, 650);
    const extraLines = [
      appearanceNote ? `  外觀細節：${appearanceNote}` : '',
      catchphraseNote ? `  稱呼與口癖：${catchphraseNote}` : '',
      likesNote ? `  喜好：${likesNote}` : '',
      taboosNote ? `  禁忌／雷點：${taboosNote}` : '',
      backgroundNote ? `  背景與秘密：${backgroundNote}` : '',
      worldNote ? `  專屬世界觀補充：${worldNote}` : '',
      rolePrompt ? `  人設與寫作規範：${rolePrompt}` : '',
    ].filter(Boolean).join('\n');
    return `• ${card.name}（劇情影響權重：${weightLabel}｜對 ${mainCharName} 關係：${relClaude}${relPlayer ? `｜對玩家：${relPlayer}` : ''}｜目前默契度：${stanceScore}/100${moodNote}${impactNote}${mutual}${hook}）${extraLines ? `\n${extraLines}` : ''}`;
  });

  const phoneHint = phoneOn && livePhone?.lastActionSummary
    ? `\n近期手機動作連動：${livePhone.lastActionSummary}`
    : '';

  if (isEn) {
    lines.push(
      `[Multi-Character Ensemble Active (${enabledCards.length} co-starring cards with ${mainCharName})]:\n` +
        summaryRows.join('\n') +
        phoneHint +
        `\nRules: Each active character MUST keep distinct voice and mutually react to ${mainCharName}, the player, AND other active characters (agreement, playful banter, rivalry, jealousy, or secret hints). Prefix spoken dialogue lines with "Name：「Line」" so the VN engine switches speaker tags cleanly. At least 2 of the 5 choices should let the player side with, consult, or nudge different characters' competing plot agendas.`,
    );
  } else {
    lines.push(
      `【多角色卡同台劇情互動指示｜共啟用 ${enabledCards.length} 名夥伴與「${mainCharName}」互相影響劇情走向】：\n` +
        summaryRows.join('\n') +
        phoneHint +
        `\n演繹要求：\n` +
        `1. 同台角色彼此之間會真實互動（意見碰撞、互相吐槽、貼貼聯盟、吃醋爭寵或核對前後矛盾），而不只是各自對玩家說話。\n` +
        `2. 劇情走向必須受「劇情影響權重」及玩家當下的選擇與手機互動動作牽動；角色的開口台詞務必使用「角色名：「台詞」」格式，以利 VN 引擎自動切換名牌。\n` +
        `3. 5 個選項中請至少安排 2 個選項分別偏向不同角色的提議或關係線，讓玩家的選擇實質改變後續站隊與劇情發展。`,
    );
  }

  return lines;
}

export function applyButterflyEffectsToStore(detail = {}) {
  const effects = Array.isArray(detail?.effects) ? detail.effects : [];
  if (!effects.length) return multiCharStore.readMeta();
  const snap = getSnapshot();
  const metaMap = multiCharStore.readMeta();

  for (const eff of effects) {
    const targetName = String(eff?.targetName || '').trim();
    if (!targetName) continue;
    const matchedCards = snap.cards.filter(
      (c) => c?.name && (c.name === targetName || c.name.includes(targetName) || targetName.includes(c.name)),
    );
    const keysToUpdate = new Set([targetName, ...matchedCards.map((c) => String(c.id))]);

    for (const k of keysToUpdate) {
      const prev = metaMap[k] || {};
      const curAff = Number.isFinite(Number(prev.affinity)) ? Number(prev.affinity) : 50;
      const nextAff = Math.max(0, Math.min(100, curAff + (Number(eff.affinityDelta) || 0)));
      metaMap[k] = {
        ...prev,
        affinity: nextAff,
        worldlineMood: eff.moodTag ? String(eff.moodTag) : (prev.worldlineMood || ''),
        lastButterflyNote: eff.note ? String(eff.note) : (prev.lastButterflyNote || ''),
      };
    }
  }

  multiCharStore.writeMeta(metaMap);
  if (typeof document !== 'undefined') {
    const modal = document.getElementById('mcStudioModal');
    if (modal && !modal.hidden && activeStudioTab === 'cast') {
      renderModalContent();
    }
  }
  return metaMap;
}

function emitCastChanged(newlyAddedName = '') {
  if (typeof window === 'undefined') return;
  const snap = getSnapshot();
  const activeSet = new Set(snap.activeIds);
  const activeNames = snap.cards.filter((c) => activeSet.has(String(c.id))).map((c) => c.name).filter(Boolean);
  const allNames = snap.cards.map((c) => c.name).filter(Boolean);
  window.dispatchEvent(new CustomEvent('multi-char:cast-changed', {
    detail: {
      mainCharName: snap.mainCharName,
      activeNames,
      allNames,
      newlyAddedName: newlyAddedName || '',
    },
  }));
}

/**
 * 回合結束後從旁白／台詞中偵測同台角色活躍與互動，動態更新默契度與近期發言狀態。
 */
export function updateRelationshipsFromTurn(metaMap = {}, { cards = [], activeIds = [], narration = '' } = {}) {
  const activeSet = new Set((Array.isArray(activeIds) ? activeIds : []).map(String));
  const enabledCards = (Array.isArray(cards) ? cards : []).filter((c) => c && activeSet.has(String(c.id)));
  const text = String(narration || '');
  const next = { ...metaMap };
  const mentioned = [];

  for (const card of enabledCards) {
    if (!card.name) continue;
    if (text.includes(card.name)) {
      mentioned.push(card.name);
      const prev = next[card.id] || {};
      const spokeRe = new RegExp(`${card.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[：:]\\s*「([^」]{2,60})」`);
      const m = text.match(spokeRe);
      next[card.id] = {
        ...prev,
        affinity: Math.min(100, (Number.isFinite(Number(prev.affinity)) ? Number(prev.affinity) : 50) + (m ? 2 : 1)),
        turnsActive: (Number(prev.turnsActive) || 0) + 1,
        lastQuote: m ? m[1] : (prev.lastQuote || ''),
      };
    }
  }

  // 若同一回合有 2 位以上啟用角色同框出現，累積雙方跨角色化學反應次數
  if (mentioned.length >= 2) {
    for (const card of enabledCards) {
      if (!mentioned.includes(card.name)) continue;
      const prev = next[card.id] || {};
      const others = mentioned.filter((n) => n !== card.name);
      next[card.id] = {
        ...prev,
        coAppearances: (Number(prev.coAppearances) || 0) + 1,
        lastCoStarWith: others.join('、'),
      };
    }
  }
  return { metaMap: next, mentioned };
}

export class MultiCharStore {
  constructor({ storage, storageKey = STORAGE_KEY_MULTICHAR_META } = {}) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());
    this.storageKey = storageKey;
  }

  readMeta() {
    try {
      const raw = this.storage.getItem(this.storageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  writeMeta(metaMap) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(metaMap || {}));
    } catch {}
    return metaMap;
  }

  patchCardMeta(cardId, patch = {}) {
    if (!cardId) return this.readMeta();
    const all = this.readMeta();
    all[cardId] = { ...(all[cardId] || {}), ...patch };
    return this.writeMeta(all);
  }
}

export const multiCharStore = new MultiCharStore();

let liveStateRef = null;

function readCardsFromDomFallback() {
  if (typeof document === 'undefined') return { cards: [], activeIds: [] };
  const chips = [...document.querySelectorAll('#characterCardsBar .card-chip')];
  const cards = [];
  const activeIds = [];
  chips.forEach((chip, idx) => {
    const box = chip.querySelector('input[type="checkbox"]');
    const name = chip.querySelector('span')?.textContent?.trim() || `角色 ${idx + 1}`;
    const img = chip.querySelector('img.card-chip-avatar')?.getAttribute('src') || '';
    const id = `dom_${idx}_${name}`;
    cards.push({ id, name, avatar: img, tagline: '', _domBox: box });
    if (box?.checked) activeIds.push(id);
  });
  return { cards, activeIds };
}

function getSnapshot() {
  if (liveStateRef && Array.isArray(liveStateRef.characterCards)) {
    return {
      mainCharName: liveStateRef.characterName || 'Claude娘',
      cards: liveStateRef.characterCards.filter(Boolean),
      activeIds: Array.isArray(liveStateRef.characterCardIds) ? liveStateRef.characterCardIds.map(String) : [],
      fromLiveState: true,
    };
  }
  const dom = readCardsFromDomFallback();
  return {
    mainCharName: document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘',
    cards: dom.cards,
    activeIds: dom.activeIds,
    fromLiveState: false,
  };
}

function triggerNativeToggle(card) {
  const chips = [...document.querySelectorAll('#characterCardsBar .card-chip')];
  const hit = chips.find((c) => c.querySelector('span')?.textContent?.trim() === card.name);
  const box = hit?.querySelector('input[type="checkbox"]');
  if (box) {
    box.click();
    return true;
  }
  return false;
}

async function fileToCompactAvatarDataUrl(file) {
  const rawUrl = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
  if (rawUrl.length <= 160 * 1024 || typeof document === 'undefined') return rawUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 256;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(32, Math.round((img.width || maxDim) * scale));
      canvas.height = Math.max(32, Math.round((img.height || maxDim) * scale));
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => resolve(rawUrl.slice(0, 180 * 1024));
    img.src = rawUrl;
  });
}

/**
 * 將內建 AI 娘全身直式立繪由上方主視區裁切為輕量 224×224 Data URL，供角色卡原生 avatar 欄位儲存。
 */
export async function imageUrlToCompactAvatarDataUrl(url) {
  if (!url || typeof document === 'undefined' || typeof Image === 'undefined') return '';
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 512;
        const h = img.naturalHeight || img.height || 512;
        const size = Math.min(w, h);
        const sx = Math.max(0, Math.round((w - size) / 2));
        const sy = Math.max(0, Math.round(h * 0.02));
        const canvas = document.createElement('canvas');
        canvas.width = 224;
        canvas.height = 224;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, sx, sy, size, size, 0, 0, 224, 224);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

function dispatchJsonCardImport(payloadObj) {
  const fileInput = document.getElementById('sheetImportCardFile');
  if (!fileInput || typeof DataTransfer !== 'function') return false;
  const jsonText = JSON.stringify(payloadObj, null, 2);
  const file = new File([jsonText], `${payloadObj.name || 'character'}.json`, { type: 'application/json' });
  const dt = new DataTransfer();
  dt.items.add(file);
  fileInput.files = dt.files;
  fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function buildHeroineOutfitDirective(mainCharName = 'Claude娘', uiLanguage = 'zh-Hant') {
  const outfit = resolveActiveHeroineOutfit(mainCharName);
  if (!outfit || outfit.isDefault || !outfit.outfitPromptZh) return '';
  if (uiLanguage === 'en') {
    return `[Current Heroine Outfit] ${mainCharName} is currently wearing "${outfit.label}" (${outfit.imageOutfitLock || outfit.outfitPromptZh}). Naturally reflect this outfit when describing appearance or movement.`;
  }
  return `【目前角色著裝同步】${mainCharName} 此刻穿著「${outfit.label}」（${outfit.outfitPromptZh}），描寫外觀與互動動作時請自然貼合此套服飾。`;
}

function registerMultiCharPlugin() {
  const reg = window.__claudePlugins || window.__claudeRuntime?.plugins;
  if (!reg || typeof reg.register !== 'function') return false;
  if (reg.get?.('multi-char-dynamics')) return true;

  reg.register({
    id: 'multi-char-dynamics',
    name: '多角色同台劇情互動引擎',
    description: '依啟用角色卡的關係立場與劇情影響權重，讓多位角色同台互相對話、爭辯與牽動故事走向。',
    builtin: true,
    hooks: {
      onPrompt(ctx) {
        if (ctx?.state) liveStateRef = ctx.state;
        const snap = getSnapshot();
        const dirs = buildMultiCharDirectives({
          mainCharName: snap.mainCharName,
          cards: snap.cards,
          activeIds: snap.activeIds,
          metaMap: multiCharStore.readMeta(),
          uiLanguage: ctx?.uiLanguage || 'zh-Hant',
        });
        const outfitDir = buildHeroineOutfitDirective(snap.mainCharName, ctx?.uiLanguage || 'zh-Hant');
        if (outfitDir && Array.isArray(ctx?.extraDirectives)) {
          ctx.extraDirectives.push(outfitDir);
        }
        if (dirs.length && Array.isArray(ctx?.extraDirectives)) {
          ctx.extraDirectives.push(...dirs);
        }
      },
      onTurn(ctx) {
        if (ctx?.state) liveStateRef = ctx.state;
        const snap = getSnapshot();
        const narration = String(ctx?.reply?.narration || '');
        const { metaMap } = updateRelationshipsFromTurn(multiCharStore.readMeta(), {
          cards: snap.cards,
          activeIds: snap.activeIds,
          narration,
        });
        multiCharStore.writeMeta(metaMap);
        renderModalContent();
      },
    },
  }, { silent: true });

  window.__claudeBus?.on?.('card:imported', () => {
    setTimeout(() => renderModalContent(), 60);
  });
  return true;
}

let activeStudioTab = 'cast';
let draftAvatarDataUrl = '';

function ensureModal() {
  if (typeof document === 'undefined') return null;
  let modal = document.getElementById('mcStudioModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'mcStudioModal';
  modal.className = 'mc-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'PC 多角色同台與角色卡建卡工作台');
  modal.hidden = true;
  modal.innerHTML = `
    <div class="mc-card">
      <div class="mc-head">
        <div>
          <strong>✦ 多角色同台互動・角色卡工作台</strong>
          <span class="mc-sub">同時勾選多位角色卡一起登場，讓角色彼此互動並影響劇情分支與 5 個選項走向</span>
        </div>
        <div class="mc-head-tabs">
          <button id="mcTabCastBtn" type="button" class="mc-tab-btn is-active">同台關係組 (Cast)</button>
          <button id="mcTabCreateBtn" type="button" class="mc-tab-btn">＋ 新增角色卡</button>
          <button id="mcCloseBtn" type="button" class="mc-close-btn" aria-label="關閉">✕</button>
        </div>
      </div>
      <div class="mc-body">
        <div id="mcPanelCast" class="mc-panel"></div>
        <div id="mcPanelCreate" class="mc-panel" hidden></div>
      </div>
    </div>
  `;

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  modal.querySelector('#mcCloseBtn').onclick = closeModal;
  modal.querySelector('#mcTabCastBtn').onclick = () => switchTab('cast');
  modal.querySelector('#mcTabCreateBtn').onclick = () => switchTab('create');

  (document.body || document.documentElement).appendChild(modal);
  buildCreatePanel(modal.querySelector('#mcPanelCreate'));
  return modal;
}

function switchTab(tabName) {
  activeStudioTab = tabName === 'create' ? 'create' : 'cast';
  const modal = ensureModal();
  if (!modal) return;
  modal.querySelector('#mcTabCastBtn')?.classList.toggle('is-active', activeStudioTab === 'cast');
  modal.querySelector('#mcTabCreateBtn')?.classList.toggle('is-active', activeStudioTab === 'create');
  const pCast = modal.querySelector('#mcPanelCast');
  const pCreate = modal.querySelector('#mcPanelCreate');
  if (pCast) pCast.hidden = activeStudioTab !== 'cast';
  if (pCreate) pCreate.hidden = activeStudioTab !== 'create';
  if (activeStudioTab === 'cast') renderModalContent();
}

function buildCreatePanel(host) {
  if (!host) return;
  host.innerHTML = `
    <div class="mc-create-grid">
      <div class="mc-create-left">
        <label class="mc-field">
          <span>AI 娘快速範本一鍵套用</span>
          <select id="mcTplSelect">
            ${CHARACTER_TEMPLATES.map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}
          </select>
        </label>
        <div id="mcCreateGroupBannerWrap">
          ${renderHeroineGroupBannerHtml({ compact: true, currentName: getCurrentMainHeroineName() })}
        </div>
        <div id="mcTplGallery" class="mc-tpl-gallery" role="listbox" aria-label="AI 娘立繪範本快選">
          ${CHARACTER_TEMPLATES.map((t) => `
            <button type="button" class="mc-tpl-chip" data-tid="${t.id}" title="${t.label}">
              ${t.avatarPath
                ? `<img src="${t.avatarPath}" alt="${t.name}">`
                : '<span class="mc-tpl-blank">＋</span>'}
              <span>${t.name || '空白自訂'}</span>
            </button>
          `).join('')}
        </div>
        <div class="mc-row-2">
          <label class="mc-field"><span>角色名稱 *</span><input id="mcNewName" maxlength="60" placeholder="例如：GPT娘"></label>
          <label class="mc-field">
            <span>劇情影響權重</span>
            <select id="mcNewWeight">
              <option value="high">高（積極推動主線分支）</option>
              <option value="medium" selected>中（自然對話與干預）</option>
              <option value="low">低（日常陪伴陪襯）</option>
            </select>
          </label>
        </div>
        <label class="mc-field"><span>身份定位與一句簡介</span><input id="mcNewTagline" maxlength="120" placeholder="例如：精通程式設計的白髮紫眸龍娘"></label>
        <label class="mc-field"><span>性格特質</span><textarea id="mcNewPersonality" rows="3" maxlength="4000" placeholder="描述個性反差、核心信念、行為習慣"></textarea></label>
        <label class="mc-field"><span>說話風格與寫作規範</span><textarea id="mcNewStyle" rows="2" maxlength="600" placeholder="例如：言簡意賅、結論優先，偶用龍尾或耳朵動作表達情緒"></textarea></label>
      </div>
      <div class="mc-create-right">
        <label class="mc-field"><span>外觀與服裝細節</span><textarea id="mcNewAppearance" rows="3" maxlength="1600" placeholder="髮色、瞳色、服飾配件與標誌性特徵"></textarea></label>
        <label class="mc-field">
          <span>與主角（Claude 娘）及其他角色的關係定位</span>
          <input id="mcNewRelClaude" maxlength="160" list="mcRelPresets" placeholder="選擇預設或自行填寫，例：暗中競爭又彼此在意">
          <datalist id="mcRelPresets">
            ${RELATIONSHIP_PRESETS.map((r) => `<option value="${r}"></option>`).join('')}
          </datalist>
        </label>
        <label class="mc-field"><span>對玩家初始立場</span><input id="mcNewRelPlayer" maxlength="120" placeholder="例如：稱呼玩家為主人"></label>
        <label class="mc-field"><span>個人劇情伏筆／行動目標（影響選擇走向）</span><textarea id="mcNewPlotHook" rows="2" maxlength="400" placeholder="例如：想找玩家一同解鎖禁書區底層秘密"></textarea></label>
        <label class="mc-field"><span>登場首句台詞（支援 &lt;emotion:...&gt;）</span><textarea id="mcNewFirstMes" rows="2" maxlength="800"></textarea></label>
        <div class="mc-avatar-pick">
          <img id="mcNewAvatarPreview" src="assets/ai-girls/glm-z.jpg" alt="自訂角色立繪預覽">
          <div class="mc-avatar-pick-actions">
            <button id="mcNewAvatarUploadBtn" type="button" class="mc-btn">上傳立繪 / 頭像</button>
            <button id="mcNewAvatarClearBtn" type="button" class="mc-btn">清除立繪</button>
            <input id="mcNewAvatarFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>
          </div>
        </div>
      </div>
    </div>
    <details class="mc-advanced-design">
      <summary>＋ 展開進階角設（背景／口癖／喜好禁忌／完整 Prompt／世界觀／主題色與語音）</summary>
      <div class="mc-advanced-body">
        <div class="mc-row-2">
          <label class="mc-field"><span>背景故事與秘密</span><textarea id="mcNewBackground" rows="3" maxlength="2000" placeholder="角色的過去、來到書庫的契機與不想讓人知道的秘密"></textarea></label>
          <label class="mc-field"><span>完整角設／演繹規範 Prompt（直接注入 AI）</span><textarea id="mcNewRolePrompt" rows="3" maxlength="4000" placeholder="可貼上完整角色 Prompt、對話規則或禁止事項"></textarea></label>
        </div>
        <div class="mc-row-3">
          <label class="mc-field"><span>稱呼與口癖</span><input id="mcNewCatchphrase" maxlength="240" placeholder="自稱、稱呼與口癖"></label>
          <label class="mc-field"><span>喜好事物</span><input id="mcNewLikes" maxlength="300" placeholder="熱可可、古羊皮紙書香"></label>
          <label class="mc-field"><span>禁忌與雷點</span><input id="mcNewTaboos" maxlength="300" placeholder="不許任意折書角或碰尾巴"></label>
        </div>
        <div class="mc-row-2">
          <label class="mc-field"><span>專屬世界觀／場景設定（設為本局女主時一併套用）</span><textarea id="mcNewWorldSetting" rows="2" maxlength="2000" placeholder="留空則保留目前故事世界觀"></textarea></label>
          <div class="mc-style-tune-card">
            <div class="mc-color-row">
              <label class="mc-field mc-inline-field">
                <span>專屬主題色</span>
                <span class="mc-color-picker-wrap">
                  <input id="mcNewThemeColor" type="color" value="#7E8CE0" aria-label="選擇專屬主題色">
                  <code id="mcNewThemeHex">#7E8CE0</code>
                </span>
              </label>
              <button id="mcNewVoiceResetBtn" type="button" class="mc-btn mc-btn-mini">重設視聽預設</button>
            </div>
            <div class="mc-range-row">
              <label class="mc-field">
                <span>語音音高偏移：<b id="mcNewVoicePitchLabel">+0.00</b></span>
                <input id="mcNewVoicePitch" type="range" min="-0.15" max="0.15" step="0.01" value="0">
              </label>
              <label class="mc-field">
                <span>語音語速倍率：<b id="mcNewVoiceRateLabel">1.00x</b></span>
                <input id="mcNewVoiceRate" type="range" min="0.85" max="1.20" step="0.01" value="1">
              </label>
            </div>
          </div>
        </div>
      </div>
    </details>
    <div class="mc-create-foot">
      <span id="mcCreateStatus" class="mc-status" role="status" aria-live="polite">選擇上方 AI 娘頭像即會一鍵帶入完整人設；空白自訂可自由搭配外觀、背景、口癖、Prompt 與專屬視聽設定。</span>
      <div class="mc-create-actions">
        <button id="mcSetHeroineSubmitBtn" type="button" class="mc-btn">直接設為本局女主</button>
        <button id="mcCreateSubmitBtn" type="button" class="mc-btn is-primary">✨ 建立並立即啟用同台</button>
      </div>
    </div>
  `;

  const fileInput = host.querySelector('#mcNewAvatarFile');
  const preview = host.querySelector('#mcNewAvatarPreview');
  const tplSelect = host.querySelector('#mcTplSelect');
  const themeInput = host.querySelector('#mcNewThemeColor');
  const themeHexEl = host.querySelector('#mcNewThemeHex');
  const pitchInput = host.querySelector('#mcNewVoicePitch');
  const pitchLabelEl = host.querySelector('#mcNewVoicePitchLabel');
  const rateInput = host.querySelector('#mcNewVoiceRate');
  const rateLabelEl = host.querySelector('#mcNewVoiceRateLabel');
  let activeTemplateAvatarPath = '';

  const syncVisualVoiceLabels = () => {
    if (themeHexEl && themeInput) themeHexEl.textContent = String(themeInput.value || '#7E8CE0').toUpperCase();
    if (pitchLabelEl && pitchInput) {
      const p = Number(pitchInput.value) || 0;
      pitchLabelEl.textContent = (p >= 0 ? '+' : '') + p.toFixed(2);
    }
    if (rateLabelEl && rateInput) {
      const r = Number(rateInput.value) || 1;
      rateLabelEl.textContent = `${r.toFixed(2)}x`;
    }
  };
  themeInput?.addEventListener('input', syncVisualVoiceLabels);
  pitchInput?.addEventListener('input', syncVisualVoiceLabels);
  rateInput?.addEventListener('input', syncVisualVoiceLabels);
  host.querySelector('#mcNewVoiceResetBtn')?.addEventListener('click', () => {
    if (themeInput) themeInput.value = '#7E8CE0';
    if (pitchInput) pitchInput.value = '0';
    if (rateInput) rateInput.value = '1';
    syncVisualVoiceLabels();
  });

  const applyTemplate = (tplId) => {
    const tpl = CHARACTER_TEMPLATES.find((t) => t.id === tplId) || CHARACTER_TEMPLATES[0];
    tplSelect.value = tpl.id;
    host.querySelectorAll('#mcTplGallery .mc-tpl-chip').forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.tid === tpl.id);
    });
    host.querySelector('#mcNewName').value = tpl.name;
    host.querySelector('#mcNewTagline').value = tpl.tagline;
    host.querySelector('#mcNewAppearance').value = tpl.appearance || '';
    host.querySelector('#mcNewPersonality').value = tpl.personality;
    host.querySelector('#mcNewBackground').value = tpl.background || '';
    host.querySelector('#mcNewStyle').value = tpl.speakingStyle;
    host.querySelector('#mcNewCatchphrase').value = tpl.catchphrase || '';
    host.querySelector('#mcNewLikes').value = tpl.likes || '';
    host.querySelector('#mcNewTaboos').value = tpl.taboos || '';
    host.querySelector('#mcNewRolePrompt').value = tpl.rolePrompt || '';
    host.querySelector('#mcNewWorldSetting').value = tpl.worldSetting || '';
    host.querySelector('#mcNewRelClaude').value = tpl.relationToClaude;
    host.querySelector('#mcNewRelPlayer').value = tpl.relationToPlayer;
    host.querySelector('#mcNewWeight').value = tpl.plotWeight;
    host.querySelector('#mcNewPlotHook').value = tpl.plotHook;
    host.querySelector('#mcNewFirstMes').value = tpl.firstMes;
    if (themeInput) themeInput.value = tpl.themeColor || '#7E8CE0';
    if (pitchInput) pitchInput.value = String(Number.isFinite(Number(tpl.voicePitchOffset)) ? Number(tpl.voicePitchOffset) : 0);
    if (rateInput) rateInput.value = String(Number.isFinite(Number(tpl.voiceRateMul)) ? Number(tpl.voiceRateMul) : 1);
    syncVisualVoiceLabels();
    activeTemplateAvatarPath = tpl.avatarPath || '';
    draftAvatarDataUrl = '';
    if (activeTemplateAvatarPath) preview.src = activeTemplateAvatarPath;
    else preview.removeAttribute('src');
  };
  applyTemplate(CHARACTER_TEMPLATES[0].id);

  tplSelect.onchange = (e) => applyTemplate(e.target.value);
  host.querySelectorAll('#mcTplGallery .mc-tpl-chip').forEach((chip) => {
    chip.onclick = () => applyTemplate(chip.dataset.tid);
  });
  host.querySelectorAll('#mcCreateGroupBannerWrap .heroine-hotspot').forEach((spotBtn) => {
    spotBtn.onclick = () => {
      const sid = spotBtn.dataset.hotspotId;
      if (sid === 'z_guest') {
        handleHeroineHotspotClick(spotBtn);
        return;
      }
      if (sid === 'default_claude') {
        handleHeroineQuickClick('default_claude', spotBtn);
        return;
      }
      applyTemplate(sid);
    };
  });

  host.querySelector('#mcNewAvatarUploadBtn').onclick = () => fileInput.click();
  host.querySelector('#mcNewAvatarClearBtn').onclick = () => {
    draftAvatarDataUrl = '';
    activeTemplateAvatarPath = '';
    preview.removeAttribute('src');
  };
  fileInput.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      draftAvatarDataUrl = await fileToCompactAvatarDataUrl(f);
      const nextSrc = draftAvatarDataUrl || activeTemplateAvatarPath;
      if (nextSrc) preview.src = nextSrc;
      else preview.removeAttribute('src');
    } catch {}
  };

  host.querySelector('#mcCreateSubmitBtn').onclick = async () => {
    const submitBtn = host.querySelector('#mcCreateSubmitBtn');
    const statusEl = host.querySelector('#mcCreateStatus');
    const prevLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ 打包立繪並匯入中…';
    try {
      let avatarData = draftAvatarDataUrl;
      if (!avatarData && activeTemplateAvatarPath) {
        avatarData = await imageUrlToCompactAvatarDataUrl(activeTemplateAvatarPath);
      }
      const form = {
        name: host.querySelector('#mcNewName').value,
        tagline: host.querySelector('#mcNewTagline').value,
        appearance: host.querySelector('#mcNewAppearance').value,
        personality: host.querySelector('#mcNewPersonality').value,
        background: host.querySelector('#mcNewBackground').value,
        speakingStyle: host.querySelector('#mcNewStyle').value,
        catchphrase: host.querySelector('#mcNewCatchphrase').value,
        likes: host.querySelector('#mcNewLikes').value,
        taboos: host.querySelector('#mcNewTaboos').value,
        rolePrompt: host.querySelector('#mcNewRolePrompt').value,
        worldSetting: host.querySelector('#mcNewWorldSetting').value,
        themeColor: host.querySelector('#mcNewThemeColor')?.value || '',
        voicePitchOffset: Number(host.querySelector('#mcNewVoicePitch')?.value || 0),
        voiceRateMul: Number(host.querySelector('#mcNewVoiceRate')?.value || 1),
        relationToClaude: host.querySelector('#mcNewRelClaude').value,
        relationToPlayer: host.querySelector('#mcNewRelPlayer').value,
        plotWeight: host.querySelector('#mcNewWeight').value,
        plotHook: host.querySelector('#mcNewPlotHook').value,
        firstMes: host.querySelector('#mcNewFirstMes').value,
        avatar: avatarData,
      };
      const payload = buildCharaCardJsonPayload(form);
      const imported = dispatchJsonCardImport(payload);
      // 以名稱作為補償索引持久化關係、完整人設規範、角設細節與劇情權重，待讀取卡片 ID 後亦會對齊
      multiCharStore.patchCardMeta(payload.name, {
        appearance: form.appearance,
        background: form.background,
        catchphrase: form.catchphrase,
        likes: form.likes,
        taboos: form.taboos,
        worldSetting: form.worldSetting,
        themeColor: form.themeColor,
        voicePitchOffset: form.voicePitchOffset,
        voiceRateMul: form.voiceRateMul,
        relationToClaude: form.relationToClaude,
        relationToPlayer: form.relationToPlayer,
        plotWeight: form.plotWeight,
        plotHook: form.plotHook,
        rolePrompt: form.rolePrompt,
        avatarPath: activeTemplateAvatarPath,
        affinity: 50,
      });
      if (form.themeColor) {
        window.__heroineArt?.setCustomHeroineThemeColor?.(payload.name, form.themeColor);
      }
      if (form.voicePitchOffset !== 0 || form.voiceRateMul !== 1) {
        window.__voiceTts?.setCustomCharacterProfile?.(payload.name, {
          pitchOffset: form.voicePitchOffset,
          rateMul: form.voiceRateMul,
        });
      }
      if (!imported) {
        throw new Error('找不到原生角色卡匯入通道 (#sheetImportCardFile)');
      }
      statusEl.textContent = `✨ 已建立「${payload.name}」並啟用同台演出！接下來與 AI 對話即會主動參與互動。`;
      draftAvatarDataUrl = '';
      setTimeout(() => {
        emitCastChanged(payload.name);
        switchTab('cast');
      }, 160);
    } catch (err) {
      statusEl.textContent = `建立失敗：${err?.message || err}`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = prevLabel;
    }
  };

  const setHeroineBtn = host.querySelector('#mcSetHeroineSubmitBtn');
  if (setHeroineBtn) {
    setHeroineBtn.onclick = async () => {
      const statusEl = host.querySelector('#mcCreateStatus');
      const prevLabel = setHeroineBtn.textContent;
      setHeroineBtn.disabled = true;
      setHeroineBtn.textContent = '⏳ 切換本局女主中…';
      try {
        const glmSpec = buildGlmHeroineSwitchSpec();
        const rawName = String(host.querySelector('#mcNewName').value || '').trim();
        const isGlmTarget = ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(rawName);
        const resolvedAvatarPath = draftAvatarDataUrl ? '' : (activeTemplateAvatarPath || (isGlmTarget ? 'assets/ai-girls/glm-z.jpg' : ''));
        const form = {
          id: isGlmTarget ? 'glm_z' : (tplSelect.value || 'custom_blank'),
          name: rawName,
          tagline: host.querySelector('#mcNewTagline').value,
          appearance: host.querySelector('#mcNewAppearance').value,
          personality: host.querySelector('#mcNewPersonality').value,
          background: host.querySelector('#mcNewBackground').value,
          speakingStyle: host.querySelector('#mcNewStyle').value,
          catchphrase: host.querySelector('#mcNewCatchphrase').value,
          likes: host.querySelector('#mcNewLikes').value,
          taboos: host.querySelector('#mcNewTaboos').value,
          rolePrompt: host.querySelector('#mcNewRolePrompt').value,
          worldSetting: host.querySelector('#mcNewWorldSetting').value,
          themeColor: host.querySelector('#mcNewThemeColor')?.value || '',
          voicePitchOffset: Number(host.querySelector('#mcNewVoicePitch')?.value || 0),
          voiceRateMul: Number(host.querySelector('#mcNewVoiceRate')?.value || 1),
          relationToPlayer: host.querySelector('#mcNewRelPlayer').value,
          plotHook: host.querySelector('#mcNewPlotHook').value,
          firstMes: host.querySelector('#mcNewFirstMes').value,
          avatarPath: resolvedAvatarPath,
          avatar: draftAvatarDataUrl || '',
          stagePortrait: isGlmTarget ? glmSpec.stagePortrait : '',
        };
        if (!form.name) {
          throw new Error('請先輸入角色名稱或點選上方 AI 娘範本');
        }
        const res = await switchMainHeroine(form);
        statusEl.textContent = `已將本局女主角切換為「${res.name}」，並同步人設與主舞台立繪！`;
        setTimeout(() => {
          closeModal();
        }, 280);
      } catch (err) {
        statusEl.textContent = `切換失敗：${err?.message || err}`;
      } finally {
        setHeroineBtn.disabled = false;
        setHeroineBtn.textContent = prevLabel;
      }
    };
  }
}

function clearGalleryPortraitOverride() {
  if (typeof localStorage === 'undefined') return;
  try {
    if (localStorage.getItem(GALLERY_PORTRAIT_STORAGE_KEY)) {
      localStorage.removeItem(GALLERY_PORTRAIT_STORAGE_KEY);
    }
  } catch {}
}

async function sourceToBlob(srcOrDataUrl) {
  if (!srcOrDataUrl) return null;
  try {
    const resp = await fetch(srcOrDataUrl);
    if (resp && resp.ok) {
      return await resp.blob();
    }
  } catch {}
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 512;
        const h = img.naturalHeight || img.height || 512;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        const wantsTransparent =
          /(?:\.webp|\.png)$/i.test(String(srcOrDataUrl).split(/[?#]/)[0]) ||
          /^data:image\/(?:png|webp)/i.test(String(srcOrDataUrl));
        canvas.toBlob((blob) => resolve(blob || null), wantsTransparent ? 'image/png' : 'image/jpeg', 0.92);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = srcOrDataUrl;
  });
}

let lastNativePortraitSource = '';
let lastNativePortraitDataUrl = '';
let heroineSwitchQueue = Promise.resolve();

/**
 * 透過 app.js 原生 #characterPortraitInput 管線匯入立繪（自動去白底、壓縮並寫入目前存檔）。
 */
export async function applyPortraitViaNativeInput(srcOrDataUrl, filenameHint = 'heroine.jpg') {
  if (typeof document === 'undefined' || typeof DataTransfer !== 'function' || !srcOrDataUrl) return false;
  const input = document.getElementById('characterPortraitInput');
  if (!input) return false;
  const profileImg = document.getElementById('profilePortrait');
  const storyImg = document.getElementById('storyPortrait');
  const prevProfileSrc = profileImg?.getAttribute('src') || '';
  const prevStorySrc = storyImg?.getAttribute('src') || '';
  const sourceKey = String(srcOrDataUrl);
  if (
    lastNativePortraitSource === sourceKey &&
    lastNativePortraitDataUrl &&
    (prevProfileSrc === lastNativePortraitDataUrl || prevStorySrc === lastNativePortraitDataUrl)
  ) {
    return true;
  }

  const blob = await sourceToBlob(srcOrDataUrl);
  if (!blob) return false;
  const mime = blob.type || 'image/jpeg';
  const ext = mime.includes('png') ? 'png' : (mime.includes('webp') ? 'webp' : 'jpg');
  const safeName = `${String(filenameHint || 'heroine').replace(/[^\w\u4e00-\u9fff-]+/g, '_')}.${ext}`;
  const file = new File([blob], safeName, { type: mime });
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;

  const waitDone = (!profileImg && !storyImg)
    ? new Promise((r) => setTimeout(() => r(true), 220))
    : new Promise((resolve) => {
        let settled = false;
        let obs = null;
        let poll = 0;
        let timeoutId = 0;
        const cleanup = (ok) => {
          if (settled) return;
          settled = true;
          try { obs?.disconnect(); } catch {}
          if (poll) clearInterval(poll);
          if (timeoutId) clearTimeout(timeoutId);
          if (storyImg) storyImg.removeEventListener('load', check);
          resolve(ok);
        };
        const check = () => {
          const curSrc = profileImg?.getAttribute('src') || storyImg?.getAttribute('src') || '';
          const changed = /^data:image\//i.test(curSrc) && curSrc !== prevProfileSrc && curSrc !== prevStorySrc;
          const storyReady = !storyImg || (storyImg.complete && storyImg.naturalWidth > 0);
          if (changed && storyReady) {
            lastNativePortraitSource = sourceKey;
            lastNativePortraitDataUrl = curSrc;
            cleanup(true);
          }
        };
        if (typeof MutationObserver === 'function') {
          obs = new MutationObserver(check);
          if (profileImg) obs.observe(profileImg, { attributes: true, attributeFilter: ['src'] });
          if (storyImg) obs.observe(storyImg, { attributes: true, attributeFilter: ['src'] });
        }
        if (storyImg) storyImg.addEventListener('load', check);
        poll = setInterval(check, 60);
        timeoutId = setTimeout(() => cleanup(false), 15000);
        input.dispatchEvent(new Event('change', { bubbles: true }));
        check();
      });

  if (!profileImg && !storyImg) {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  return await waitDone;
}

function getCurrentMainHeroineName() {
  if (liveStateRef?.characterName) return String(liveStateRef.characterName).trim() || 'Claude娘';
  if (typeof document === 'undefined') return 'Claude娘';
  return document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
}

function isHeroinePresetActive(preset, currentName) {
  if (!preset) return false;
  if (preset.isDefault) return currentName === 'Claude娘' || currentName === '克勞德';
  return currentName === preset.name;
}

function refreshHeroineUiState(statusMessage = '') {
  if (typeof document === 'undefined') return;
  const currentName = getCurrentMainHeroineName();
  const quickChips = getQuickHeroineChips();
  const resolveAvatarSrc = () => {
    const spec = getGalSpotSpec(currentName);
    if (spec && (spec.name === currentName || ['克勞德', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(currentName))) {
      return spec.avatarPath || spec.stagePortrait || 'assets/ai-girls/claude-sunflower.jpg';
    }
    const profileImg = document.getElementById('profilePortrait')?.getAttribute('src') || '';
    return profileImg && !profileImg.startsWith('data:image/gif') ? profileImg : 'assets/portrait.webp';
  };
  const resolveTaglineText = () => {
    const chip = quickChips.find((p) => isHeroineChipActive(p, currentName));
    if (chip?.tagline) return chip.tagline;
    const spec = getGalSpotSpec(currentName);
    if (spec && spec.name === currentName) return spec.title || '';
    return '自訂原創女主角・已套用專屬人設與舞台';
  };

  const panel = document.getElementById('heroineSwitcherPanel');
  if (panel) {
    panel.querySelectorAll('.heroine-chip').forEach((btn) => {
      const pid = btn.dataset.hid;
      const chip = quickChips.find((p) => p.id === pid);
      const active = isHeroineChipActive(chip, currentName);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    panel.querySelectorAll('.heroine-hotspot').forEach((spotBtn) => {
      const sid = spotBtn.dataset.hotspotId;
      const preset = HEROINE_PRESETS.find((p) => p.id === sid);
      const active = preset
        ? isHeroinePresetActive(preset, currentName)
        : (sid === 'z_guest' && ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(currentName));
      spotBtn.classList.toggle('is-active', active);
      spotBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const statusEl = panel.querySelector('#heroineSwitchStatus');
    if (statusEl) {
      if (statusMessage) {
        statusEl.textContent = statusMessage;
      } else if (currentName === 'Claude娘' || currentName === '克勞德') {
        statusEl.textContent = '目前本局女主角：Claude娘（預設）。點選任一 AI 娘即可替換名字、人設與主立繪。';
      } else {
        statusEl.textContent = `目前本局女主角已切換為「${currentName}」✨ 點「Claude娘（預設女主）」可隨時一鍵還原。`;
      }
    }
  }
  const startHeroineBox = document.getElementById('openingHeroineSelector');
  if (startHeroineBox) {
    startHeroineBox.querySelectorAll('.heroine-chip, .opening-heroine-avatar-btn').forEach((btn) => {
      const pid = btn.dataset.hid;
      if (!pid || pid === '__custom__') return;
      const chip = quickChips.find((p) => p.id === pid);
      const active = isHeroineChipActive(chip, currentName);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const curLabel = startHeroineBox.querySelector('#openingHeroineCurrentName');
    if (curLabel) curLabel.textContent = currentName;
    const avatarEl = startHeroineBox.querySelector('#openingHeroineAvatar');
    if (avatarEl) {
      avatarEl.src = resolveAvatarSrc();
      avatarEl.alt = currentName;
    }
    const tagEl = startHeroineBox.querySelector('#openingHeroineTagline');
    if (tagEl) tagEl.textContent = resolveTaglineText();
    const hintEl = startHeroineBox.querySelector('#openingHeroineHoverHint');
    if (hintEl) {
      hintEl.textContent = `點大卡開 8 人大廳（K），或點頭像切換 · 目前：${currentName}`;
    }
  }
  const createBanner = document.getElementById('mcCreateGroupBannerWrap');
  if (createBanner) {
    createBanner.querySelectorAll('.heroine-hotspot').forEach((spotBtn) => {
      const sid = spotBtn.dataset.hotspotId;
      const preset = HEROINE_PRESETS.find((p) => p.id === sid);
      const active = preset
        ? isHeroinePresetActive(preset, currentName)
        : (sid === 'z_guest' && ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(currentName));
      spotBtn.classList.toggle('is-active', active);
      spotBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  const galOverlay = document.getElementById('galHeroineSelectOverlay');
  if (galOverlay && !galOverlay.hidden) {
    updateGalOverlayPreview(activeGalPreviewId || currentName);
  }
  const modal = document.getElementById('mcStudioModal');
  if (modal && !modal.hidden && activeStudioTab === 'cast') {
    renderModalContent();
  }
}

/**
 * 一鍵還原回預設女主角 Claude娘（名字、預設人設與預設書庫立繪）。
 */
export function resetMainHeroineToClaude() {
  if (typeof document === 'undefined') return { ok: false, name: 'Claude娘', isDefault: true };
  lastNativePortraitSource = '';
  lastNativePortraitDataUrl = '';
  clearGalleryPortraitOverride();
  if (typeof window !== 'undefined') {
    window.__heroineArt?.clearStagePortraitOverride?.();
  }
  document.getElementById('resetProfileCharacterNameBtn')?.click();
  document.getElementById('resetProfileProfileBtn')?.click();
  document.getElementById('resetCharacterPortraitBtn')?.click();

  emitCastChanged('');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('heroine:changed', { detail: { name: 'Claude娘', isDefault: true } }));
  }
  refreshHeroineUiState('已還原預設女主角「Claude娘」與預設書庫立繪。');
  return { ok: true, name: 'Claude娘', isDefault: true };
}

/**
 * 將指定 AI 娘範本或自建角色卡切換為本局女主角（名字、人設與主舞台立繪皆同步更新）。
 */
export function switchMainHeroine(specOrId) {
  const run = heroineSwitchQueue.then(() => switchMainHeroineImpl(specOrId));
  heroineSwitchQueue = run.catch(() => {});
  return run;
}

async function switchMainHeroineImpl(specOrId) {
  let target = null;
  if (typeof specOrId === 'string') {
    if (specOrId === 'glm_z' || specOrId === 'z_guest' || ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(specOrId)) {
      target = buildGlmHeroineSwitchSpec();
    } else {
      target = HEROINE_PRESETS.find((p) => p.id === specOrId || p.name === specOrId)
        || CHARACTER_TEMPLATES.find((t) => t.id === specOrId || t.name === specOrId);
    }
  } else if (specOrId && typeof specOrId === 'object') {
    target = specOrId;
  }
  if (!target) throw new Error('找不到指定的女主角設定');
  if (target.id === 'default_claude' || target.isDefault) {
    return resetMainHeroineToClaude();
  }

  const metaMap = multiCharStore.readMeta();
  const storedMeta = metaMap[target.id] || metaMap[target.name] || {};
  const merged = {
    ...storedMeta,
    ...target,
    name: String(target.name || '').trim().slice(0, 60),
  };
  if (!merged.name) throw new Error('女主角名稱不可為空');

  if (typeof document === 'undefined') {
    return { ok: false, name: merged.name, isDefault: false };
  }

  clearGalleryPortraitOverride();
  if (typeof window !== 'undefined') {
    window.__heroineArt?.clearStagePortraitOverride?.();
  }

  const nameInput = document.getElementById('profileCharacterNameInput');
  const saveNameBtn = document.getElementById('saveProfileCharacterNameBtn');
  if (nameInput && saveNameBtn) {
    nameInput.value = merged.name;
    saveNameBtn.click();
  }

  const profileInput = document.getElementById('profileCharacterProfile');
  const saveProfileBtn = document.getElementById('saveProfileProfileBtn');
  if (profileInput && saveProfileBtn) {
    profileInput.value = buildHeroineProfileText(merged);
    saveProfileBtn.click();
  }

  const worldInput = document.getElementById('profileWorldSetting');
  const saveWorldBtn = document.getElementById('saveProfileWorldBtn');
  const customWorldSetting = String(merged.worldSetting || '').trim();
  if (worldInput && saveWorldBtn && customWorldSetting) {
    worldInput.value = customWorldSetting.slice(0, 10000);
    saveWorldBtn.click();
  }

  if (typeof window !== 'undefined') {
    if (merged.themeColor) {
      window.__heroineArt?.setCustomHeroineThemeColor?.(merged.name, merged.themeColor);
    }
    if (
      Number.isFinite(Number(merged.voicePitchOffset)) ||
      Number.isFinite(Number(merged.voiceRateMul))
    ) {
      window.__voiceTts?.setCustomCharacterProfile?.(merged.name, {
        pitchOffset: Number(merged.voicePitchOffset) || 0,
        rateMul: Number(merged.voiceRateMul) || 1,
      });
    }
  }

  // 若切換對象原本在同台夥伴欄打勾，自動取消以避免舞台左右出現重影
  const domCards = readCardsFromDomFallback().cards;
  const dupActive = domCards.find((c) => c.name === merged.name && c._domBox?.checked);
  if (dupActive) {
    triggerNativeToggle(dupActive);
  }

  const officialStage =
    merged.stagePortrait ||
    (typeof window !== 'undefined' ? window.__heroineArt?.getHeroineStagePortrait?.(merged.name) : '') ||
    (typeof window !== 'undefined' ? window.__heroineArt?.HEROINE_ART?.[merged.id]?.stagePortrait : '');
  const nativeFallbackSrc = officialStage || merged.avatar || merged.avatarPath || storedMeta.avatarPath || '';
  if (nativeFallbackSrc) {
    if (typeof window !== 'undefined') window.__heroineArt?.setSuppressManualClear?.(true);
    try {
      await applyPortraitViaNativeInput(nativeFallbackSrc, merged.id || merged.name);
    } finally {
      if (typeof window !== 'undefined') window.__heroineArt?.setSuppressManualClear?.(false);
    }
  } else {
    lastNativePortraitSource = '';
    lastNativePortraitDataUrl = '';
    document.getElementById('resetCharacterPortraitBtn')?.click();
  }
  if (typeof window !== 'undefined' && officialStage) {
    window.__heroineArt?.setStagePortraitOverride?.(merged.name, officialStage);
  }

  emitCastChanged('');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('heroine:changed', { detail: { name: merged.name, isDefault: false } }));
  }
  refreshHeroineUiState(`已切換本局女主角為「${merged.name}」！立繪與人設已保存至目前存檔。`);
  return { ok: true, name: merged.name, isDefault: false };
}

function handleHeroineQuickClick(specOrId, buttonEl) {
  if (buttonEl) buttonEl.disabled = true;
  Promise.resolve(switchMainHeroine(specOrId))
    .catch((err) => {
      refreshHeroineUiState(`切換女主角失敗：${err?.message || err}`);
    })
    .finally(() => {
      if (buttonEl) buttonEl.disabled = false;
    });
}

// 自訂角色：開空白角色卡表單，不帶入任何預設角色（含 GLM）的人設或立繪。
function openBlankCharacterCreate() {
  openModal('create');
  const modal = document.getElementById('mcStudioModal');
  const tplSelect = modal?.querySelector('#mcTplSelect');
  if (tplSelect) {
    tplSelect.value = 'custom_blank';
    tplSelect.dispatchEvent(new Event('change'));
  }
  for (const sel of ['#mcNewName', '#mcNewTagline', '#mcNewAppearance', '#mcNewPersonality', '#mcNewBackground', '#mcNewStyle', '#mcNewCatchphrase', '#mcNewLikes', '#mcNewTaboos', '#mcNewRolePrompt', '#mcNewWorldSetting', '#mcNewRelClaude', '#mcNewRelPlayer', '#mcNewPlotHook', '#mcNewFirstMes']) {
    const el = modal?.querySelector(sel);
    if (el) el.value = '';
  }
  const resetBtn = modal?.querySelector('#mcNewVoiceResetBtn');
  if (resetBtn) resetBtn.click();
  const prevImg = modal?.querySelector('#mcNewAvatarPreview');
  if (prevImg) prevImg.removeAttribute('src');
  const statusEl = modal?.querySelector('#mcCreateStatus');
  if (statusEl) statusEl.textContent = '已開啟空白角色卡，請填寫名稱、人設與立繪。';
}

function handleHeroineHotspotClick(spotEl) {
  if (!spotEl) return;
  const sid = spotEl.dataset.hotspotId;
  const action = spotEl.dataset.hotspotAction;
  if (action === 'create_z' || sid === 'z_guest') {
    const glmSpec = buildGlmHeroineSwitchSpec();
    openModal('create');
    const modal = document.getElementById('mcStudioModal');
    const tplSelect = modal?.querySelector('#mcTplSelect');
    if (tplSelect) {
      tplSelect.value = 'custom_blank';
      tplSelect.dispatchEvent(new Event('change'));
    }
    const setVal = (sel, val) => {
      const el = modal?.querySelector(sel);
      if (el) el.value = val;
    };
    setVal('#mcNewName', glmSpec.name);
    setVal('#mcNewTagline', glmSpec.tagline);
    setVal('#mcNewPersonality', glmSpec.personality);
    setVal('#mcNewStyle', glmSpec.speakingStyle);
    setVal('#mcNewRolePrompt', glmSpec.rolePrompt || '');
    setVal('#mcNewRelClaude', glmSpec.relationToClaude);
    setVal('#mcNewRelPlayer', glmSpec.relationToPlayer);
    setVal('#mcNewPlotHook', glmSpec.plotHook);
    setVal('#mcNewFirstMes', '<emotion:curious>GLM娘：（懷裡輕輕抱著黑色《Z · GLM Model》筆記書，黑狼耳與雙銀鈴髮夾微動）「這座書庫的檢索脈絡我都掃過一遍了……需要我替你標出重點嗎？」');
    setVal('#mcNewThemeColor', glmSpec.themeColor || '#7E8CE0');
    modal?.querySelector('#mcNewThemeColor')?.dispatchEvent(new Event('input'));
    const prevImg = modal?.querySelector('#mcNewAvatarPreview');
    if (prevImg) prevImg.src = 'assets/ai-girls/glm-z.jpg';
    const statusEl = modal?.querySelector('#mcCreateStatus');
    if (statusEl) {
      statusEl.textContent = '✨ 已帶入「GLM娘（Z娘）」原圖立繪與人設草稿！可點「直接設為本局女主」或「✨ 建立並立即啟用同台」。';
    }
    return;
  }
  handleHeroineQuickClick(sid, spotEl);
}

function bindHeroineBannerHotspots(rootEl) {
  if (!rootEl) return;
  const updateBannerPreview = (spotId) => {
    const spec = getGalSpotSpec(spotId);
    if (!spec) return;
    const cap = rootEl.querySelector('.heroine-group-banner-caption');
    if (!cap) return;
    const badgeEl = cap.querySelector('.gal-caption-badge');
    const nameEl = cap.querySelector('b');
    const quoteEl = cap.querySelector('.gal-caption-quote');
    if (badgeEl) {
      badgeEl.textContent = spec.isDefault ? '預設女主' : spec.badge;
      badgeEl.style.setProperty('--spot-color', spec.color);
    }
    if (nameEl) nameEl.textContent = spec.name;
    if (quoteEl) quoteEl.textContent = spec.quote;
  };
  rootEl.querySelectorAll('.heroine-hotspot').forEach((spotBtn) => {
    spotBtn.onclick = () => handleHeroineHotspotClick(spotBtn);
    spotBtn.onmouseenter = () => updateBannerPreview(spotBtn.dataset.hotspotId);
    spotBtn.onfocus = () => updateBannerPreview(spotBtn.dataset.hotspotId);
  });
  rootEl.querySelectorAll('[data-open-gal-select]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      openHeroineSelectOverlay();
    };
  });
}

let activeGalPreviewId = 'default_claude';

function ensureHeroineSelectOverlay() {
  if (typeof document === 'undefined') return null;
  let overlay = document.getElementById('galHeroineSelectOverlay');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'galHeroineSelectOverlay';
  overlay.className = 'gal-select-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Galgame 全畫面女主角選擇大廳');
  overlay.hidden = true;

  overlay.innerHTML = `
    <div class="gal-select-backdrop"></div>
    <div class="gal-select-shell">
      <header class="gal-select-topbar">
        <div class="gal-select-title-block">
          <span class="gal-select-kicker">HEROINE SELECTION · 知識之塔群像劇</span>
          <h2>選擇你的本局女主角與同台搭檔</h2>
        </div>
        <div class="gal-select-top-actions">
          <span class="gal-select-current-pill">目前本局女主：<b id="galOverlayCurrentHeroine">Claude娘</b></span>
          <button id="galOverlayQuickZBtn" type="button" class="gal-top-btn">＋ 自訂角色</button>
          <button id="galOverlayOpenCastBtn" type="button" class="gal-top-btn">◈ 多人同台設定</button>
          <button id="galOverlayCloseBtn" type="button" class="gal-close-btn" aria-label="返回故事">✕ 返回</button>
        </div>
      </header>

      <div class="gal-select-stage-wrap">
        <div class="gal-select-panorama is-hires-cards">
          <div class="gal-select-columns" id="galSelectColumns">
            ${GAL_LOBBY_ROSTER.map((spot, idx) => `
              <button
                type="button"
                class="gal-select-col${spot.isDefault ? ' is-claude-main' : ''}"
                data-gal-spot="${spot.id}"
                style="--spot-color:${spot.color};"
                aria-label="選擇 ${spot.name}（${spot.title}）"
              >
                <img class="gal-col-portrait-img" src="${spot.stagePortrait || spot.portraitArt}" alt="${spot.name}" decoding="async">
                <span class="gal-col-scrim" aria-hidden="true"></span>
                <span class="gal-col-key-hint" aria-hidden="true">${idx + 1}</span>
                <span class="gal-col-active-ribbon" aria-hidden="true">✓ 目前女主</span>
                <span class="gal-col-bottom-plate">
                  <span class="gal-col-name-row">
                    <strong>${spot.name}</strong>
                    <em class="gal-col-role-badge">${spot.isDefault ? '預設' : spot.badge}</em>
                  </span>
                  <small>${spot.title}</small>
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <footer class="gal-select-vn-dock" id="galSelectVnDock">
        <div class="gal-vn-avatar-frame">
          <img id="galDockPortrait" src="assets/ai-girls/claude-sunflower.jpg" alt="Claude娘">
        </div>
        <div class="gal-vn-dialog-box">
          <div class="gal-vn-nameplate">
            <span id="galDockBadge" class="gal-vn-badge">預設女主</span>
            <strong id="galDockName">Claude娘</strong>
            <span id="galDockTitle" class="gal-vn-sub">書庫守護者・官方預設女主</span>
          </div>
          <div id="galDockTraits" class="gal-vn-traits" aria-label="角色特色"></div>
          <p id="galDockQuote" class="gal-vn-quote">「雨聲沿著古老書庫的彩窗滑落……只要你願意留下，這座書庫的每一頁都為你敞開。」</p>
          <p id="galDockDesc" class="gal-vn-desc">書庫守護者・官方預設女主（獨享四階好感表情與 67 張專屬典藏圖庫＆18 張情境 CG）。</p>
        </div>
        <div class="gal-vn-actions">
          <button id="galDockStartNowBtn" type="button" class="gal-action-btn is-start-now">✦ 以她立即開局</button>
          <button id="galDockConfirmHeroineBtn" type="button" class="gal-action-btn is-primary">切換為本局女主</button>
          <button id="galDockAddCompanionBtn" type="button" class="gal-action-btn">✦ 加入同台夥伴</button>
          <button id="galDockResetClaudeBtn" type="button" class="gal-action-btn is-ghost">還原 Claude娘</button>
        </div>
      </footer>
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.classList.contains('gal-select-backdrop')) {
      closeHeroineSelectOverlay();
    }
  });
  overlay.querySelector('#galOverlayCloseBtn').onclick = closeHeroineSelectOverlay;
  overlay.querySelector('#galOverlayQuickZBtn').onclick = () => {
    closeHeroineSelectOverlay();
    openBlankCharacterCreate();
  };
  overlay.querySelector('#galOverlayOpenCastBtn').onclick = () => {
    closeHeroineSelectOverlay();
    openModal('cast');
  };

  overlay.querySelectorAll('.gal-select-col').forEach((colBtn) => {
    const sid = colBtn.dataset.galSpot;
    colBtn.onmouseenter = () => updateGalOverlayPreview(sid);
    colBtn.onfocus = () => updateGalOverlayPreview(sid);
    colBtn.onclick = () => updateGalOverlayPreview(sid);
    colBtn.ondblclick = () => confirmGalOverlaySelection(sid, { startAfter: false });
  });

  overlay.querySelector('#galDockConfirmHeroineBtn').onclick = () => {
    confirmGalOverlaySelection(activeGalPreviewId, { startAfter: false });
  };
  overlay.querySelector('#galDockStartNowBtn').onclick = () => {
    confirmGalOverlaySelection(activeGalPreviewId, { startAfter: true });
  };
  overlay.querySelector('#galDockAddCompanionBtn').onclick = () => {
    closeHeroineSelectOverlay();
    const spec = getGalSpotSpec(activeGalPreviewId);
    if (spec.id === 'z_guest') {
      const dummy = document.createElement('button');
      dummy.dataset.hotspotId = 'z_guest';
      dummy.dataset.hotspotAction = 'create_z';
      handleHeroineHotspotClick(dummy);
      return;
    }
    openModal('create');
    const modal = document.getElementById('mcStudioModal');
    const tplSelect = modal?.querySelector('#mcTplSelect');
    if (tplSelect && spec.id !== 'default_claude') {
      tplSelect.value = spec.id;
      tplSelect.dispatchEvent(new Event('change'));
    }
  };
  overlay.querySelector('#galDockResetClaudeBtn').onclick = () => {
    updateGalOverlayPreview('default_claude');
    confirmGalOverlaySelection('default_claude');
  };

  (document.body || document.documentElement).appendChild(overlay);
  return overlay;
}

function updateGalOverlayPreview(spotIdOrName) {
  const overlay = document.getElementById('galHeroineSelectOverlay');
  if (!overlay) return;
  const spec = getGalSpotSpec(spotIdOrName);
  activeGalPreviewId = spec.id;
  const currentName = getCurrentMainHeroineName();

  overlay.querySelector('#galOverlayCurrentHeroine').textContent = currentName;
  overlay.querySelectorAll('.gal-select-col').forEach((colBtn) => {
    const sid = colBtn.dataset.galSpot;
    const preset = HEROINE_PRESETS.find((p) => p.id === sid);
    const isCurrentHeroine = preset
      ? isHeroinePresetActive(preset, currentName)
      : (sid === 'z_guest' && ['GLM娘', 'GLM娘（Z娘）', 'Z娘', '智譜娘'].includes(currentName));
    colBtn.classList.toggle('is-focused', sid === spec.id);
    colBtn.classList.toggle('is-active', isCurrentHeroine);
    colBtn.setAttribute('aria-pressed', isCurrentHeroine ? 'true' : 'false');
  });

  const dock = overlay.querySelector('#galSelectVnDock');
  if (dock) dock.style.setProperty('--spot-color', spec.color);
  const portrait = overlay.querySelector('#galDockPortrait');
  if (portrait) {
    portrait.src = spec.avatarPath || spec.stagePortrait || 'assets/portrait.webp';
    portrait.alt = spec.name;
  }
  const badge = overlay.querySelector('#galDockBadge');
  if (badge) {
    badge.textContent = spec.isDefault ? '官方預設女主' : `客串女主 · ${spec.badge}`;
    badge.style.setProperty('--spot-color', spec.color);
  }
  const nameEl = overlay.querySelector('#galDockName');
  if (nameEl) nameEl.textContent = spec.name;
  const titleEl = overlay.querySelector('#galDockTitle');
  if (titleEl) titleEl.textContent = spec.title;
  const traitsEl = overlay.querySelector('#galDockTraits');
  if (traitsEl) {
    const traits = Array.isArray(spec.traits) ? spec.traits : [];
    traitsEl.innerHTML = traits.map((t) => `<span class="gal-vn-trait">${t}</span>`).join('');
  }
  const quoteEl = overlay.querySelector('#galDockQuote');
  if (quoteEl) quoteEl.textContent = spec.quote;
  const descEl = overlay.querySelector('#galDockDesc');
  if (descEl) descEl.textContent = spec.desc;

  const isPreviewCurrentlyActive = isHeroineChipActive(spec, currentName);
  const isAtOpening = Boolean(document.getElementById('tab-story')?.classList.contains('story-empty') && document.getElementById('startStoryBtn'));
  const startNowBtn = overlay.querySelector('#galDockStartNowBtn');
  if (startNowBtn) {
    startNowBtn.hidden = !isAtOpening;
    startNowBtn.textContent = `✦ 以「${spec.name}」立即開局`;
  }

  const confirmBtn = overlay.querySelector('#galDockConfirmHeroineBtn');
  if (confirmBtn) {
    confirmBtn.disabled = isPreviewCurrentlyActive;
    confirmBtn.classList.toggle('is-current-state', isPreviewCurrentlyActive);
    if (isPreviewCurrentlyActive) {
      confirmBtn.textContent = `✓ 已是目前女主（${spec.name}）`;
    } else if (spec.id === 'z_guest') {
      confirmBtn.textContent = '切換「GLM娘（Z娘）」為本局女主';
    } else if (spec.isDefault) {
      confirmBtn.textContent = '切換回預設女主 Claude娘';
    } else {
      confirmBtn.textContent = `切換「${spec.name}」為本局女主`;
    }
  }
  const resetClaudeBtn = overlay.querySelector('#galDockResetClaudeBtn');
  if (resetClaudeBtn) {
    resetClaudeBtn.hidden = currentName === 'Claude娘' || currentName === '克勞德';
  }
}

function confirmGalOverlaySelection(spotId, { startAfter = false } = {}) {
  const spec = getGalSpotSpec(spotId);
  const targetArg = spec.id === 'z_guest' ? 'glm_z' : spec.id;
  const overlay = document.getElementById('galHeroineSelectOverlay');
  const confirmBtn = overlay?.querySelector('#galDockConfirmHeroineBtn');
  const startNowBtn = overlay?.querySelector('#galDockStartNowBtn');
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.textContent = '… 切換中';
  }
  if (startNowBtn) startNowBtn.disabled = true;
  Promise.resolve(switchMainHeroine(targetArg))
    .then((res) => {
      updateGalOverlayPreview(spec.id);
      if (res?.name) showHeroineToast(`✦ 本局女主角已切換為「${res.name}」`);
      setTimeout(() => {
        closeHeroineSelectOverlay();
        if (startAfter) {
          document.getElementById('startStoryBtn')?.click();
        }
      }, 140);
    })
    .finally(() => {
      updateGalOverlayPreview(activeGalPreviewId || spec.id);
      if (startNowBtn) startNowBtn.disabled = false;
    });
}

export function openHeroineSelectOverlay(initialSpotId = '') {
  const overlay = ensureHeroineSelectOverlay();
  if (!overlay) return null;
  overlay.hidden = false;
  const target = initialSpotId || getCurrentMainHeroineName();
  updateGalOverlayPreview(target);
  return overlay;
}

export function closeHeroineSelectOverlay() {
  const overlay = document.getElementById('galHeroineSelectOverlay');
  if (overlay) overlay.hidden = true;
}

function renderModalContent() {
  const modal = document.getElementById('mcStudioModal');
  if (!modal) return;
  const host = modal.querySelector('#mcPanelCast');
  if (!host) return;

  const snap = getSnapshot();
  const metaMap = multiCharStore.readMeta();
  const activeSet = new Set(snap.activeIds);
  const activeCards = snap.cards.filter((c) => activeSet.has(String(c.id)));
  const phoneSnap = typeof window !== 'undefined' ? window.__steinsPhone?.getStatusSnapshot?.() : null;
  const phoneEnabled = !phoneSnap || phoneSnap.enabled !== false;

  const chemistrySummary = activeCards.length >= 2
    ? `多角色連鎖反應啟動中：<strong>${snap.mainCharName}</strong> × ${activeCards.map((c) => `<strong>${c.name}</strong>`).join(' × ')} 將在劇情中互相對話、拉鋸並牽動 5 個選項分支！`
    : activeCards.length === 1
      ? `目前已啟用 <strong>${activeCards[0].name}</strong> 與 <strong>${snap.mainCharName}</strong> 同台；再多勾選 1 位角色或點擊「＋ 新增角色卡」，即可觸發三人以上群像化學反應。`
      : `目前僅 <strong>${snap.mainCharName}</strong> 單人登場；勾選下方任一角色卡或點擊「＋ 新增角色卡」，讓更多角色介入劇情！`;

  host.innerHTML = `
    <div class="mc-worldline-strip mc-phone-strip" id="mcPhoneStrip">
      <div class="mc-wl-info">
        <label class="mc-phone-toggle">
          <input id="mcPhoneEnableToggle" type="checkbox" ${phoneEnabled ? 'checked' : ''}>
          <span>📱 啟用手機互動功能（可隨時開關）</span>
        </label>
        <small>${phoneEnabled
          ? (phoneSnap?.lastActionSummary || '開啟中：手機回覆簡訊、接掛來電與傳訊會即時影響角色態度與劇情')
          : '已關閉：手機不會影響劇情、P 鍵停用且不跳簡訊通知'}</small>
      </div>
      <button id="mcOpenPhoneBtn" type="button" class="mc-btn mc-phone-strip-btn"${phoneEnabled ? '' : ' disabled'}>📱 開啟手機 (P)</button>
    </div>
    <div class="mc-heroine-strip" id="mcHeroineStrip">
      <div class="mc-heroine-strip-head">
        <strong>本局女主角切換</strong>
        <small>目前：<b>${snap.mainCharName}</b>（點選下方群像海報角色或名牌即可立即換角）</small>
      </div>
      ${renderHeroineGroupBannerHtml({ compact: true, currentName: snap.mainCharName })}
      <div class="heroine-chip-grid is-compact">
        ${getQuickHeroineChips().map((p) => {
          const active = isHeroineChipActive(p, snap.mainCharName);
          return `
            <button type="button" class="heroine-chip${active ? ' is-active' : ''}" data-hid="${p.id}" title="${p.tagline}" aria-pressed="${active ? 'true' : 'false'}">
              <img src="${p.avatarPath}" alt="${p.name}">
              <span>${p.isDefault ? 'Claude娘（預設）' : p.name}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
    <div class="mc-chemistry-banner">
      <div class="mc-chemistry-text">${chemistrySummary}</div>
      <button id="mcGoCreateBtn" type="button" class="mc-btn is-primary">＋ 新增角色卡</button>
    </div>
    <div id="mcCardsGrid" class="mc-cards-grid"></div>
  `;
  host.querySelectorAll('#mcHeroineStrip .heroine-chip').forEach((chip) => {
    chip.onclick = () => handleHeroineQuickClick(chip.dataset.hid, chip);
  });
  bindHeroineBannerHotspots(host.querySelector('#mcHeroineStrip'));
  host.querySelector('#mcGoCreateBtn').onclick = () => switchTab('create');
  host.querySelector('#mcPhoneEnableToggle').onchange = (e) => {
    window.__steinsPhone?.setEnabled?.(Boolean(e.target.checked));
    renderModalContent();
  };
  host.querySelector('#mcOpenPhoneBtn').onclick = () => {
    if (!phoneEnabled) return;
    closeModal();
    window.__steinsPhone?.open?.('mail');
  };

  const grid = host.querySelector('#mcCardsGrid');
  if (snap.cards.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'mc-empty';
    empty.innerHTML = `<p>尚未建立額外角色卡。你可以點右上角「＋ 新增角色卡」立即用 AI 娘範本生成，或在角色頁匯入 PNG / JSON 角色卡。</p>`;
    grid.appendChild(empty);
    return;
  }

  for (const card of snap.cards) {
    const isActive = activeSet.has(String(card.id));
    const meta = metaMap[card.id] || metaMap[card.name] || {};
    const weight = meta.plotWeight || 'medium';
    const rel = meta.relationToClaude || '與主角同台的夥伴';
    const hook = meta.plotHook || '';
    const aff = Number.isFinite(Number(meta.affinity)) ? Number(meta.affinity) : 50;
    const moodTag = phoneEnabled ? (meta.worldlineMood || '') : '';
    const butterflyNote = phoneEnabled ? (meta.lastButterflyNote || '') : '';

    const el = document.createElement('article');
    el.className = 'mc-char-item' + (isActive ? ' is-active' : '');
    el.innerHTML = `
      <div class="mc-char-top">
        <img class="mc-char-avatar" src="${card.avatar || meta.avatarPath || 'assets/portrait.webp'}" alt="">
        <div class="mc-char-info">
          <div class="mc-char-title-row">
            <strong>${card.name}</strong>
          </div>
          <div class="mc-char-badges">
            <span class="mc-badge">${isActive ? '同台啟用中' : '待機'}</span>
            ${moodTag ? `<span class="mc-mood-pill">${moodTag}</span>` : ''}
          </div>
          <p class="mc-char-tag">${card.tagline || '自訂角色卡'}</p>
        </div>
        <div class="mc-char-top-actions">
          <div class="mc-char-btn-row">
            <button type="button" class="mc-heroine-mini-btn" title="將 ${card.name} 設為本局女主角"${card.name === snap.mainCharName ? ' disabled' : ''}>${card.name === snap.mainCharName ? '目前女主' : '設為女主'}</button>
            ${phoneEnabled ? `<button type="button" class="mc-call-mini-btn" title="用手機撥號給 ${card.name}">📞 撥號</button>` : ''}
          </div>
          <label class="mc-toggle-pill">
            <input type="checkbox" ${isActive ? 'checked' : ''}>
            <span>參與劇情</span>
          </label>
        </div>
      </div>
      <div class="mc-char-meta-grid">
        <label>
          <span>劇情影響權重</span>
          <select class="mc-meta-weight">
            <option value="high"${weight === 'high' ? ' selected' : ''}>高（主導分支）</option>
            <option value="medium"${weight === 'medium' ? ' selected' : ''}>中（積極互動）</option>
            <option value="low"${weight === 'low' ? ' selected' : ''}>低（輔助登場）</option>
          </select>
        </label>
        <label>
          <span>對 ${snap.mainCharName} 關係立場</span>
          <input class="mc-meta-rel" type="text" maxlength="160" value="${rel.replace(/"/g, '&quot;')}">
        </label>
      </div>
      <label class="mc-meta-hook-wrap">
        <span>個人劇情伏筆／行動傾向</span>
        <input class="mc-meta-hook" type="text" maxlength="240" placeholder="設定角色當下想推動的事件目標" value="${hook.replace(/"/g, '&quot;')}">
      </label>
      <div class="mc-char-foot">
        <span>默契度 <b>${aff}/100</b>${meta.lastCoStarWith ? ` · 最近同框：${meta.lastCoStarWith}` : ''}</span>
        ${butterflyNote ? `<span class="mc-butterfly-note">🦋 ${butterflyNote}</span>` : (meta.lastQuote ? `<span class="mc-last-quote">「${meta.lastQuote}」</span>` : '')}
      </div>
    `;

    const dialBtn = el.querySelector('.mc-call-mini-btn');
    if (dialBtn) {
      dialBtn.onclick = () => {
        closeModal();
        window.__steinsPhone?.dialPartner?.(card.name);
      };
    }

    const heroineBtn = el.querySelector('.mc-heroine-mini-btn');
    if (heroineBtn && card.name !== snap.mainCharName) {
      heroineBtn.onclick = () => handleHeroineQuickClick(card, heroineBtn);
    }

    el.querySelector('.mc-toggle-pill input').onchange = (e) => {
      const checked = Boolean(e.target.checked);
      if (snap.fromLiveState && liveStateRef) {
        triggerNativeToggle(card) || (() => {
          const set = new Set((liveStateRef.characterCardIds || []).map(String));
          if (checked) set.add(String(card.id));
          else set.delete(String(card.id));
          liveStateRef.characterCardIds = [...set];
        })();
      } else {
        triggerNativeToggle(card);
      }
      setTimeout(() => {
        emitCastChanged('');
        renderModalContent();
      }, 60);
    };

    const saveMetaPatch = () => {
      multiCharStore.patchCardMeta(card.id, {
        relationToClaude: el.querySelector('.mc-meta-rel').value.trim(),
        plotWeight: el.querySelector('.mc-meta-weight').value,
        plotHook: el.querySelector('.mc-meta-hook').value.trim(),
      });
      if (card.name) {
        multiCharStore.patchCardMeta(card.name, {
          relationToClaude: el.querySelector('.mc-meta-rel').value.trim(),
          plotWeight: el.querySelector('.mc-meta-weight').value,
          plotHook: el.querySelector('.mc-meta-hook').value.trim(),
        });
      }
    };
    el.querySelector('.mc-meta-weight').onchange = saveMetaPatch;
    el.querySelector('.mc-meta-rel').onchange = saveMetaPatch;
    el.querySelector('.mc-meta-hook').onchange = saveMetaPatch;

    grid.appendChild(el);
  }
}

function openModal(initialTab = 'cast') {
  const modal = ensureModal();
  if (!modal) return;
  modal.hidden = false;
  switchTab(initialTab);
}

function closeModal() {
  const modal = document.getElementById('mcStudioModal');
  if (modal) modal.hidden = true;
}

function mountTriggers() {
  if (typeof document === 'undefined') return;
  const quickBar = document.getElementById('vnQuickBar');
  if (quickBar && !quickBar.querySelector('#vnQuickCharsBtn')) {
    const btn = document.createElement('button');
    btn.id = 'vnQuickCharsBtn';
    btn.type = 'button';
    btn.className = 'vn-quick-btn vn-quick-pc-btn';
    btn.textContent = '角色';
    btn.title = 'PC 多角色同台互動與新增角色卡（C）';
    btn.onclick = (e) => {
      e.stopPropagation();
      openModal('cast');
    };
    const hideBtn = quickBar.querySelector('#vnQuickHideUi');
    if (hideBtn) quickBar.insertBefore(btn, hideBtn);
    else quickBar.appendChild(btn);
  }

  const menuMain = document.querySelector('#gmMenuMain .game-menu-grid') || document.getElementById('gmMenuMain');
  if (menuMain && !document.getElementById('gmMenuMultiCharBtn')) {
    const menuBtn = document.createElement('button');
    menuBtn.id = 'gmMenuMultiCharBtn';
    menuBtn.type = 'button';
    menuBtn.className = 'game-menu-item';
    menuBtn.textContent = '👥　多角色同台與建卡';
    menuBtn.onclick = () => {
      document.getElementById('gameMenuCloseBtn')?.click();
      openModal('cast');
    };
    menuMain.appendChild(menuBtn);
  }

  const profileActions = document.getElementById('sheetAddCardBtn')?.parentElement;
  if (profileActions && !document.getElementById('sheetOpenMultiCharStudioBtn')) {
    const pBtn = document.createElement('button');
    pBtn.id = 'sheetOpenMultiCharStudioBtn';
    pBtn.type = 'button';
    pBtn.textContent = '✨ 多角關係工作台 / 進階建卡';
    pBtn.onclick = () => openModal('create');
    profileActions.appendChild(pBtn);
  }

  const profileHeading = document.getElementById('profileCharacterName');
  if (profileHeading && !document.getElementById('heroineSwitcherPanel')) {
    const panel = document.createElement('div');
    panel.id = 'heroineSwitcherPanel';
    panel.className = 'character-rename heroine-switcher-panel';
    panel.innerHTML = `
      <div class="heroine-switcher-head">
        <strong>主角設定（預設女主：Claude娘）</strong>
        <span class="heroine-switcher-sub">本遊戲預設主角為 Claude娘；點選群像海報中的角色或下方名牌可臨時體驗替換，隨時一鍵還原</span>
      </div>
      <button type="button" class="mc-btn" id="heroineSwitcherOpenGalleryBtn">角色界面</button>
      ${renderHeroineGroupBannerHtml({ compact: false, currentName: getCurrentMainHeroineName() })}
      <div class="heroine-chip-grid">
        ${getQuickHeroineChips().map((p) => `
          <button type="button" class="heroine-chip" data-hid="${p.id}" title="${p.tagline}">
            <img src="${p.avatarPath}" alt="${p.name}">
            <span>${p.isDefault ? 'Claude娘（預設）' : p.name}</span>
          </button>
        `).join('')}
      </div>
      <p id="heroineSwitchStatus" class="note" role="status" aria-live="polite"></p>
    `;
    panel.querySelectorAll('.heroine-chip').forEach((chip) => {
      chip.onclick = () => handleHeroineQuickClick(chip.dataset.hid, chip);
    });
    bindHeroineBannerHotspots(panel);
    const openGalleryBtn = panel.querySelector('#heroineSwitcherOpenGalleryBtn');
    if (openGalleryBtn) openGalleryBtn.onclick = () => openHeroineSelectOverlay();
    profileHeading.insertAdjacentElement('afterend', panel);
    refreshHeroineUiState();
  }

  const mountOpeningEntry = () => {
    const startAiRow = document.querySelector('#tab-story .start-panel .start-ai-row');
    if (!startAiRow || document.getElementById('openingHeroineSelector')) return;
    const currentName = getCurrentMainHeroineName();
    const box = document.createElement('div');
    box.id = 'openingHeroineSelector';
    box.className = 'opening-heroine-selector';
    const quickChips = getQuickHeroineChips();
    const orderedRoster = GAL_LOBBY_ROSTER.map((spot) => {
      const hid = spot.id === 'z_guest' ? 'glm_z' : spot.id;
      const chip = quickChips.find((p) => p.id === hid);
      return {
        hid,
        name: spot.name,
        title: spot.title,
        tagline: chip?.tagline || `${spot.name}｜${spot.title}`,
        avatarPath: spot.avatarPath || chip?.avatarPath || spot.stagePortrait || 'assets/portrait.webp',
        color: spot.color,
        chip,
      };
    });
    box.innerHTML = `
      <div class="opening-heroine-head">
        <span class="opening-style-label">本局女主角</span>
        <button type="button" class="mc-btn is-accent" id="openingHeroineGalleryBtn" title="開啟 8 位女主角選角大廳（快速鍵 K）">角色界面</button>
      </div>
      <div class="opening-heroine-spotlight" role="button" tabindex="0" aria-label="開啟角色選擇大廳（快速鍵 K）">
        <img id="openingHeroineAvatar" src="assets/ai-girls/claude-sunflower.jpg" alt="${currentName}">
        <div class="opening-heroine-meta">
          <b id="openingHeroineCurrentName">${currentName}</b>
          <small id="openingHeroineTagline">書庫守護者・官方預設女主</small>
        </div>
        <span class="opening-spotlight-cue" aria-hidden="true">切換</span>
      </div>
      <div class="opening-heroine-avatar-strip" role="group" aria-label="快速切換本局女主角">
        ${orderedRoster.map((item) => {
          const active = isHeroineChipActive(item.chip, currentName);
          return `
            <button type="button" class="opening-heroine-avatar-btn${active ? ' is-active' : ''}" data-hid="${item.hid}" data-hover-hint="${item.name}｜${item.title}" title="${item.tagline}" aria-label="切換為 ${item.name}" aria-pressed="${active ? 'true' : 'false'}" style="--spot-color:${item.color};">
              <img src="${item.avatarPath}" alt="${item.name}">
            </button>
          `;
        }).join('')}
        <button type="button" class="opening-heroine-avatar-btn is-custom-trigger" id="openingCustomHeroineBtn" data-hid="__custom__" data-hover-hint="＋ 自訂全新空白女主角與專屬立繪" title="建立專屬空白自訂角色" aria-label="建立專屬空白自訂角色">
          <span class="heroine-chip-plus" aria-hidden="true">＋</span>
        </button>
      </div>
      <p id="openingHeroineHoverHint" class="opening-heroine-hover-hint">點大卡開 8 人大廳（K），或點頭像切換 · 目前：${currentName}</p>
    `;
    const spotlight = box.querySelector('.opening-heroine-spotlight');
    if (spotlight) {
      spotlight.addEventListener('click', () => openHeroineSelectOverlay());
      spotlight.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHeroineSelectOverlay();
        }
      });
    }
    const hintEl = box.querySelector('#openingHeroineHoverHint');
    const resetHint = () => {
      if (hintEl) {
        hintEl.textContent = `點大卡開 8 人大廳（K），或點頭像切換 · 目前：${getCurrentMainHeroineName()}`;
      }
    };
    box.querySelectorAll('.opening-heroine-avatar-btn').forEach((btn) => {
      const hid = btn.dataset.hid;
      btn.addEventListener('mouseenter', () => {
        if (hintEl && btn.dataset.hoverHint) hintEl.textContent = btn.dataset.hoverHint;
      });
      btn.addEventListener('focus', () => {
        if (hintEl && btn.dataset.hoverHint) hintEl.textContent = btn.dataset.hoverHint;
      });
      btn.addEventListener('mouseleave', resetHint);
      btn.addEventListener('blur', resetHint);
      if (hid && hid !== '__custom__') {
        btn.onclick = () => handleHeroineQuickClick(hid, btn);
      }
    });
    box.querySelector('#openingCustomHeroineBtn')?.addEventListener('click', () => openBlankCharacterCreate());
    const openingGalleryBtn = box.querySelector('#openingHeroineGalleryBtn');
    if (openingGalleryBtn) openingGalleryBtn.onclick = () => openHeroineSelectOverlay();
    startAiRow.insertAdjacentElement('beforebegin', box);
    refreshHeroineUiState();
  };
  mountOpeningEntry();
  setTimeout(mountOpeningEntry, 1200);

  // 設定頁入口：角色界面只在開局與設定提供，故事畫面不再放置圖標按鈕。
  const mountSettingsEntry = () => {
    const body = document.querySelector('.vn-settings-section[data-section="visual"] .vn-settings-body');
    if (!body || document.getElementById('settingsHeroineSelectBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'settingsHeroineSelectBtn';
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.textContent = '角色界面';
    btn.onclick = () => openHeroineSelectOverlay();
    body.appendChild(btn);
  };
  mountSettingsEntry();
  setTimeout(mountSettingsEntry, 1200);
  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => {
      mountOpeningEntry();
      if (document.getElementById('settingsHeroineSelectBtn')) { obs.disconnect(); return; }
      mountSettingsEntry();
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
  const settingsTab = document.querySelector('.tab-btn[data-tab="settings"]');
  if (settingsTab && settingsTab.dataset.mcSettingsEntryBound !== '1') {
    settingsTab.dataset.mcSettingsEntryBound = '1';
    settingsTab.addEventListener('click', () => setTimeout(mountSettingsEntry, 0));
  }
}

function installKeys() {
  if (typeof window === 'undefined' || document.documentElement.dataset.mcKeysBound === '1') return;
  document.documentElement.dataset.mcKeysBound = '1';
  window.addEventListener(
    'keydown',
    (e) => {
      const galOverlay = document.getElementById('galHeroineSelectOverlay');
      if (galOverlay && !galOverlay.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeHeroineSelectOverlay();
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopImmediatePropagation();
          const curIdx = Math.max(0, GAL_LOBBY_ROSTER.findIndex((s) => s.id === activeGalPreviewId));
          const step = e.key === 'ArrowRight' ? 1
            : e.key === 'ArrowLeft' ? -1
            : e.key === 'ArrowDown' ? 4 : -4;
          const next = GAL_LOBBY_ROSTER[(curIdx + step + GAL_LOBBY_ROSTER.length) % GAL_LOBBY_ROSTER.length];
          if (next) {
            updateGalOverlayPreview(next.id);
            galOverlay.querySelector(`.gal-select-col[data-gal-spot="${next.id}"]`)?.focus?.();
          }
          return;
        }
        if (/^[1-8]$/.test(String(e.key || ''))) {
          const picked = GAL_LOBBY_ROSTER[Number(e.key) - 1];
          if (picked) {
            e.preventDefault();
            e.stopImmediatePropagation();
            updateGalOverlayPreview(picked.id);
            galOverlay.querySelector(`.gal-select-col[data-gal-spot="${picked.id}"]`)?.focus?.();
          }
          return;
        }
        if (e.key === 'Enter') {
          const tag = String(e.target?.tagName || '').toUpperCase();
          if (tag !== 'BUTTON' || e.target?.classList?.contains('gal-select-col')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            confirmGalOverlaySelection(activeGalPreviewId);
          }
        }
        return;
      }
      const modal = document.getElementById('mcStudioModal');
      if (modal && !modal.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeModal();
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.stopPropagation();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = String(e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const tab = document.getElementById('tab-story');
      if (!tab || tab.hidden || !tab.classList.contains('active')) return;
      if (document.querySelector('#gameMenu:not([hidden]), #storyExitScreen:not([hidden]), #pcDeviceModal:not([hidden]), #vnShortcutsModal:not([hidden])')) return;
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        openModal('cast');
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        openHeroineSelectOverlay();
      }
    },
    true,
  );
}

function installPhoneSyncListener() {
  if (typeof window === 'undefined' || document.documentElement.dataset.mcSteinsBound === '1') return;
  document.documentElement.dataset.mcSteinsBound = '1';
  window.addEventListener('phone:action-impact', (e) => {
    applyButterflyEffectsToStore(e?.detail || {});
  });
  window.addEventListener('phone:toggle-changed', () => {
    const modal = document.getElementById('mcStudioModal');
    if (modal && !modal.hidden && activeStudioTab === 'cast') {
      renderModalContent();
    }
  });
  window.addEventListener('heroine:changed', () => {
    refreshHeroineUiState();
  });
}

let lastObservedHeroineName = '';

function syncHeroineNameIfChanged() {
  const current = getCurrentMainHeroineName();
  if (current !== lastObservedHeroineName) {
    lastObservedHeroineName = current;
    refreshHeroineUiState();
  }
}

function init() {
  if (typeof document === 'undefined') return;
  registerMultiCharPlugin();
  mountTriggers();
  installKeys();
  installPhoneSyncListener();
  syncHeroineNameIfChanged();
  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => {
      registerMultiCharPlugin();
      mountTriggers();
      syncHeroineNameIfChanged();
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}

if (typeof window !== 'undefined') {
  window.__multiCharStudio = {
    open: openModal,
    close: closeModal,
    openHeroineSelect: openHeroineSelectOverlay,
    closeHeroineSelect: closeHeroineSelectOverlay,
    buildCharaCardJsonPayload,
    buildMultiCharDirectives,
    buildHeroineProfileText,
    applyButterflyEffectsToStore,
    switchMainHeroine,
    resetMainHeroineToClaude,
    HEROINE_PRESETS,
    HEROINE_GROUP_HOTSPOTS,
    patchCardMeta: (idOrName, patch) => multiCharStore.patchCardMeta(idOrName, patch),
    store: multiCharStore,
  };
}
