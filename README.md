# SaddarGo – XAMPP shared demo

## Run and test on private Wi-Fi
- Start Apache and MySQL in XAMPP. Use http://localhost/saddargo-demo/ on the laptop; on a phone use http://<laptop-private-IP>/saddargo-demo/ on trusted same Wi-Fi. Do not expose this demo to the public Internet or use real addresses, phone numbers or purchases.
- The source lives in D:\SaddarGo, the Apache bundle in D:\xampp\htdocs\saddargo-demo, and the database is saddargo_demo. Schema source: database/schema.sql. PHP API: backend/api.php. The dedicated local database account configuration is outside Apache's web root; never commit it.
- Customer: Request Shopping; add items and budget, offer a fee, post. Partner on another browser/phone: go Available, open that exact request, send offer. Customer accepts. Both sides can chat after match. Partner uploads a demo receipt reference and actual cost, starts delivery, receives cash at handover, enters the PIN and confirms full cash received. Customer rates trip. Earnings show the full delivery fee: commission is zero. No online money is transferred.
- To rebuild changes: npm run build -- --base=./, then copy dist contents and backend/api.php to the isolated Apache directory. Do not run schema.sql again on an existing DB.

## Android / Play Store preparation
- Mobile manifest and 192/512 px icon files are provided. Browser installation requires HTTPS (except localhost). The HTTP private LAN demo is for testing, not for public installation.
- capacitor.config.json contains a provisional app ID and the dist web bundle. Android Studio/SDK is not installed at the standard locations checked. After preparing the SDK and confirming the app ID:
  npm install @capacitor/core @capacitor/android
  npm install -D @capacitor/cli
  npm run build -- --base=./
  npx cap add android
  npx cap sync android
  npx cap open android
- Native app needs the future public HTTPS API (VITE_API_BASE), secure authentication, per-user data access, real verification, location permissions with consent, support and privacy policy. The current role-switch demo is intentionally not production-secure. Do not publish this demo or put real data in it. Build/sign an AAB only when ready, and meet current Google Play requirements.

## Testing
TypeScript and Vite build passed. PHP syntax and PDO MySQL access verified. API and two-tab browser tests passed on 390px mobile, with the same order ID, bid/acceptance, two-way chat, budget cap, PIN, cash confirmation and rating. Two completed fictional QA orders remain in the database (four demo chat messages) as visible test evidence.

## Clean source layout
- `src/screens/` holds the welcome, marketplace, request, customer and delivery partner screens.
- `src/components/market/` holds reusable UI and order chat; `src/styles/` holds the separate CSS files.
- `src/market/model.ts` holds order rules and types; `backend/api.php` is the PHP server API; `database/schema.sql` is the original MySQL schema.
- `config/local-db.php` is the local-only secret configuration (excluded from Git). `config/local-db.example.php` is the safe portable template.
- `tests/` contains the XAMPP API and two-browser UI checks. These checks create fictional QA records; do not run them against real data.
- `scripts/` includes the existing icon generator. `public/` contains mobile assets and `capacitor.config.json` prepares Android packaging.
- `dist/` is the compiled bundle, and `node_modules/` contains installed dependencies. The previous source, logs and screenshots are archived separately on D:.
