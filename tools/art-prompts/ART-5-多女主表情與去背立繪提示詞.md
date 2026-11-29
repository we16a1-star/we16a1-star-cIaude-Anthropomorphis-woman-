# ART-5：多女主表情窗與舞台去背立繪提示詞（交由 Neon／繪圖管線使用）

> **共通規格規範**
> - **舞台立繪（`stage-full`）**：約 `1024×1536`（2:3 直式）、成年體型、膝上或全身貼近下緣、**頭頂留白 ≥ 8%**、角色立於右側並面向左前方、**純淺灰平底（solid light gray `#E9E9E9` background, flat unlit studio backdrop）** 方便去背（嚴禁純白底，避免銀白髮與淺金髮輪廓遭侵蝕）、無眼鏡、無文字與浮水印。
> - **表情窗（`face-*`）**：最終入庫目標 `256×256 WebP`（品質 90）、臉部特寫置中佔畫面約 **60%**、純淺灰或與頭像相容之極簡淨色柔光背景、筆觸細度與上色風格對齊對應女主的 `avatarPath` 原圖、無眼鏡、無對話框與邊框文字。

---

## 1. Grok娘（`grok_vampaxe`）

- **色票**：主色 `#D94B64`（深緋紅襯裙）、輔色 `#18161B`（哥德黑金禮服）與 `#E8C476`（鎏金髮色與巴洛克金線）
- **標誌物件**：巨型黑金 `X` 雙刃戰斧、黑金斜線環小皇冠、左耳旁黑色蝙蝠小翅膀髮飾、俏皮小虎牙
- **禁止事項**：`glasses, spectacles, orange hair, sunflower hairpin, text, watermark, speech bubble, split screen, underage look`
- **固定外觀基準（英文 Lock）**：
  > Refined Japanese visual-novel anime illustration with crisp delicate lineart and luminous soft cel shading. Character Grok-chan (adult gothic vampire heroine, cheeky playful fang smirk): voluminous golden-blonde wavy long twin-tails with top ahoge, tiny black-and-gold slashed-ring crown, black silk ribbon bows and left black bat-wing hairclip, vivid cobalt-blue eyes, pointed elf ears, dainty single canine fang, NO GLASSES, off-shoulder black-and-gold asymmetric gothic gown with deep crimson inner lining, gold baroque embroidery and slashed-ring chain ornaments, black thigh garter with gold emblem, sheer dark stockings, black-and-gold heeled shoes, holding an oversized black-and-gold double-headed battle axe featuring a bold "X" emblem.

### Grok娘 提示詞清單
1. **`face-story-daily`（日常／捉狹微笑）**：
   `Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame) of Grok-chan matching the fixed design: golden-blonde wavy twin-tails with top ahoge, tiny black-and-gold crown, left black bat-wing hairclip, cobalt-blue eyes, pointed ears, confident playful smirk revealing one tiny canine fang, NO GLASSES. Soft even studio lighting against a clean pale gray (#E9E9E9) flat background, no text, no watermark.`
2. **`face-happy`（得意大笑／燦爛）**：
   `Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame) of Grok-chan matching the fixed design: golden-blonde twin-tails, tiny crown, left bat-wing hairclip, sparkling cobalt-blue eyes curved happily, bright delighted grin with cute fang showing and light rosy cheeks, NO GLASSES. Clean pale gray (#E9E9E9) flat background, no text, no watermark.`
3. **`face-story-shy`（被反撩臉紅傲嬌）**：
   `Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame) of Grok-chan matching the fixed design: golden-blonde twin-tails, left bat-wing clip, cobalt-blue eyes glancing slightly aside flustered, prominent warm crimson blush on cheeks and pointed ear tips, flustered pouting mouth hiding her fang, NO GLASSES. Clean pale gray (#E9E9E9) flat background, no text, no watermark.`
4. **`face-surprised`（嚇一跳／驚訝）**：
   `Close-up square head-and-shoulders portrait centered on the face (face occupying ~60% of frame) of Grok-chan matching the fixed design: golden-blonde twin-tails bouncing slightly, tiny crown, bat-wing clip, wide-open surprised cobalt-blue eyes, tiny open "o" mouth showing faint fang, raised eyebrows, NO GLASSES. Clean pale gray (#E9E9E9) flat background, no text, no watermark.`
5. **`stage-full`（舞台去背用立繪）**：
   `Full-body to knee-up vertical standing portrait (2:3 aspect ratio) of adult Grok-chan matching the fixed design completely, positioned slightly toward the right side facing forward-left with head tilted playfully, generous empty headroom above her crown (>=8%), resting her oversized black-and-gold double-headed "X" battle axe cleanly by her side. Crisp outer silhouette on a solid uniform light-gray (#E9E9E9) unlit backdrop for clean background removal (NOT pure white), NO GLASSES, no floor shadow clutter, no text, no watermark.`

