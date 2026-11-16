# drawing-game
お絵描きゲーム

## Draw & Guess Party — v17 UI / bug fixes

既存v17（`5b655adaca21bb9bf670b89cfb6c01d613acedaf`）からの改善です。
ホームの5ゲームはクイズ・伝言・絵しりとり・コンテスト・チームです。以前のリレーと記憶ゲームも設定から選べます。

**現在の確定ルールは [GAME_RULES.md](GAME_RULES.md)。**
クイズに惜しい5点、伝言の得点勝負、少人数対応の絵しりとり、お手本を見ながら競うコンテストを追加しています。
伝言は正解10点・惜しい5点で全員が1回ずつ回答。コンテストは見ながら描く場合も10秒覚えて描く場合も、簡単が身近なものや猫の顔のシンプルな絵、普通がカラフルなイラスト、難しいが実写です。チームチャレンジは3〜10人専用です。

### Web試作品の起動

Node.jsがある環境で、次を実行してください。追加パッケージのインストールは不要です。

```sh
node serve.cjs
```

ブラウザで `http://127.0.0.1:4173` を開きます。終了は実行したターミナルで Ctrl+C。
`index.html`・`prompt-catalog.js`・`party.css`・`party.js`・`game-flow.js`・`rules-core.js`・`party-rules.js`・`contest-references.js`・`competition.js` と `assets/references/` を同じ配置で公開すれば、静的サイトとしても動作します。写真はアプリに同梱しており、実行時に外部の画像サービスへ接続しません。[写真の出典](assets/references/CREDITS.md)。
初期表示は英語で、ホーム右上から日本語へ変更できます。効果音の設定も保存されます。
描画の時間制限は全ゲームで、なし／30秒／60秒／90秒を選べます。設定上部に表示し、遊び方ごとに記憶します。
自動のお題は実在するもの104種類（かんたん40・ふつう32・むずかしい32）。空想の状況は新しい出題対象から外しています。

### 確認

```sh
node --check party.js
node --test tests/storage.test.cjs tests/restore.test.cjs tests/telephone-prompt.test.cjs tests/game-flow.test.cjs tests/party-rules.test.cjs tests/prompts-time.test.cjs tests/competition.test.cjs
```

最新の簡単のお手本は [qa/easy-objects-2026-11-16.md](qa/easy-objects-2026-11-16.md)。[6種類の一覧](qa/easy-reference-preview.html)も確認できます。
お手本の共通化は [qa/shared-references-2026-11-16.md](qa/shared-references-2026-11-16.md)。
伝言の得点勝負・コンテストの難易度・3〜10人制限の確認は [qa/competition-2026-11-16.md](qa/competition-2026-11-16.md)。
時間設定・実在のお題・不具合3点の修正記録は [qa/time-prompts-2026-11-16.md](qa/time-prompts-2026-11-16.md)。
前回の改善案と5ゲームの確認は [qa/party-rules-2026-11-16.md](qa/party-rules-2026-11-16.md)。
前回のルール変更とブラウザ確認は [qa/rules-flow-2026-11-16.md](qa/rules-flow-2026-11-16.md)。
UI追加改善・確認結果は [qa/revision-2026-11-16.md](qa/revision-2026-11-16.md)。
最初のブラウザ実操作テスト結果は [qa/verification.md](qa/verification.md)、
人数・タイマー別38ケースの記録は [qa/browser-matrix.json](qa/browser-matrix.json) を参照してください。

### 保存データ

v17と同じ `drawGuessMuseumV1`、`drawGuessTeamBest`、`drawGuessLastResult` を使用します。
既存作品を移行・初期化せず、20件を超えた古い作品も自動削除しません。
保存容量が不足した場合は既存作品を保持して案内を表示します。
保存はブラウザとアクセス先ごとに分かれます。別URLや別ブラウザへ自動的に引き継がれるものではありません。
PNGの保存とOS共有は端末・ブラウザに依存します。保存リンクと画像長押しの案内を用意しています。

今回はWeb版のみです。Android移植・広告・Google Play公開準備は含みません。
