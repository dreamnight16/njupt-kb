# njupt-kb

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | 日本語

[2552555/njupt-kb](https://github.com/2552555/njupt-kb) の fork です。南京郵電大学（NJUPT）のキャンパスナレッジベースで、学生が講義資料を共有し、大学院推薦（保研）の経験記事を投稿し、既存の資料を検索できます。

メンテナンス: [dreamnight16](https://github.com/dreamnight16)。上流の帰属、ライセンス状況、この fork で変更したファイルの一覧は [docs/UPSTREAM.md](docs/UPSTREAM.md) にあります。

![njupt-kb のホームページ（ローカル実行）](docs/screenshots/desktop-home.png)

*ローカルビルドのホームページ。件数は API から取得しており、ダミーのカウンターはありません。*

## fork の理由

上流は v1.0 のスナップショットです。フロントエンドとバックエンドのログイン契約が一致していませんでした。フロントエンドは multipart の `username` を送信し、バックエンドは JSON の `email` を受け取って `token` を返しますが、フロントエンドは `access_token` を読み取っていました。AI ページはハードコードされたプリセットで回答し、API を呼んでいませんでした。どちらの経路にも自動テストはありませんでした。この fork は契約を修正し、偽の AI 回答を範囲を限定したローカル検索に置き換え、API と権限境界のテストを追加します。

## 実装済み

- FastAPI バックエンド: SQLAlchemy 非同期モデル、JWT 認証、資料、ポイント、コメント、お気に入り、検索、保研/競技/転専攻/考研の各カテゴリ。
- ログインと登録は JSON `{email, password}` を受け取り、`{token, user}` を返します。
- 資料の更新/削除はアップロード者または管理者に限られます。ダウンロードは 2 ポイントを消費し、アップロード者に 1 ポイントを付与します。ポイント不足時は 400 を返します。
- `/api/ai/chat` は有効な資料と保研経験に対してローカルキーワード検索を行い、一致したソースを返し、`model_used="local-keyword-retrieval"` と記録します。回答の生成は主張せず、外部モデル API も呼びません。
- Next.js フロントエンドは JSON ログイン契約を使用し、サーバーが返すプロフィール項目だけを表示します。偽のアクティビティヒートマップとレベル/評価値は削除しました。
- パスワードはソルト付き scrypt（n=2^14, r=8, p=1）でハッシュ化し、パラメータとソルトをハッシュ文字列に保存します。旧来のソルトなし SHA-256 ハッシュも検証でき、ログイン成功時に自動更新します。
- ログインは各バックエンドプロセス内でクライアント IP + メールアドレスごとに 15 分間 5 回の失敗に制限し、超過時は `Retry-After` 付きの 429 を返します。
- `SECRET_KEY` が未設定または既知の開発用プレースホルダーの場合、バックエンドは起動を拒否します。CORS の既定値は明示的な localhost オリジンのみで、ワイルドカードは拒否されます。
- 40 個の pytest テストがログイン契約、JWT の拒否経路、パスワードハッシュ/更新、ログイン試行制限、資料の所有権/管理者権限、ダウンロードのポイント計算、AI 検索/保存を対象にします。

## インターフェース

フロントエンドは DNDL 3.0（Precision Paper）に従います。固定層 `frontend/public/vendor/dndl3/`（`tokens.css`、`dndl.css`、`js/dndl.js`、`assets/fonts/`）は dreamnight-design のコミット 3c4937b（3.0.0-rc.1）から変更せずにコピーしています。`html[data-theme]` と `data-density` がテーマのコンテキストを選び、`frontend/src/kb.css` がこの製品の画面構成を定義します。ドメインオブジェクトと画面位置の対応は [docs/DNDL-OBJECTS.md](docs/DNDL-OBJECTS.md)、移行の逸脱と環境上の制限は [docs/DNDL-DECISIONS.md](docs/DNDL-DECISIONS.md) にあります。

以下のスクリーンショットはすべて、合成シードデータを使ってローカルで実行したビルドから 2026-12-08 に取得したものです（1440x900 と 390x844）。注記のないものは paper テーマです。

![種類フィルター付きの資料一覧](docs/screenshots/desktop-resources.png)

*資料一覧: 種類フィルター、検索、並び替え、ページ送りは API のデータで動作します。*

![メタデータとコメント付きの資料詳細](docs/screenshots/desktop-resource-detail.png)

*資料詳細: メタデータパネル、ダウンロード/お気に入り/コメント、アップロード者自身の削除操作。*

![検索結果なし](docs/screenshots/desktop-empty-search.png)

*空の結果: 一致する記録がないことを明示し、アップロードへ案内します。結果を捏造しません。*

![ログイン失敗とローカライズされたエラー](docs/screenshots/desktop-login-failure.png)

*ログイン失敗: バックエンドの認証エラーをフォーム内に残し、中国語で表示します。*

![ターミナルテーマのホーム](docs/screenshots/desktop-home-terminal.png)

*同じビルドのターミナルテーマ。固定層が背景と文字色を反転させ、アーカイブプレートが視覚の軸になります。*

![モバイルのホームページ](docs/screenshots/mobile-home.png)

*390x844 のモバイルホーム: レールは非表示になり、8 つの入口は横スクロールできるトップバーにすべて残ります。*

## 構成

- `backend/` FastAPI アプリ、SQLAlchemy モデル、pytest スイート。
- `frontend/` Next.js 16 アプリ（React 19、Zustand、axios）。
- `docs/UPSTREAM.md` 上流の帰属と変更境界。
- `docs/DNDL-OBJECTS.md` ドメインオブジェクトと画面の対応、DNDL token の役割。
- `docs/DNDL-DECISIONS.md` DNDL 3.0 移行の逸脱、環境上の制限、監査の証拠。

## バックエンド

Python 3.11 以降が必要です。以下のテストは Python 3.14.3 で実行しました。

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

起動前に `.env.example` を `.env` にコピーし、`SECRET_KEY` をランダム値に設定してください（例: `python -c "import secrets; print(secrets.token_urlsafe(32))"` の出力）。空または既知のプレースホルダーのままでは起動しません。

API は `http://localhost:8000` で待ち受け、OpenAPI ドキュメントは `/docs`、ヘルスチェックは `/api/health` です。データベースは既定で `backend/.env` の `DATABASE_URL` が指す SQLite ファイルです。起動時に `create_all` でテーブルを作成し、マイグレーションファイルはありません。

## フロントエンド

Node.js 20 以降が必要です（24.14.1 で検証）。

```powershell
cd frontend
npm install
npm run dev
```

UI は `http://localhost:3000` で動作し、`/api/*` を `NEXT_PUBLIC_API_URL`（既定は `http://localhost:8000`）へ書き換えます。

本番ビルドには TypeScript の型検査が含まれ、リリース前に成功する必要があります。Next.js 16.2.12 で 15/15 静的ページ、終了コード 0 を確認済みです。

```powershell
npm run build
```

## テスト

```powershell
cd backend
python -m pytest
```

現在の期待結果: `40 passed`。テストは一時的な SQLite データベースを使用し、大学のアカウントや個人データには触れません。

## 使い方

1. `@njupt.edu.cn` で終わるメールアドレスで登録します。ローカルで作成したテスト用アカウントで構いません。
2. ログイン後、資料をアップロード/編集し、検索ページまたは AI ページで一致する資料と経験記事を検索できます。
3. AI ページの最初のメッセージには、ローカルキーワード検索であり回答生成ではないことが明記されています。

## 制限

- Alembic マイグレーションはありません。起動時の `create_all` でスキーマを作成します。
- CI 設定はありません。テストとビルドは Windows のローカル環境でのみ実行しました。
- 検索はタイトル/説明/志望大学/専攻/助言に対する部分文字列一致です。意味検索ではなく、文章生成も行いません。
- 大学の SSO もメール認証もありません。登録時はメールドメインとパスワード長だけを確認します。
- `backend/.env` は追跡されなくなりました。`.env.example` からコピーして秘密値を生成してください。`.env.production` は上流から引き継いだプレースホルダーのテンプレートです。非プレースホルダーの `SECRET_KEY` がないと起動に失敗します。
- ログイン試行制限はプロセス内かつ worker 単位で、再起動すると消えます。複数 worker/インスタンス間で失敗回数を共有しません。キーは `request.client.host` + メールアドレスなので、リバースプロキシ配下で実クライアントの区別が必要なら適切に転送してください。
- 旧ハッシュはアカウントのログイン成功時にのみ更新されます。未使用アカウントは次回ログインまで旧ハッシュのままです。
- この fork はデプロイもリリース検証もしていません。

## ライセンス

この fork を確認した時点（2026-12-06）で上流に LICENSE ファイルはなく、GitHub API は `license: null` を返しました。本リポジトリは上流コードのライセンスを変更しません。再配布の前に [docs/UPSTREAM.md](docs/UPSTREAM.md) を確認してください。