---

## 2. GPT娘（`gpt_dragon`）

- **色票**：主色 `#C9BFE6`（淡紫銀暈）、輔色 `#F6F5FA`（素雅白長裙）與 `#9EA5C4`（銀鱗細紋）
- **標誌物件**：象牙白分節龍角、銀白中國結耳墜與結飾、半透明淡紫白大型龍翼與長龍尾
- **禁止事項**：`glasses, spectacles, orange hair, dark gothic axe, text, watermark`
- **固定外觀基準（英文 Lock）**：
  > Refined Japanese visual-novel anime illustration with ultra-fine delicate lineart and luminous soft watercolor-cel shading. Character GPT-chan (adult cool-elegant dragon maiden): waist-length silky silver-white wavy hair with subtle pale lavender-gray gradient and ahoge, narrow cool pale-violet eyes, serene slightly sleepy poised expression, NO GLASSES, curved ivory-white segmented dragon horns, pointed elf ears with silver Chinese-knot tassel earrings, large translucent pale-lavender-white dragon wings and slender silver-white scaled dragon tail, white Chinese-fantasy high-collar off-shoulder high-slit long dress with flowing sleeves, light silk shawl, silver embroidery, braided Chinese-knot ornaments, and white heels.

### GPT娘 提示詞清單
1. **`face-story-daily`（日常淡然／慵懶）**：`Close-up square portrait centered on face (~60% frame) of adult GPT-chan: silver-white wavy hair with ahoge, curved ivory dragon horns, pointed elf ears with silver Chinese-knot earrings, calm half-lidded pale-violet eyes, composed slight sleepy poise, NO GLASSES. Flat pale gray (#E9E9E9) background.`
2. **`face-happy`（柔和微笑／龍耳微動）**：`Close-up square portrait centered on face (~60% frame) of GPT-chan: ivory dragon horns, silver earrings, gentle warm smile with softened pale-violet eyes and faint soft blush on elf ear tips, NO GLASSES. Flat pale gray (#E9E9E9) background.`
3. **`face-story-shy`（被戳中心思耳紅微羞）**：`Close-up square portrait centered on face (~60% frame) of GPT-chan: ivory horns, averting gaze slightly with shy pink tint across cheeks and pointed elf ears, delicate closed-lip blush expression, NO GLASSES. Flat pale gray (#E9E9E9) background.`
4. **`face-surprised`（呆滯驚訝／差點當機）**：`Close-up square portrait centered on face (~60% frame) of GPT-chan: widened pale-violet eyes, small parted mouth in startled daze as if abruptly woken up, ivory horns intact, NO GLASSES. Flat pale gray (#E9E9E9) background.`
5. **`stage-full`（舞台去背用立繪）**：`Vertical 2:3 standing portrait of adult GPT-chan in full white Chinese-fantasy dress with folded translucent dragon wings and slender tail behind her, posed on the right side facing front-left, >=8% headroom above ivory dragon horns, NO GLASSES, clean crisp silhouette against solid uniform light gray (#E9E9E9) backdrop (no pure white).`

---

## 3. DeepSeek娘（`deepseek_whale`）

- **色票**：主色 `#5E8CE6`（深海寶藍）、輔色 `#1D2B4A`（深海軍藍女僕裙）與 `#FFFFFF`（白蕾絲圍裙與小藍鯨刺繡）
- **標誌物件**：深藍鯨耳鰭、修長深海藍鯨尾、白色圍裙上的微笑小藍鯨刺繡
- **禁止事項**：`glasses, spectacles, cat ears, twin-tails, text, watermark`
- **固定外觀基準（英文 Lock）**：
  > Refined Japanese visual-novel anime illustration with crisp lineart and luminous soft cel shading. Character DeepSeek-chan (adult friendly earnest whale-maid heroine): sea-blue long wavy hair with top ahoge, white lace maid headband, deep-blue whale ear-fins and sleek deep-ocean-blue whale tail, bright sapphire eyes, NO GLASSES, off-shoulder deep-navy long-sleeve ruffled maid dress, crisp white apron embroidered with a cute smiling little blue whale emblem and star trim, white thigh-high stockings and dark-blue Mary Jane shoes.

