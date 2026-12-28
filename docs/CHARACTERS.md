# キャラクター実装ルール

`Characters/` にユーザーが置いた仕様書と6枚の設定画を、アプリ制作で使いやすい形に整理したものです。キャラクターを描く・動かす・新しい画像を作る前に原本を確認してください。

## 資料の位置づけ

- 文章の原本は `Characters/ポムポムプリンとマフィン_3Dキャラクター仕様定義書 (1).md`（教材用試案 v0.2、2026年12月20日）。1章は公式情報と図版の観察、2章以降の寸法・色・動き・テストは教材独自の設計案です。**公式のキャラクター規格ではありません。**
- 原本の3Dリギング案は、今後の全ゲームを3Dで作る指定ではありません。2D・3Dいずれを採る場合も、外見の識別点と性格を表す動きを守ります。
- 画像は各キャラクターの三面図、表情集、ポーズ集の計6枚です。仕様書とシートの表示が違う場合は差を記録し、勝手に「公式正解」を決めない。アプリ用の最終デザインは、ユーザーの希望と実機での見え方で決めます。
- `Characters/` は開発時の参照元です。元画像や仕様書を直接編集しない。現在は `public/` に含めていません。Git に入るため、公開リポジトリへ push する前に公開可否を確認します。

## 資料一覧

### ともりGames の使用素材

2026年12月20日制作。ユーザー提供の設定画をもとに Image Gen で作成した WebP を `src/art/` で管理します。表情とポーズはゲームに合わせた差分です。

| ファイル | 内容と参照 |
| --- | --- |
| `hosts.webp` | ハブの二人。両者のポーズ集の P3、表情集の E3 を基に、プリンは手を振り、マフィンは積み木に座る。 |
| `cover.webp` | 雪遊びの選択絵。P0・E0 を基にプリンが雪玉を持つ。 |
| `characters.webp` | 雪遊びの待機と喜び。P0・E0 と P3・E3。プリンの赤いマフラーは冬の場面用。 |
| `meadow.webp`、`tall.webp`、`logo.webp` | ホームの横・縦の草原と共通ロゴ。 |
| `field.webp`、`objects.webp` | 雪原と雪の作品、道具、お宝の絵。 |
| `snowTools.webp` | 雪原の絵柄に合わせた手袋とスコップ。 |
| `puddingCover.webp` | プリンやさんの選択絵。二人の喜びの表情 E3・ポーズ P3 を参照。 |
| `customers.webp` | 店頭の二人。正面の待機 P0・E0、注文時の開いた口と手、食事の喜び P3・E3。マフィンの模様は見る側の右。 |
| `bakery.webp`、`kitchen.webp`、`flans.webp` | お店の背景、材料・調理道具とお皿、4色×4種類のプリン。 |
| `deliveryCover.webp` | おにもつやさんの選択絵。二人のポーズ集と E3 をもとに、車を運転するプリンと荷物を持つマフィンを描いた差分。 |
| `van.webp`、`parcels.webp` | プリンは P0・E3 を基にハンドルを握る。マフィンは P3・E3 を基に集荷台で案内する。進行方向で反転する車とマフィンの絵を分離。 |
| `town.webp`、`townTall.webp`、`doorstep.webp` | 横・縦の配達先の町と、玄関の背景。 |
| `villageFriends.webp` | 配達先のオリジナルの動物3匹と、荷物の中身6種類。 |
| `danceCover.webp`、`danceA.webp`、`danceB.webp` | 二人のポーズ集 P0・P3 と表情 E0・E3 をもとにした選択絵と、まねっこ用の全身画8組。マフィンの模様が見る側の右になるように描き、画像を反転せず使う。 |
| `danceC.webp`、`danceD.webp`、`danceE.webp` | 二人のポーズ集の P0・P3・P4、表情 E0・E3 と既存の全身画を参照した追加12組。手を腰に置く、かえるのようにしゃがむなど、ダンス用に描き起こした。 |
| `theater.webp`、`theaterTall.webp` | ダンス用の舞台。横・縦画面用に赤い幕、音符と照明を描いた。 |
| `batter.webp` | 作業台のボウルを上から見た混ぜる工程用の絵。 |

2026年12月21日追加。「おいしゃさん」の以下の新規画像は Image Gen で制作したゲーム用素材です。プリンとマフィンは上記の `customers.webp` の待機（P0・E0）と喜び（P3・E3）を反転せず再利用します。新規画像は公式素材ではありません。外部公開・再配布の条件は未確認です。

