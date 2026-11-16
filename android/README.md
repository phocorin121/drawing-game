# Android preview APK

既存v17から改善したWebゲームを、そのままWebViewへ同梱した試用版です。Android正式公開版ではありません。広告・課金・Google Play設定は追加しません。

- アプリID：`jp.phocorin.drawguessparty`
- バージョン：`0.18.0-preview` / versionCode 18
- Android 8.0以上（API 26以上）、compile / target API 35
- 英語・日本語。5ゲーム、以前の共同リレーと記憶ルールを維持。
- JS・CSS・写真はAPKに同梱。外部ページをアプリ内へ読み込まず、写真の出典はブラウザで開く。
- 画像保存はAndroidの保存先選択、共有はFileProviderの一時読み取り許可を使う共有画面に接続。広いストレージ権限は要求しない。
- Androidの戻る操作は、開いているダイアログを閉じる／ゲーム中は中止確認／ホームでは終了。
- 保存領域はWebブラウザと別。Webの既存作品は保持されるが、APKへ自動移行しない。同じアプリID・署名での更新ではAPK側の保存を維持。アンインストールやアプリデータ消去では消える。

## ビルド

JDK 17、Android SDK 35・Build Tools 35.0.0を用意。`local.properties`へ各PCの `sdk.dir=...` を設定し、このフォルダーで実行する。

```powershell
.\gradlew.bat -g .gradle-user --no-daemon :app:assembleDebug :app:lintDebug
```

出力：`app/build/outputs/apk/debug/app-debug.apk`。試用用のdebug署名を使用。公開用署名ではない。

今回の環境では既存Gradleキャッシュのjournalが破損していたため、専用 `.gradle-user` を使用。既存の依存キャッシュを `GRADLE_RO_DEP_CACHE` に設定して再利用し、ネット接続待ちを避けるため `--offline` でビルドした。キャッシュ未準備の別PCでは `--offline` を付けずに取得する。

## エミュレータ起動テスト

```powershell
.\gradlew.bat -g .gradle-user :app:assembleDebugAndroidTest
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w jp.phocorin.drawguessparty.test/jp.phocorin.drawguessparty.WebSmokeInstrumentation
```

実際のWebViewを起動し、同梱JS・3写真、5カードのDOM、Android用アダプターと保存共有接続の存在を確認する。全ゲームの実操作・保存先への書き込み・共有先への送信を完了させるテストではない。

Webの動作テストはルートで `node --test tests/*.test.cjs`。過去の実操作と今回の制約はQA記録を参照。
