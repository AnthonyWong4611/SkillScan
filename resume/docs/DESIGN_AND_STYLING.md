# Design & Styling

See also **[design idea.md](design%20idea.md)** for the design philosophy (score anchor, action cards, thumb zone).

**Where design lives**
- **tailwind.config.js** — colors, spacing, border radius (single source for layout/sizing).
- **constants/theme.ts** — runtime light/dark `Colors`, `Fonts`. Use when you need JS (e.g. icons, dynamic theme).
- **constants/platform-styles.ts** — shared shadow/elevation (iOS vs Android). Use style={platformStyles.shadowCard} etc. when needed.
- **constants/ui-patterns.ts** — shared NativeWind class tokens for cards, badges, icon tiles, and common CTA shapes. Use these first before introducing new radius/padding patterns.

**How to style**
- Use **className** on components (NativeWind / Tailwind). Prefer shared tokens from `constants/ui-patterns.ts`, then fall back to Tailwind utilities like `p-6`, `rounded-2xl`, `bg-card`, `text-slate-500`.
- For dynamic theme (e.g. `colors.card`), keep a minimal `style={{ backgroundColor: colors.card }}`; rest in className.
- For shadow/elevation, use `platformStyles` from constants; do not duplicate `Platform.select` in components.

**Liquid Glass (iOS 26)**
- Use `expo-glass-effect`: `npx expo install expo-glass-effect`, then `<GlassView style={...} glassEffectStyle="regular">`. Non‑iOS‑26 falls back to a normal View.