| ファイル | 内容 |
| --- | --- |
| `doctorCover.webp` | 旧選択絵と `customers.webp` のプリンを参照し、聴診器といちごの絆創膏をつけたプリンに変更。P0・E2 を基にした診察用の差分。 |
| `clinic.webp` | ミント色の診察室。下端の木目を机にも使用。 |
| `patients.webp` | オリジナルのくま、うさぎ、ねこの診察前と笑顔の全身画。 |
| `doctorTools.webp` | 聴診器、体温計、絆創膏、包帯、おくすり、ピンセット。 |
| `plasters.webp` | いちご、星、くま、うさぎ、ハート、虹、恐竜、車、花、ねこ、月、プリンの12柄。 |

同日追加の「かくれんぼ」用の絵も Image Gen で制作しました。ゲーム中は `customers.webp` から待機（P0・E0）と喜び（P3・E3）、`danceA.webp` から移動と首をかしげるポーズ（P0・E0 の差分）を使用します。マフィンの耳の模様を反転させません。植木鉢の横のしっぽは遊びの手がかり用の仮表現です。外れたときのおもちゃは `villageFriends.webp` から再利用します。

| ファイル | 内容 |
| --- | --- |
| `hideCover.webp` | `customers.webp` を参照。プリンがカーテンから、マフィンが箱から顔を出す選択絵（P0・E2 と P0・E0 の差分）。 |
| `hide/scene0.webp` ～ `scene2.webp` | リビング、公園、幼稚園の背景。 |
| `hide/0.webp` ～ `5.webp` | カーテン、ソファ、植木鉢、箱、平らな布団、ふくらんだ布団。 |
| `hide/6.webp` ～ `10.webp` | りんごの木、ベンチ、しげみ、バスケット、テント。 |
| `hide/11.webp` ～ `15.webp` | おうち、本棚、ピアノ、積み木、ボールかご。 |

2026年12月21日追加の「おふろあそび」は、ゲーム中に `customers.webp` の二人の開いた口の待機（P0・E2）と喜び（P3・E3）を反転せず使います。以下の画像は Image Gen で制作したゲーム用の絵です。水面、カップと水流は操作に応じて SVG で描画し、棚の木目には `clinic.webp` の下端を再利用します。

| ファイル | 内容 |
| --- | --- |
| `bathCover.webp` | `customers.webp` と `hideCover.webp` を参照。泡ひげで頭にアヒルを乗せたプリン（P3・E3）とカップを傾けるマフィン（P1・E0）。 |
| `bath/wall.webp`、`tub.webp`、`mirror.webp`、`bridge.webp` | タイル壁、浴槽、曇った鏡と木のカップ台。 |
| `bath/tap.webp`、`plug.webp`、`drain.webp` | 赤いハンドルの蛇口、栓と排水口。 |
| `bath/foam.webp`、`bubble.webp`、`drops.webp` | シャンプーの泡、入浴剤の泡、しずく。 |
| `bath/soap.webp`、`shower.webp`、`duck.webp`、`boat.webp` | シャンプー、シャワー、アヒル、船。 |
| `bath/bomb.webp`、`gun.webp`、`towel.webp`、`dryer.webp` | 入浴剤、水鉄砲、タオル、ドライヤー。 |

2026年12月21日追加の「ぶろっく」は、両者の三面図、表情集とポーズ集を参照し、ゲーム中に `customers.webp` の待機（P0・E0）、期待（P0・E2）、喜び（P3・E3）を反転せず再利用します。次の画像は Image Gen で制作したアプリ用の非公式素材です。

