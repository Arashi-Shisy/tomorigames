# ともりGames

4歳のともりが、タブレットで好きな遊びを選べるミニゲーム集です。虹のかかる草原でポムポムプリンとマフィンがお出迎え。ゲームの絵か黄色いボタンをタップすると始まります。

## 最初のゲーム「雪遊び」

下の絵を一つ選んで、雪の上をタップしたり、なぞったりします。雪だるまとかまくらは同じ場所を3回押しても完成します。雪玉は作りたい場所、投げたい場所の順にタップ。雪山は何度も盛れます。お宝は光るところを掘ってみてください。

二人を押すと一緒に遊べます。家のボタンでホームに戻り、同じタブで開き直すと続きから遊べます。丸い矢印でまっさらな雪に戻せます。ページの再読み込みで作品は消えます。

[画面設計と操作要件](docs/SNOW_PLAY.md)に、各遊びの操作と完成条件をまとめました。

## 開発環境

- Node.js 22.12 以上、npm
- React + TypeScript + Vite。静的ファイルとして出力し、GitHub Pages に配置します。
- ホームは `#/`、雪遊びは `#/snow`。GitHub Pages のサブパスから直接読み込めます。

```sh
npm ci
npm run dev
```

表示されたローカル URL をタブレットと同じネットワークから開いて確認できます。ビルド確認は `npm run build`、出力の確認は `npm run preview`、型確認は `npm run typecheck` です。

## リポジトリ構成

```text
src/main.tsx                 ホーム・ゲーム一覧・画面遷移
src/games/snow/              雪遊びの入力、雪面、描画
src/sound.ts                 Web Audio の効果音
src/art/                     ホームと雪遊びのイラスト
src/styles/tokens.css        デザイントークンの初期値
Characters/                  キャラクター設定画6枚・仕様書（描画の参照元）
docs/CHARACTERS.md           アプリ向けに整理したキャラクター実装ルール
docs/DESIGN_SYSTEM.md        画面設計と「AI 開発っぽさ」を避ける基準
docs/TABLET_REQUIREMENTS.md  横画面・タッチ・子ども向け操作の実装基準
Agent.md                    次回以降の作業手順と完成条件
AGENTS.md                   エージェント向け入口
.github/workflows/deploy.yml GitHub Pages 用のビルド・デプロイ
```

## GitHub Pages

`.github/workflows/deploy.yml` が `main` への push 時に `npm ci` と `npm run build` を実行し、`dist` を Pages に配置します。Vite の `base: './'` により、ユーザーサイトとリポジトリ名付きのプロジェクトサイトの両方で相対アセット URL を使います。

1. リポジトリの **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選ぶ。
2. `main` に push するか、Actions でワークフローを手動実行する。
3. Actions のデプロイ完了後、表示された Pages URL で確認する。

GitHub Pages には `dist/` の中身を配置します。ゲーム用画像は `src/art/` の WebP です。`Characters/` の設定画と仕様書は開発用の原本で、ビルドには含めません。公開リポジトリへ push する前には原本の公開可否も確認してください。[キャラクター実装ルール](docs/CHARACTERS.md)に使用素材と原本の関係を記載しています。

## ゲームを追加する

1. `src/games/<id>/` にゲーム画面と固有の処理を置きます。
2. `src/main.tsx` の `games` に固有の `id`、短い `title`、選択用の絵 `cover`、画面コンポーネント `Screen` を追加します。2件以上になると左右の切替ボタンが表示されます。
3. `#/<id>` への直接アクセスと `#/` への復帰、音の切り替え、縦横の表示を確認します。ホームの風景は全ゲーム共通です。
