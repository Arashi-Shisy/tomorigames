# みんなの まち

[お店、5人の家、学習机とかくれんぼ](WORLD.md)を含む現在の地図には、上下の通りに11か所ずつの行き先があります。買い物は「おみせ」、陳列と販売は「じぶんの おみせ」、配達は各住人の家でできます。

- 目的は、いつもの街で行き先や一緒に遊ぶ子を見つけられるようにすること。
- 中央の赤い屋根の家と、前の道にいる黄色い服のともりを視線の中心にする。
- 建物はタップですぐ入れ、ともりをドラッグして入口で離しても入れる。道はタップで移動、街は横にスクロールできる。
- 道を歩く5人はタップで家に招ける。プリンはのんびり、マフィンは少し早く歩く。家の「よぶ」からも招ける。
- ゲームでは各ゲームの遊びを主役にし、操作・登場人物は各仕様のまま。ホームボタンで直前の街に戻る。

街で住人を選ぶと「プレゼント」から手持ちの品を渡せる。家と共通の give 操作で、所持数、おなか、しあわせと受け取り記録を更新する。

## 住人の一日

5人は好みの施設を回り、到着すると14〜23秒ほど過ごす。プリンはプリンづくり、マフィンはお菓子づくり、コアラはお買い物、ゾウはつみき、シマウマは公園遊びから始める。上下の通りの移動には地図の交差点を使い、同じ施設に着いた2人はおしゃべりする。動きを減らす設定では移動中のアニメーションを省く。

次の行き先には端末の時刻も影響する。朝はお店、昼と夕方は食堂、15時台は自分のお店、夜はそれぞれの家で休む機会が増える。おなかがすいたら食べ物を探し、さみしいときは公園へ向かう。おうちに招いた子は街での表示と自動合流の対象から外れる。

公園にいる子は入園時から遊びに参加する。自分のお店の前にいる子は先に接客できる。棚に好物があると立ち寄りやすく、入店時にその品を先に選ぶ。住人が歩いたり休んだりしても、持ち物・コイン・お世話の値は変わらない。街の行動はタブ内で進み、再読み込みやプレイヤー交代で最初から始まる。

## こうえん

街の上の通りにある公園（`#/park`）で散歩とボール遊び、ピクニックができる。看板は既存の `town/hide.webp`、背景は `hide/scene1.webp` を使う。シートとボールはCSSで描画。公園の参加者とお皿は滞在中のみ保持し、食事は持ち物と共通の give 操作で保存する。

## 車

右下の「のる」で車に乗る。道を押す、車をドラッグする、矢印で通りを進む操作が使える。建物から戻っても乗ったまま。「おりる」で歩きに戻る。車は自作SVG。左右の向きは車体だけを切り替え、ともりの絵は反転しない。

## 訪問

同じタブで画面を行き来しても、招いた子は10分間家で遊ぶ。部屋ごとにともりとゲスト2人まで。街から新しく招くときに満員なら空いた部屋へ一緒に移る。家にいる子を別の部屋から呼ぶと、訪問の終了時刻は変えずに今の部屋へ移す。満員なら先頭の子と入れ替える。滞在中も家具の利用は従来の3分単位。訪問は起動中だけの状態で、再読み込みや名前の切り替えで街に戻る。セーブ項目の追加はない。

## 画面

地図は背景・道・建物・キャラクターを同じ倍率で描く。縦画面でも建物と住人に指で触れられる大きさを保ち、地図内のみスクロールする。看板は絵と一体の操作領域で、文字はHTMLで重ねる。動きを減らす設定では案内役を道に停める。

## 街の画像

2026年12月28日、内蔵の Image Gen で作成。生成順にシートの左上から右下へ、次の名前で `src/art/town/` に WebP として格納。

### 建物 A

`snow, room, pudding, hide, shop, factory, doctor, delivery, kindergarten`