| ファイル | 内容 |
| --- | --- |
| `blocks/cover.webp` | `customers.webp` をもとに赤いブロックを持つプリンと積み木の上のマフィンを描いた選択絵。P0・E0 と P0・E2 の差分。 |
| `blocks/hold-star.webp`、`hold-plane.webp`、`hold-rocket.webp`、`hold-rainbow.webp` | `customers.webp` のプリンを参照し、星、飛行機、ロケット、虹を両手で差し出す姿を描いた。P0・E2 の差分。 |
| `blocks/gift-star.webp`、`gift-plane.webp`、`gift-rocket.webp`、`gift-rainbow.webp` | 同じ素材シートから書き出した、吹き出しに添えるプレゼントの絵。 |
| `blocks/pilot-purin.webp`、`pilot-muffin.webp` | `customers.webp` を参照したゴーグルとスカーフのパイロット姿。 |
| `blocks/space-purin.webp`、`space-muffin.webp`、`royal-purin.webp`、`royal-muffin.webp` | `customers.webp` を参照して二人に宇宙服、王冠とマントを着せた P3・E2 の差分。マフィンの耳の模様は見る側の右。 |
| `blocks/sky.webp`、`cosmos.webp`、`castle.webp` | プレゼントを開いたときの背景。気球が浮かぶ空、宇宙、虹がかかるお城。 |
| `blocks/sunburst.webp`、`lights.webp` | 星のプレゼント用の金色の背景と、星だけの得点2倍を知らせる電球の枠。 |
| `blocks/tray.webp`、`space.webp`、`blue.webp`、`red.webp`、`green.webp`、`yellow.webp`、`star.webp`、`sparkles.webp` | 画面案から作った素材シートを WebP に分割。木枠とトレー、空きマス、4色のブロック、星とプレゼントの光。 |

2026年12月21日追加の「ようちえん」用に、両者の三面図、表情集、ポーズ集とアプリ用の `customers.webp` を確認し、Image Gen で次の非公式素材を制作。アプリ内で使用する WebP を `src/art/kindergarten/` に配置。マフィンの耳の模様は見る側の右のまま、二人とも反転を使わない。

| ファイル | 内容と参照 |
| --- | --- |
| `purin.webp`、`muffin.webp`、それぞれの `-hi.webp`、`-nap.webp` | `customers.webp` を基にした青と桃色の園服。待機 P0・E0、片手を挙げる P3・E2 の応用、座って眠る P4・E4。 |
| `cover.webp` | 上記の園服姿を参照し、出席簿の前で返事をする二人の選択絵。 |
| `room.webp`、`yard.webp` | `hide/scene2.webp` の画風を参照した教室と園庭。 |
| `hello.webp`、`draw.webp`、`music.webp`、`play.webp`、`garden.webp`、`lunch.webp`、`nap.webp`、`bye.webp` | 活動を選ぶ棚とシール帳の絵。 |
| `hand.webp`、`heart.webp`、`star.webp`、`blossom.webp`、`can.webp`、`bubble.webp`、`bear.webp`、`blanket.webp` | 朝の会、園庭、お昼寝の道具と印。 |
| `berry.webp`、`broccoli.webp`、`milk.webp`、`pudding.webp`、`rice.webp`、`shrimp.webp` | 給食と数遊びの食べ物。 |
| `pot.webp`、`sprout.webp`、`bud.webp`、`sunflower.webp`、`tulip.webp`、`daisy.webp`、`yellow.webp`、`pink.webp`、`blue.webp` | 土から開花までの植木鉢と園服に付ける3種類の花。 |

「ぶろっく」の木製トレーの木目を棚に、パイロット、王冠とマント、宇宙服の二人と各背景を先生への記念絵に再利用。撮影や画像の送信は行わない。

2026年12月21日追加「ごはんタイマー」。プリンが食卓の向かい側で一緒に食べるため、プリンの正面画を単独で使う。下記の画像は Image Gen で生成した非公式のアプリ用素材。

| ファイル | 内容と参照 |
| --- | --- |
| `meal/cover.webp` | `customers.webp` を参照。オムライスを食べるプリンと赤いタイマーの選択絵。 |
| `meal/wait.webp`、`bite.webp`、`chew.webp`、`thanks.webp` | `customers.webp` のプリンをもとにした赤いチェックの前掛け姿。待機 P0・E0、食べる P1・E2、ほっぺをふくらませる P1・E3、手を合わせる P3・E3 の差分。 |
| `meal/room.webp` | `kindergarten/room.webp` の画風を参照した台所とテーブル。 |
| `meal/full.webp`、`half.webp`、`empty.webp` | オムライスの皿、半分食べた皿、空の皿。 |
| `src/games/meal/voice/*.mp3` | 同日、アプリ用に書いた日本語のセリフ21本を端末内の Microsoft Haruka Desktop で合成し、MP3 に変換。ファイル名は `timer.ts` の字幕キー。通信用の音声サービスやマイクは使用しない。 |

はなまると輝きには `kindergarten/blossom.webp` と `blocks/sparkles.webp` を再利用。合成音声と画像の外部公開・再配布条件は未確認。

