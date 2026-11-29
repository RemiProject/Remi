# Native v4 plan

Scope: preserve real Expo app and backend, install separate com.remi.cookbook.v4. Keep approved palette, fonts, recipes and cooking; retain optional pixel room. No new backend features or dependencies.

1. Audit installed v3 in iPhone 18 Pro: authenticated Home, Kitchen, Nutrition, Quick Add, More, settings, recipe and Plan routes.
2. Fix broken Plan route by making it a registered tab, replacing the central global plus. Keep More, Nutrition and Kitchen. Add explicit Add food and Shopping actions on Home.
3. Move upcoming meals before discovery; cap suggested recipes at two. Preserve full browsing via See all.
4. Group Quick Add by Kitchen, Shopping and Recipe. Preserve every prior method, distinguish shared and device-only lists, add manual entry and link to Nutrition.
5. Default Kitchen to scannable list, retain remembered room view. Fix misleading login copy for backend-enabled mode.
6. Generate separate native app, simulator-sign and build. Run lint, typecheck and relevant tests. Install alongside v3, inspect real data and verify Plan, shopping, intake, recipe/cooking, English/Arabic and dark mode.

Design choice: task-first refinement, not a native-stack rewrite. Existing motion remains; no decorative animation added. Tradeoff: global plus becomes contextual Home/Kitchen action; Plan now opens reliably from bottom navigation.
