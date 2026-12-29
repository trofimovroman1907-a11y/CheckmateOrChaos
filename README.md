# CheckmateOrChaos — Шахматы без правил (APK)

Веб-игра с обёрткой под Android APK (Capacitor): честная классическая шахматная база с кастомной объёмной SVG-графикой, настройкой стиля доски и архитектурой под магазин безумных одноразовых способностей.

## Сборка APK
- **Автоматически**: вкладка `Actions` → `Build Android APK` → артефакт `CheckmateOrChaos-debug-apk` (`app-debug.apk`).
- **Локально**:
  ```bash
  npm ci
  npm run cap:init
  npm run cap:sync
  npm run cap:open
  ```

Автор: @Muibd
