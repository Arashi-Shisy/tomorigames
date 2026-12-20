# ともりGames

ともりのための、タブレット横画面で遊ぶミニゲーム集です。トップページをゲームのハブにし、遊びたいゲームを少しずつ追加していきます。ポムポムプリンを主役、マフィンを案内役・仲間として扱う予定です。

**現在は開発環境のみ**です。画面は「ゲームの準備中です。」という仮表示で、ハブやゲーム、キャラクター素材はまだ実装していません。

## 開発環境

- Node.js 22.12 以上、npm
- React + TypeScript + Vite。静的ファイルとして出力し、GitHub Pages に配置します。
- ルーティングを導入する際は、GitHub Pages のサブパスと再読み込みを考慮してハッシュルーティングを基本とします。

```sh
npm ci
npm run dev
```

表示されたローカル URL をタブレットと同じネットワークから開いて確認できます。ビルド確認は `npm run build`、出力の確認は `npm run preview`、型確認は `npm run typecheck` です。

## リポジトリ構成

```text
src/main.tsx                 仮画面のエントリー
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

1. GitHub にリポジトリを作成し、`main` を push する。
2. リポジトリの **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選ぶ。
3. Actions のデプロイ完了後、表示された Pages URL で確認する。

GitHub Pages 上のサイトは、リポジトリが非公開でも公開される場合があります。子どもの写真、本名・住所などの個人情報、秘密情報を公開アセットやソースに含めないでください。キャラクター画像・音源は出所と利用条件を確認した素材だけを取り込みます。現在の仮画面には素材を同梱していません。

`Characters/` にはユーザー提供の画像6枚と教材用仕様書があります。今後も開発時に参照できるよう Git の対象に含めますが、現段階では `public/` やビルド出力には入れていません。公開リポジトリへ push する前に、設定画の公開可否を確認してください。アプリへの採用時も [キャラクター実装ルール](docs/CHARACTERS.md) を確認します。

## 次の実装単位

1. デザインシステムに沿った「ともりGames」ハブと、ポムポムプリン／マフィンの役割・素材を確定する。
2. 最初のミニゲームをひとつ実装し、ハブから開始・中断・再開・戻る導線を完成させる。
3. 実機の横画面で子どもが迷わず操作できるか観察し、必要に応じてルールを更新する。

設計根拠と参照先は各 `docs/` に記載しています。