> Square transparent PNG game sprite atlas, exactly NINE isolated different cute little buildings/landmarks in regular 3 columns x 3 rows, equally sized cells, no grid lines, no touching. Precise centered composition in each cell, 10% transparent padding on every side of each sprite, full silhouettes. Original Japanese picture book village for kids. Hand-drawn detailed gouache and colored pencil illustration with warm bold cocoa outlines, sunny creamy highlights, bright candy colors, charming slightly chunky rounded toy shapes. Each storefront faces directly toward camera, viewed from slightly above, door visible centered on bottom edge, cohesive look, slightly wider than tall. Each has unique architecture with large recognizable sculpted symbol integrated into roof, colorful window trims, tiny flowers, small shrubs at foundation. No people or animals, no lettering no text no UI no badges no frames, absolutely no backdrop no sky no roads, no white outlines. Contents in precise reading order:
> Row 1: miniature snowy mountain peaks with snowman and tiny red cable car, red tiled cozy cottage home with heart attic window and picket fence, golden caramel custard pudding shaped cafe with huge flan and cherry on top and yellow striped awning. Row 2: leafy park playground with rainbow slide and swings, mint and cream general store with striped awning and basket of fruit, pink candy factory with donut and candy chimneys. Row 3: white clinic with coral heart and medical plus on top, blue post office with giant envelope on roof and red post box, sunny pastel kindergarten building with rainbow arch and flag.

### 建物 B

`shoot, study, workshop, dance, blocks, sorting, bath, bedtime, meal`

> Square transparent PNG game sprite atlas, exactly NINE isolated different cute little buildings/landmarks in regular 3 columns x 3 rows, equally sized cells, no grid lines, no touching. Precise centered composition in each cell, 10% transparent padding on every side of each sprite, full silhouettes. Original Japanese picture book village for kids. Hand-drawn detailed gouache and colored pencil illustration with warm bold cocoa outlines, sunny creamy highlights, bright candy colors, charming slightly chunky rounded toy shapes. Each storefront faces directly toward camera, viewed from slightly above, door visible centered on bottom edge, cohesive look, slightly wider than tall. Each has unique architecture with large recognizable sculpted symbol integrated into roof, colorful window trims, tiny flowers, small shrubs at foundation. No people or animals, no lettering no text no UI no badges no frames, absolutely no backdrop no sky no roads, no white outlines. Contents in precise reading order:
> Row 1: purple observatory with big rocket and stars, pale yellow schoolhouse with clock tower and open book, wooden furniture workshop with hammer and rocking horse. Row 2: concert theater with red curtains and golden music notes on top, castle made from colorful wooden toy blocks, bright parcel sorting depot with a conveyor of boxes and a friendly toy robot roof. Row 3: Japanese hot spring bathhouse with steam and yellow rubber duck, sleepy hollow treehouse with crescent moon and pillow, cozy red gingham diner with giant omelette rice plate and a spoon and fork.

### 背景

`meadow`

> Wide landscape background for a hand-painted Japanese children's village game, 2:1 panoramic scene. Beautiful cheerful sunny spring day original illustration in textured colored pencils and gouache. Top 20% ONLY is a narrow strip of light cyan blue sky with wispy puffy white clouds, faint pastel rainbow arch, distant tiny blue-green rolling mountains and forest. Horizon at y=20 percent! Thin line of lush low rounded treetops and bushes in yellow-green, forest green, mint green at horizon. The entire remaining LOWER 80 percent is a huge completely empty FLAT open grassy lawn viewed from above, bright soft light spring green, warm sunny, subtle hand colored texture, tiny scattered sparse tufts of grass and occasional little clusters of miniature white daisies and tiny yellow buttercups. Uniformly light meadow from left to right going off both edges, for a repeating backdrop. No large objects on the grass, no perspective lines, no borders, no shadows. Absolutely no paths or roads or water, no houses, characters, animals, text, signage or UI.

### 街路

`tree, cherry, firs, fountain, fence, lamp, flowers, balloon, pond`

> Transparent game sprite atlas, exactly NINE isolated different cute little outdoor props in regular 3 columns x 3 rows, equally sized cells, no grid lines, no touching. Precise centered composition in each cell, 12% transparent padding on every side of each sprite, full silhouettes. Original Japanese picture book village for kids. Hand-drawn detailed gouache and colored pencil illustration with warm bold cocoa outlines, sunny creamy highlights, bright candy colors, charming slightly chunky rounded toy shapes. Seen frontally, viewed from slightly above. No people or animals, no lettering no text no UI no badges no frames, absolutely no backdrop no sky no roads, no white outlines. Row 1: large lush rounded green deciduous tree, pink cherry blossom tree, pair of soft evergreen fir trees. Row 2: two-tier white round plaza fountain with cascading blue water, little white picket fence with multicolor tulips at its foot, cozy street lamp with a green metal post and hanging flower baskets. Row 3: beautiful round flowerbed of colorful daisies, red and ivory striped hot air balloon with tiny basket, tiny round blue pond with pink water lilies and reeds.