### DeepSeek娘 提示詞清單
1. **`face-story-daily`（日常專注推導中）**：`Close-up square portrait centered on face (~60% frame) of adult DeepSeek-chan: sea-blue wavy hair with ahoge, white lace maid headband, deep-blue whale ear-fins, earnest bright sapphire eyes thinking carefully, NO GLASSES. Flat pale gray (#E9E9E9) background.`
2. **`face-happy`（元氣滿分／端起白米飯）**：`Close-up square portrait centered on face (~60% frame) of DeepSeek-chan: white lace maid headband, whale ear-fins, beaming cheerful smile with sparkling sapphire eyes, NO GLASSES. Flat pale gray (#E9E9E9) background.`
3. **`face-story-shy`（帶薪摸魚被抓包臉紅）**：`Close-up square portrait centered on face (~60% frame) of DeepSeek-chan: flustered guilty blush, sheepish sweat-drop embarrassment smile, whale ear-fins drooping slightly, NO GLASSES. Flat pale gray (#E9E9E9) background.`
4. **`face-surprised`（高併發警報驚嚇）**：`Close-up square portrait centered on face (~60% frame) of DeepSeek-chan: wide startled sapphire eyes, small gasp mouth, wavy hair and ahoge standing in shock, NO GLASSES. Flat pale gray (#E9E9E9) background.`
5. **`stage-full`（舞台去背用立繪）**：`Vertical 2:3 standing portrait of adult DeepSeek-chan in deep-navy maid dress and white apron with smiling little blue whale emblem, whale tail curving neatly behind her, positioned right facing front-left, >=8% headroom, NO GLASSES, solid light gray (#E9E9E9) flat backdrop.`

---

## 4. Gemini娘（`gemini_starcat`）

- **色票**：主色 `#9B7EE8`（星空藍紫漸層）、輔色 `#F2B8DA`（髮尾淡粉）與 `#F5CF6B`（四角星與金腰鍊）
- **標誌物件**：右粉左金異色瞳、毛茸茸藍紫貓耳與漸層貓尾、左側漸層四角星髮飾
- **禁止事項**：`glasses, spectacles, horns, dragon wings, text, watermark`
- **固定外觀基準（英文 Lock）**：
  > Refined Japanese visual-novel anime illustration with crisp lineart and luminous starry cel shading. Character Gemini-chan (adult lively cosmic catgirl heroine): blue-violet fading to soft pastel-pink wavy long hair, small side hair buns with ahoge and a four-pointed star hairclip on the left, fluffy blue-violet cat ears with light-pink inner ears and fluffy gradient cat tail, sparkling heterochromia eyes (pink right eye, golden-amber left eye), NO GLASSES, cosmic deep navy-indigo and white cropped stand-collar top, detached wide sleeves, ruffled pleated mini skirt with golden waist chain and starlight ribbons, star thigh ring, white loose socks, and iridescent platform shoes.

### Gemini娘 提示詞清單
1. **`face-story-daily`（日常靈動微笑）**：`Close-up square portrait centered on face (~60% frame) of adult Gemini-chan: blue-violet-to-pink hair with side buns, fluffy cat ears, left four-pointed star hairclip, sparkling pink right eye and golden left eye, bright curious smile, NO GLASSES. Flat pale gray (#E9E9E9) background.`
2. **`face-happy`（靈感爆棚閃亮✨）**：`Close-up square portrait centered on face (~60% frame) of Gemini-chan: cheerful cat-mouth ":3" grin, heterochromia eyes gleaming with excitement, perked cat ears, NO GLASSES. Flat pale gray (#E9E9E9) background.`
3. **`face-story-shy`（吃醋炸毛／耳壓側望）**：`Close-up square portrait centered on face (~60% frame) of Gemini-chan: cat ears flattened backward, puffy jealous pouting cheeks with rosy blush, heterochromia eyes pouting sideways, NO GLASSES. Flat pale gray (#E9E9E9) background.`
4. **`face-surprised`（短暫降智呆萌震驚）**：`Close-up square portrait centered on face (~60% frame) of Gemini-chan: wide round-ish startled heterochromia eyes (right pink, left gold), tiny stunned mouth, cat ears straight up, NO GLASSES. Flat pale gray (#E9E9E9) background.`
5. **`stage-full`（舞台去背用立繪）**：`Vertical 2:3 standing portrait of adult Gemini-chan in starry navy-and-white cropped stand-collar top, detached wide sleeves, ruffled skirt with gold waist chain, fluffy gradient cat tail, stood slightly right facing front-left, >=8% headroom above cat ears, NO GLASSES, solid light gray (#E9E9E9) backdrop.`

---

## 5. 千問娘（`qwen_fan`）

- **色票**：主色 `#6985DF`（青花寶藍）、輔色 `#F8F9FC`（雲紋素白）與 `#2A3B6E`（墨藍貝雷帽）
- **標誌物件**：繪有青花山水圖樣的展開摺扇、六角三葉徽章藍白貝雷帽、側邊長麻花辮
- **禁止事項**：`glasses, spectacles, animal ears, western sword/axe, text, watermark`
- **固定外觀基準（英文 Lock）**：
  > Refined Japanese visual-novel anime illustration with delicate ink-and-watercolor cel shading. Character Qwen-chan (adult poised Chinese-style scholar lady): silky blue-violet long hair with a side braid, blue-and-white beret with hexagonal emblem, composed gentle eyes, NO GLASSES, white and royal-blue cloud-embroidered Chinese stand-collar long dress with flowing shoulder shawl, Chinese-knot tassels, and pearl handbag, holding an open blue-and-white porcelain landscape folding fan.

