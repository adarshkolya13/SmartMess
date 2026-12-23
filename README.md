# SmartMess

Plan tomorrow’s meals, record what the kitchen actually prepares and compare it with what goes to waste. Built with React, Vite, Tailwind CSS, Recharts, Express and MySQL 8.

![Kitchen dashboard with sample data](docs/SmartMess-Desktop.png)

[Mobile screenshot](docs/SmartMess-Mobile.png)

## Run a local demo

Use Node.js 20 or newer, npm and a local MySQL 8 server. Use a development account allowed to create and remove disposable databases, views, procedures and triggers. Run the following from the project root.

```sh
npm ci --prefix server
npm ci --prefix client
```

Copy `server/.env.example` to `server/.env` and enter your local MySQL credentials. Keep that file private. Then run:

```sh
node start.cjs
```

Visit http://127.0.0.1:5188 and use the temporary login printed in the terminal. The API runs on loopback port 5318. Stop with Ctrl+C to remove the demo database. A forced shutdown may leave a randomly named smartmess_demo_ database behind. The demo never uses the existing application's database. All example records are synthetic.

## Try it in two minutes

1. On the dashboard, compare breakfast, lunch and dinner. Move the demand slider to simulate a quieter day. This preview does not write to MySQL.
2. Add a meal for tomorrow under Meals. Record a preparation for a dish, then try to enter more waste than the kitchen prepared. The API rejects the excess.
3. Record a smaller amount of waste and review the notifications and daily summaries. Try submitting the same student’s attendance twice.
4. Use Predictions to generate a stored estimate for a scheduled meal. Review the history and compare with recorded attendance.

## Engineering choices

- The planning card uses the median attendance for the same meal and weekday over the preceding eight weeks. It excludes incomplete and zero-attendance rows. The slider adjusts demand by up to 30% in either direction. Confirmed diners set a floor, then the kitchen gets a 5% buffer rounded up. Without data or confirmations the app displays no estimate.
- The stored procedure is a separate weighted forecast using weekday history, recent meals and confirmations. Its confidence is a heuristic based on sample counts. Historical comparisons can include estimates generated after service. Neither the demo nor its synthetic data establishes real-world accuracy.
- Preparation and waste updates lock the parent meal in a transaction. Two simultaneous entries cannot jointly exceed the prepared weight. Kitchen weights use kilograms. Purchases retain their own units.
- MySQL views aggregate each meal before combining preparation and waste. A unique key and trigger reject duplicate attendance. Another trigger raises waste alerts.
- This is a local portfolio demo. It uses a shared admin permission level, bcrypt and bearer tokens. Before hosting for real users, add role-specific permissions, login throttling, managed credentials and operational monitoring.

## Verification

Install Playwright locally for the browser tests and have Google Chrome installed. Run the tests from the project root with the same local database configuration.

```sh
npm install --no-save --package-lock=false --prefix server playwright
node start.cjs --test
```

The suite creates a fresh schema, generates 45 days of meals and tests login, reports, attendance, stock consistency, purchases, feedback, alerts and predictions. It checks duplicate and concurrent entries, reconciles aggregate waste against raw rows, opens the app at 1440 and 390 pixels, tests key navigation and logs out. Set NO_BROWSER=1 for API-only testing. The tests cover representative flows rather than every possible input.

## Source layout

- `client/src` contains the React pages, dashboard widgets and API client.
- `server` contains the Express routes, middleware, MySQL pool, demo launcher and tests.
- `database` contains the schema, reporting views, triggers, stored procedures and sample data. Use the launcher for a disposable demo. The standalone SQL scripts target smartmess_db and are intended only for a fresh development installation.

