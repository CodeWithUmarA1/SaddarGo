# SaddarGo – authentication-enabled local prototype

SaddarGo connects local customers with delivery partners who can shop in Saddar. Actual receipt amount plus agreed delivery fee is paid in cash, with zero platform commission.

## Run on trusted local Wi-Fi

1. Start XAMPP Apache and MySQL. Existing database: saddargo_demo.
2. For a brand-new database, apply database/schema.sql and then database/001_auth.sql. For the existing database, apply only 001_auth.sql. The migration adds credentials and preserves old demo records.
3. Copy config/local-db.example.php to config/local-db.php and configure a dedicated local database account. Keep this file out of Git and Apache's document root.
4. Run npm ci and npm run build -- --base=./.
5. Copy the dist contents plus backend/api.php and backend/auth.php into the isolated Apache app directory (D:/xampp/htdocs/saddargo-demo locally).
6. Open http://localhost/saddargo-demo/. A phone on the same trusted Wi-Fi may use http://<laptop-private-IP>/saddargo-demo/.

The login screen is mandatory. Register a fictional customer or delivery partner account, with name, email, phone, area and a password of at least 12 characters. The UI cannot switch between roles. Passwords are hashed at the server; the HTTP-only session cookie controls access. Account information is stored in the database; unauthenticated orders/actions return HTTP 401. Customers can only see their own orders; the partner can offer on available requests and access their assigned orders. Delivery PIN is not returned to partners. Existing legacy test rows are not exposed to registered accounts. There is no public admin account or anonymous marketplace access.

## Important production boundary

This remains a private LAN prototype, not a production service. Do not enter real personal details or passwords over LAN HTTP. Before a public rollout, configure HTTPS, verified accounts, account recovery, robust abuse/registration/PIN-attempt protections, retention/deletion, location consent, an admin authentication and audit flow, and test security. GitHub Pages is static and cannot execute PHP or host the database; until a real HTTPS backend is configured, its sign-in form must remain disabled. Never deploy the local DB config or real customer records.

## Testing

TypeScript and Vite build. PHP lint. Tests/test-auth.mjs runs fictional account, authorization, order and chat checks on the isolated local auth-test URL (override SADDARGO_TEST_URL if needed). Tests/test-auth-ui.mjs checks the mobile frontend on localhost using a fresh headless Chrome profile. They create fictional QA records; do not run against real data. Earlier test-xampp-api.mjs and test-xampp-ui.mjs cover the previous anonymous demo only and must not be used with the authenticated API.

## Android / Play Store preparation

Mobile manifest and icons are included; capacitor.config.json contains provisional app ID and webDir. Install compatible Android Studio/SDK, then install Capacitor platform packages, build, cap add android, cap sync android, and cap open android. Public release needs the production HTTPS API and Google Play requirements; a signed AAB has not been generated.
