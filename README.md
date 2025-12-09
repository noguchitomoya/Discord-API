# Discord 通知 Bot

Discord サーバーで自動通知を送信する Bot です。クラン戦・定期イベント・大会などの定期リマインドや一回限りの予定通知を自動で投稿できます。

## 🚀 機能

- ✅ 一回限りの通知（指定日時に 1 回だけ送信）
- ✅ 定期通知（cron 形式で繰り返し送信）
- ✅ 複数曜日指定（例: 毎週火曜・水曜・木曜）
- ✅ 相対的な日時指定（例: 明日 22:00、来週月曜 10:00）
- ✅ 柔軟な日付形式（例: 2025/1/10 22:00）
- ✅ メンション設定（なし / @everyone / ロール指定）

## 📋 コマンド一覧

### `/help`

コマンドの使い方を表示します。

### `/notify add` - 通知を登録

通知を新規登録します。

**パラメータ:**

- `type`: 通知タイプ
  - `一回限り`: 指定日時に 1 回だけ送信
  - `定期 (cron)`: 繰り返し送信
- `channel`: 投稿先チャンネル（テキストチャンネルまたはアナウンスチャンネル）
- `time`: 実行時刻（下記参照）
- `message`: 投稿内容
- `mention`: メンション設定（任意）
  - `なし`: メンションなし
  - `@everyone`: @everyone をメンション
  - `ロール指定`: 特定のロールをメンション
- `role`: ロール指定（`mention=ロール指定` のとき必須）

### `/notify list` - 通知一覧

登録済みの通知を一覧表示します。

### `/notify delete` - 通知を削除

登録済みの通知を削除します。

**パラメータ:**

- `id`: 削除する通知の ID（`/notify list` で確認できます）

## ⏰ 時刻指定の方法

### 一回限り通知

#### 相対指定

- `明日 22:00` - 明日の 22 時
- `明後日 10:00` - 明後日の 10 時
- `来週月曜 10:00` - 来週月曜日の 10 時
- `3日後 15:00` - 3 日後の 15 時（最大 365 日後まで）

#### 日付指定

- `2025-01-10 22:00` - 標準形式
- `2025/1/10 22:00` - スラッシュ区切り（ゼロ埋め不要）
- `2025-1-10 22:00` - ハイフン区切り（ゼロ埋め不要）

### 定期通知

#### 簡易指定

- `毎週金曜 21:00` - 毎週金曜日の 21 時
- `毎週火曜・水曜・木曜 10:21` - 複数曜日指定（中点・カンマ区切り可）
- `毎日 12:00` - 毎日 12 時

#### cron 文字列

- `0 21 * * FRI` - 毎週金曜 21 時
- `21 10 * * TUE,WED,THU` - 毎週火曜・水曜・木曜 10:21
- `0 12 * * *` - 毎日 12 時

**cron 形式:** `分 時 日 月 曜日`

**曜日の指定:**

- 文字列: `SUN`, `MON`, `TUE`, `WED`, `THU`, `FRI`, `SAT`
- 数値: `0` (日曜) ～ `6` (土曜)
- 複数指定: カンマ区切り（例: `TUE,WED,THU`）

**注意:** 時刻は JST（日本標準時）で解釈されます。

## 🔔 メンション設定

- **なし**: メンションなし
- **@everyone**: @everyone をメンション
- **ロール指定**: 特定のロールをメンション（`role` パラメータで指定）

## 🛠️ セットアップ

### 必要な環境

- Node.js (LTS 推奨)
- npm または yarn

### インストール

1. 依存関係をインストール:

```bash
npm install
```

2. `.env` ファイルを作成:

```env
DISCORD_BOT_TOKEN=あなたのBotトークン
NODE_ENV=development
```

3. Bot を起動:

```bash
# 開発モード（ホットリロード）
npm run dev

# 本番モード
npm run build
npm start
```

### Bot の招待

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセス
2. アプリケーションを作成
3. Bot タブで Bot を作成
4. OAuth2 > URL Generator で招待 URL を生成
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `View Channels`, `Use Slash Commands` など
5. 生成された URL で Bot をサーバーに招待

## 📁 プロジェクト構成

```
src/
├── commands/          # コマンドハンドラー
│   ├── notifyAdd.ts  # 通知登録
│   ├── notifyList.ts # 通知一覧
│   ├── notifyDelete.ts # 通知削除
│   └── help.ts       # ヘルプ表示
├── services/          # ビジネスロジック
│   ├── scheduler.ts  # スケジューラー
│   └── notificationService.ts # 通知サービス
├── db/               # データベース
│   └── database.ts   # SQLite接続
├── utils/            # ユーティリティ
│   ├── embed.ts      # Embed生成
│   └── time.ts       # 時刻処理
└── index.ts          # エントリーポイント
```

## 🗄️ データベース

SQLite を使用しています。データは `data.sqlite` に保存されます。

### テーブル

- `notifications`: 通知設定
- `notification_logs`: 送信履歴

## 📝 使用例

### 例 1: 一回限りの通知

```
/notify add
type: 一回限り
channel: #general
time: 明日 22:00
message: 本日のクラン戦は22時からです！
mention: @everyone
```

### 例 2: 定期通知（毎週金曜）

```
/notify add
type: 定期 (cron)
channel: #general
time: 毎週金曜 21:00
message: 毎週金曜21時は定例戦です。
mention: なし
```

### 例 3: 複数曜日の定期通知

```
/notify add
type: 定期 (cron)
channel: #general
time: 毎週火曜・水曜・木曜 10:21
message: 週間イベント開始！
mention: なし
```

## ⚠️ 注意事項

- Bot は 24 時間稼働する前提です（ホスティング環境を別途用意してください）
- グローバルコマンドとして登録しているため、反映まで数分かかる場合があります
- タイムゾーンは JST（日本標準時）で処理されます
- 将来的にはギルドごとの最大件数制限を設ける予定です

## 📄 ライセンス

このプロジェクトは MIT ライセンスの下で公開されています。

## 🤝 貢献

バグ報告や機能要望は、Issue でお知らせください。