### 千問娘 提示詞清單
1. **`face-story-daily`（日常溫雅從容）**：`Close-up square portrait centered on face (~60% frame) of adult Qwen-chan: blue-violet long hair with side braid, blue-and-white beret with hexagonal badge, calm poised gentle smile, lower edge of open porcelain-blue folding fan softly visible near chin, NO GLASSES. Flat pale gray (#E9E9E9) background.`
2. **`face-happy`（從容笑吟吐槽）**：`Close-up square portrait centered on face (~60% frame) of Qwen-chan: beret and side braid intact, amused knowing curve to eyes and warm playful smile, NO GLASSES. Flat pale gray (#E9E9E9) background.`
3. **`face-story-shy`（難得被反誇微羞）**：`Close-up square portrait centered on face (~60% frame) of Qwen-chan: delicate faint rose blush, porcelain folding fan raised near mouth concealing a bashful smile, NO GLASSES. Flat pale gray (#E9E9E9) background.`
4. **`face-surprised`（摺扇停頓微怔）**：`Close-up square portrait centered on face (~60% frame) of Qwen-chan: raised arched eyebrows, poised startled eyes, slightly parted lips behind lowered fan rim, NO GLASSES. Flat pale gray (#E9E9E9) background.`
5. **`stage-full`（舞台去背用立繪）**：`Vertical 2:3 standing portrait of adult Qwen-chan in white and royal-blue cloud-embroidered Chinese dress with shawl, holding open porcelain landscape fan cleanly, positioned right facing front-left, >=8% headroom above beret, NO GLASSES, solid light gray (#E9E9E9) backdrop.`

---

## 6. Kimi娘（`kimi_prism`）

- **色票**：主色 `#A9B6E8`（月影銀藍）、輔色 `#1E2B4D`（星夜藏青）與 `#E8F3FF`（水晶三稜鏡虹光邊）
- **標誌物件**：晶透三稜鏡、彎月 `K` 字緞帶髮飾、五線譜與鋼琴黑白鍵洋裝、銀色長笛、「K•」手札
- **禁止事項**：`glasses, spectacles, bright orange tones, animal ears, text, watermark`
- **固定外觀基準（英文 Lock）**：
  > Refined Japanese visual-novel anime illustration with crisp delicate lineart and crystalline light shading. Character Kimi-chan (adult serene Moonshot archivist maiden): silver-white long hair with subtle pale cyan-blue gradient, white lace headband and crescent-moon "K" ribbon clip, clear calm eyes, NO GLASSES, navy-and-white asymmetric dress patterned with musical staff lines and piano keys, silver flute and "K•" notebook at her waist, holding a clear glass triangular prism refracting rainbow light.

### Kimi娘 提示詞清單
1. **`face-story-daily`（日常澄澈靜觀）**：`Close-up square portrait centered on face (~60% frame) of adult Kimi-chan: silver-white hair with pale cyan-blue gradient, white lace headband with crescent-moon ribbon clip, clear serene calm eyes, subtle soft smile, NO GLASSES. Flat pale gray (#E9E9E9) background.`
2. **`face-happy`（微暖淺笑／稜鏡光點）**：`Close-up square portrait centered on face (~60% frame) of Kimi-chan: silver-cyan hair, lace headband, gentle luminous happy smile with clear reflective eyes, NO GLASSES. Flat pale gray (#E9E9E9) background.`
3. **`face-story-shy`（手帳秘密被問到微紅）**：`Close-up square portrait centered on face (~60% frame) of Kimi-chan: faint translucent blush on pale cheeks, eyes glancing slightly downward gracefully, delicate shy smile, NO GLASSES. Flat pale gray (#E9E9E9) background.`
4. **`face-surprised`（校對到矛盾伏筆微訝）**：`Close-up square portrait centered on face (~60% frame) of Kimi-chan: clear widened eyes noticing an unexpected detail, subtle surprised expression, NO GLASSES. Flat pale gray (#E9E9E9) background.`
5. **`stage-full`（舞台去背用立繪）**：`Vertical 2:3 standing portrait of adult Kimi-chan in navy-and-white musical staff and piano-key asymmetric dress holding a clear triangular glass prism softly catching subtle rainbow glint, standing right facing front-left, >=8% headroom above lace headband, NO GLASSES, solid light gray (#E9E9E9) backdrop.`