水を注ぐ音、笑い声などの音は Web Audio で合成。かな書体のライセンスは `public/Mochiy-Pop-One-LICENSE.txt` に同梱。キャラクター原本と派生画像の外部公開可否は未確認です。

2026年12月22日追加「うちゅうまとあて」。宇宙服姿の `blocks/space-purin.webp` と `blocks/space-muffin.webp` を参照し、Image Gen で選択絵 `shootCover.webp` を作成。ゲームでは同じ二人の P3・E2、背景 `blocks/cosmos.webp`、星 `blocks/gift-star.webp` を再利用。非公式素材で外部公開条件は未確認。

2026年12月22日追加「おべんきょう」。選択絵と教材は本アプリ用の非公式素材。キャラクター画像と合成音声の外部公開・再配布条件は未確認。

| ファイル | 出所と使用箇所 |
| --- | --- |
| `src/art/study/cover.webp` | ユーザー提供の設定画を基に作った `kindergarten/purin-hi.webp` と `muffin-hi.webp` を参照し、二人が一緒にノートを開くホームの選択絵を Image Gen で作成。 |
| `src/art/kindergarten/{purin,muffin,purin-hi,muffin-hi}.webp` | 園服姿の P0・E0 と P3・E2 を再利用。画面下で問題の案内をし、できたら手を上げて喜ぶ。迷路ではプリンが出発し、マフィンが待つ。 |
| `src/art/study/{dog,cat,crab,squirrel,shoe,umbrella,boat,chair,peach,pear,sushi,persimmon,octopus,ant,elephant,bird,apple,melon,banana,egg,giraffe,rabbit,fish,tanuki,car,clock,piano,scissors,tomato,carrot,radish,plane}.webp` | Image Gen で作成した教材用の絵32点。単語、算数、並び方で使用。 |
| `src/art/kindergarten/{bear,star,tulip,berry,rice,sunflower,blossom,lunch}.webp` | ようちえんの絵8点を再利用。星は見出し、桜はできたときの花の印にも使用。 |
| `src/games/study/voice/*.mp3` | 日本語の単語40本、数え方10本、問い・ヒント・声かけ20本を端末内の Microsoft Haruka Desktop で合成し、MP3 に変換。 |
| `src/art/study/klee-one-119-600-normal.woff2` | [Klee One](https://github.com/fontworks-fonts/Klee) のかなを含むサブセットを `@fontsource/klee-one` から取得し、お手本に使用。[SIL Open Font License 1.1](../public/Klee-One-LICENSE.txt) を配布物に同梱。 |

2026年12月22日追加「おかしこうじょう」。二人の三面図・表情集・ポーズ集を確認し、ゲームでは `customers.webp` の待機 P0・E0、期待 P0・E2、喜び P3・E3 を反転せず使用。マフィンの模様は見る側の右。効果音は共通の Web Audio を使用。次の絵は Image Gen でこのアプリ用に作った非公式素材。外部公開・再配布条件は未確認。

| ファイル（`src/art/factory/`） | 内容と参照 |
| --- | --- |
| `cover.webp` | `customers.webp` と工場の画面案をもとに、いちごの機械とケーキを囲んで喜ぶ二人を描いた選択絵。P3・E3 の応用。 |
| `room.webp` | 工場の壁、窓、棚とカウンター。 |
| `rose.webp`、`gold.webp`、`blue.webp`、`lime.webp` | 透過素材シートから書き出した機械4色。 |
| `sponge.webp`、`donut.webp`、`cookie.webp`、`cream.webp`、`choco.webp`、`berry.webp`、`banana.webp`、`sprinkles.webp`、`candle.webp`、`icing.webp`、`plate.webp` | 同じシートの材料、絞ったクリームとお皿。工程に合わせて SVG で重ねて表示。 |

同日、工場のドーナツの画風を参照し、Image Gen で追加の透過素材シートを作成。`src/art/factory/` に `waffle.webp`、`pancake.webp`、`macaron.webp`、`ice.webp`、`mint.webp`、`glaze.webp`、`cherry.webp`、`blueberry.webp`、`star.webp` として書き出した。アプリ内の棚、機械、お菓子に使用。外部公開条件は未確認。

2026年12月22日追加「レストラン」。二人の三面図、ポーズ集、表情集と既存の `customers.webp` を確認。ゲーム中は同画像から待機 P0・E0、配膳を見守る P0・E2、喜ぶ P3・E3 を反転せず使用する。マフィンは見る側の右に耳の模様を保ち、プリンより先に反応する。共通の Web Audio と `factory/plate.webp` を再利用。以下は Image Gen で制作したアプリ用の非公式素材で、外部公開・再配布条件は未確認。

| ファイル（`src/art/restaurant/`） | 内容と参照 |
| --- | --- |
| `cover.webp` | `customers.webp` と画面案を参照し、にんじんを運ぶロボットとうさぎ、プリンの P3・E3 の応用を描いた選択絵。 |
| `room.webp` | ミント色の日よけ、窓とカウンターのある店内。 |
| `rabbit.webp`、`monkey.webp`、`cat.webp` とそれぞれの `-happy.webp` | 透過シートから書き出した動物の通常と笑顔の絵。 |
| `robot.webp`、`table.webp`、`carrot.webp`、`banana.webp`、`fish.webp`、`juice.webp`、`cake.webp`、`hungry.webp`、`hot.webp`、`birthday.webp` | 同じシートから書き出した店員ロボット、テーブル、料理と条件の絵。 |

レストランの目印・料理には既存の Image Gen 素材を再利用。`kindergarten/{star,heart,blossom,rice,pudding}.webp`、`study/{sushi,apple,peach}.webp`、`factory/{ice,macaron,donut,cookie,waffle,berry,plate}.webp`。外部公開・再配布条件は元の素材と同様に未確認。

### おにもつしわけ

2026年12月27日追加。ホームの選択絵 `src/art/sorting/cover.webp` と仕分け工場 `src/art/sorting/factory.webp` は Image Gen で本アプリ用に制作したオリジナルのロボットと背景。選択絵ではロボットと左右の箱を目印にする。プレイ画面では箱の絵を言葉にして条件を組み立てるため、カードの文字と絵は別々に表示する。看板・荷物・分岐矢印は `src/games/sorting/Art.tsx` の自作SVG。機械の絵に合わせて操作枠を配置し、背景と同じ比率で拡縮する。

プリンとマフィンには設定画由来の既存の `customers.webp` を使用。箱の横で待機（P0・E0）し、荷物を受け取ったときと成功時に喜ぶ（P3・E3）。成功時はマフィンから先に反応し、耳の模様は見る側の右に保つ。公開・再配布条件は元の素材に準じる。旧レストランの選択絵とゲーム画面は使用しない。

### おへや

2026年12月26日追加。プレイヤーはユーザー提供の `Characters/ともり.png` と `ともりポーズ.png` を参照したアプリ用の生成画像。原画は変更せず、派生画像を `src/art/room/` に保存。黄色のリボンをつけた左右のおさげ、茶色の前髪と靴、白襟、黄色いワンピースが目印。普段着は正面待機 P0・歩く・喜ぶ P3・座る P4。初期の衣装は園服・飛行士・王様・宇宙服。おへや専用で、ゲームには表示しません。

プリンとマフィンには既存素材の `customers.webp`（待機 P0・E0、喜び P3・E3）、`danceA.webp`（歩く）、`kindergarten/{purin,muffin}.webp` と `blocks/{pilot,royal,space}-{purin,muffin}.webp`（衣装）を反転せずに使用。衣装を着ている間はその立ち絵を保って歩幅や傾きで反応します。動きを減らす設定では歩行を省き、家具でのポーズと吹き出しで伝えます。

2026年12月27日追加。設定画と既存の立ち絵に合わせて生成した、おへや専用の衣装12種（ケーキ屋・農家・消防士・医師・妖精・魔法使い・恐竜・人魚・雨がっぱ・浴衣・セーター・パジャマ）。3人それぞれの正面の立ち絵を `room/outfits/{衣装ID}-{tomori,purin,muffin}.webp` に保存。帽子やフードの衣装でもプリンの垂れ耳とマフィンの向かって右側の薄茶色の模様を保ち、反転はしません。新しい家具20点は生成した素材シートから `room/furniture/{家具ID}.webp` に分割。プレゼントの追加分は `factory/`、`study/`、`kindergarten/`、`restaurant/`、`bath/` にある食べ物や動物、乗り物などの絵を共用しています。

背景 `room/floor.webp` は既存の `hide/scene0.webp` を参照した生成画像。家具と家の入口は `hide/{1,2,3,4,7,10,11,12,13,14,15}.webp`、クッションと小物の一部は自作SVG。プレゼントとじょうろは `kindergarten/{bear,pudding,can}.webp`、`blocks/gift-{star,plane,rocket}.webp`、`bath/duck.webp`、`factory/donut.webp`、`restaurant/cake.webp`。いずれも本アプリのための素材で、公開・再配布条件は各元画像に準じます。

### 原本

| 資料 | 用途 |
| --- | --- |
| `ポムポムプリン 三面図-2.png` | 正面・側面・背面の輪郭、帽子と耳の位置。 |
| `ポムポムプリン表情集-5.png` | E0〜E5 の顔の差分。 |
| `ポムポムプリン ポーズ集-3.png` | P0〜P4 の全身ポーズ。 |
| `マフィンの三面図-3.png` | 正面・側面・背面、耳の模様の向き。 |
| `マフィンの表情集-1.png` | E0〜E5 の顔の差分。 |
| `マフィンの5つのポーズ-2.png` | P0〜P4 の全身ポーズ。 |

## 外見の識別点

| | ポムポムプリン | マフィン |
| --- | --- | --- |
| 形 | 淡い黄色の丸みのある体、左右に垂れた長い耳、茶色のベレー帽。 | 小さめの白い縦長の体、小さな耳、本人の左耳から額へ続く薄茶色の模様、薄茶色の両腕。 |
| 顔 | 点の目、小さな鼻、鼻から口元へつながる線。 | 点の目、ω形の口。鼻・ひげ・前歯は追加しない。 |
| 仮の制作色 | 体 `#FFE99A`、帽子 `#77432D`。 | 体 `#FFFFFF`、模様と腕 `#C99C83`。 |
| 縮小時の必須特徴 | 帽子、垂れ耳、鼻と口のつながり。 | 片耳から額の模様、薄茶色の両腕、小さな耳。 |

仕様書では立位の共通仮想単位をプリン100、マフィン36としています。これは絵作りの**暫定的な相対寸法**で、すべてのUIに同じ比率を強制するものではありません。向きが変わってもマフィンの模様は本人の左耳側から移動・反転させません。背面の細部は未確定とされているため、新しい背面描写を確定設定として追加しません。

## 表情とポーズの辞書

| ID | 表情 | ゲーム内の候補 |
| --- | --- | --- |
| E0 | 平常 | ハブでの待機、ゲーム開始前。 |
| E1 | 発見 | 遊ぶものや目標に気づく。 |
| E2 | 期待 | 始まる直前、正解へ近づく。 |
| E3 | 喜び | 達成や二人で分かち合う瞬間。 |
| E4 | 眠気 | 休憩など必要なゲームでのみ。 |
| E5 | 困惑 | ミスや迷いをやさしく伝える。責める表情にしない。 |

| ID | ポーズ | ゲーム内の候補 |
| --- | --- | --- |
| P0 | 待機 | 操作待ち。 |
| P1 | おやつを見る | 何かを見つけ、手を伸ばす。おやつ以外に使う際は意味が合うか確認する。 |
| P2 | 見つめ合う | 二人が互いを意識し、喜びを共有する直前。 |
| P3 | 喜ぶ | 達成時。プリンは沈んで起き上がり腕を開く。マフィンは足を付けて両手を頬の横で上下する。 |
| P4 | 休む | 休憩・待機の変化。 |

新しい表情を追加するときも、元の目と口の作りを守る。仕様書ではプリンに新しい眉や白目を描き足さず、口形とまばたきを独立して扱うとしています。画像シートには描画上の差分があり得るため、最終スプライトはシート単位で目視確認します。

## 二人の性格と関係性

- プリンはのんびりしたマイペースさを、柔らかい動き出しと重心移動で表す。無反応のまま放置しない。
- マフィンは食いしん坊で機敏な面を、食べ物や発見への早い反応で表す。食べ物を独り占めする演出にしない。
- 二人は友だち。共通の発見があれば相手を見る間を作り、喜びを分かち合う。単に同じ画面に並べるだけで関係性を表したことにしない。
- ハブでの基本役割はプリンが遊びの中心、マフィンが短い案内やヒント。ゲーム内では内容に応じて役割を調整してよいが、プリンが主役という全体方針は維持する。

## 「おやつ、見つけた！」に限る場面仕様

原本の7〜9章は**4秒、30fps、120フレームの特定アニメーション**の仕様です。他のゲームの共通要件にしません。この場面を実装するなら、F0で左にプリン・右にマフィン・手前におやつ、F3でマフィンが先に気づき、F15でプリンが動き出し、F54〜65で相互注視、F66〜95で一緒に喜び、F119で待機に戻す設計を参照します。再生中の再押下は無視、リセットは優先し、二人は同じ再生時刻を共有します。

同場面の描画案は16:9、背景 `#DCEFEA`、輪郭 `#573626`、左上からの光です。**これは場面専用の案**であり、ハブや全ゲームの背景色・画角を上書きしません。実装する場合は、原本の T1〜T8 をその場面の受入基準として確認します。

## アプリ実装時の確認

1. 使用する表情・ポーズの ID と、どの設定画を根拠にしたか記録する。
2. 立ち絵・スプライトを正面と斜めから確認し、プリンの帽子と耳、マフィンの模様の向きと腕の色を保つ。
3. タブレットの実際の表示サイズまで縮小して、顔と輪郭が判別できるか確認する。
4. アニメーションが遊びを妨げず、`prefers-reduced-motion` と静止画でも状態が伝わるようにする。
5. キャラクター素材の公開・再利用条件を確認してから、アプリの配布物へ入れる。

### 2026年12月27日　おうち・町・ゲームの連携

- 参照元は上記の二人の設定画・表情集・ポーズ集と、ともりの設定画。町は `customers.webp` の喜び P3・E3 と `danceA.webp` の歩行を使用。キャッチボール、記念写真はおへやの待機 P0・E0 と喜び P3・E3、手持ち衣装を使用。ともりはおうちとその記録に登場します。
- ねかしつけは既存の `room/outfits/pajamas-*.webp` と目の差分を使用。絆創膏は `plasters.webp` の選んだ模様を縮小して重ねます。汚れと入浴後の光は顔の上の状態表示です。
- 新しいキャラクター原画や左右反転はありません。動きを減らす設定では、移動を短縮し、結果は静止絵・文字で伝えます。素材の利用条件は既存の記載に準じます。

### 2026年12月27日 おうちの動物たち

ユーザー提供の `Characters/` の「ゾウのかわいい三面図」「シマウマの三面図キャラクターシート」「コアラの三面図 kawaii design」を参照。Image Gen で作成した透過素材を `src/art/room/{elephant,zebra,koala}.png`（正面待機 P0・E0）と各 `-happy.png`（両手を上げる喜び P3・E3）に分割。ゾウの水色の体とピンクの耳、シマウマの茶色のしま模様とたてがみ、コアラの大きな鼻とクリーム色のおなかを識別点にしています。おうちでの使用を想定した派生素材で、外部公開・再配布条件は未確認です。

### かぐこうじょう

2026年12月27日。ホームの木馬と工房の選択絵 `src/art/workshop.jpg` は Image Gen で制作したアプリ用素材。外部公開条件は未確認。素材6種と水遊びの家具・土のひみつきちは `src/games/workshop/Art.tsx` の自作SVG。お手本をまねる間は既存のマフィンが案内（P0・E0）、完成時はプリンが喜びます（P3・E3）。既存の `customers.webp` を反転せず使います。

2026年12月28日追加。キッチンの完成品6点は Image Gen で本アプリ用に制作した透過素材を `src/art/cooking/` に分割。調理道具は `src/room/Cookware.tsx` の自作SVG。食材の絵は持ち物と共用し、キャラクターの変更はありません。

キッチン専用背景 `src/art/room/kitchen.webp` はリビングの床を参照して Image Gen で制作。常設のコンロは既存の家具画像 `room/furniture/kitchen.webp` を使い、湯気はSVGで重ねています。

### 2026年12月28日　みんなの まち

ともりは提供された三面図とポーズ集に沿った既存の `room/wait.webp` と `room/walk.webp`、衣装を街でも使用。住人は `danceA.webp` の歩行と `customers.webp` の待機 P0・E0 と喜び P3・E3、おうちの動物の正面と喜びを再利用。向きによる反転はしません。動きを減らすと道の上で待機します。

`src/art/town/` の28点は本アプリ用に Image Gen で生成した非公式素材です。背景 `meadow.webp` と透過シート3枚から書き出した建物18点、街路の風景9点を使用します。公開・再配布の条件は未確認です。木、ベンチ、茂みの一部は `hide/{6,7,8}.webp` の再利用です。ファイルの対応と生成指示は [街の仕様](TOWN.md) に記載します。
