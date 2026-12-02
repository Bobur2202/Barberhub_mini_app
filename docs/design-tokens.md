# BarberHub Design Tokens

All UI colors use semantic CSS custom properties defined as RGB channels in `frontend/src/index.css` (`:root` for light, `.dark` for dark) and exposed in `frontend/tailwind.config.js` with `rgb(var(--token) / <alpha-value>)`.

## Token Table

| Token | Light | Dark | Key Contrast Pair(s) | Usage |
|---|---|---|---|---|
| `bg` | `#F8FAFC` | `#0B1120` | — | Page background, Telegram `headerColor` / `backgroundColor` |
| `surface` | `#FFFFFF` | `#131D31` | — | Cards, modals, sticky headers, bottom bars |
| `surface-2` | `#F1F5F9` | `#18243E` | — | Secondary containers, inputs, subtle badges |
| `border` | `#E2E8F0` | `#1E293B` | — | Card borders, dividers, input borders |
| `ink` | `#0F172A` | `#F8FAFC` | 17.06:1 (light bg), 18.00:1 (dark bg) | Primary headings and body copy |
| `ink-2` | `#475569` | `#CBD5E1` | 7.24:1 (light bg), 12.68:1 (dark bg) | Secondary body text |
| `muted` | `#64748B` | `#94A3B8` | 4.55:1 (light bg), 7.34:1 (dark bg) | Captions, hints, placeholders |
| `primary` | `#34D399` | `#34D399` | 9.29:1 (`on-primary` on `primary`) | Primary CTA buttons |
| `primary-hover` | `#10B981` | `#10B981` | 7.04:1 (`on-primary` on `primary-hover`) | Primary CTA hover state |
| `on-primary` | `#0F172A` | `#0F172A` | 9.29:1 on `primary` | Text/icons inside `bg-primary` |
| `accent` | `#047857` | `#34D399` | 5.24:1 (light bg), 9.79:1 (dark bg) | Accent text/icons on `bg` / `surface` |
| `success` / `success-bg` | `#047857` / `#ECFDF5` | `#34D399` / `#0F2E28` | 5.21:1 (light), 7.58:1 (dark) | Positive statuses and badges |
| `danger` / `danger-bg` | `#B91C1C` / `#FEF2F2` | `#F87171` / `#3B1219` | 5.91:1 (light), 5.90:1 (dark) | Destructive actions and error states |
| `info` / `info-bg` | `#1E40AF` / `#EFF6FF` | `#93C5FD` / `#172554` | 8.01:1 (light), 8.15:1 (dark) | Info banners, links, active nav |

## Do / Don't Rules

- **Do** use semantic tokens (`bg-bg`, `bg-surface`, `text-ink`, `text-ink-2`, `text-muted`, `bg-primary text-on-primary`, `text-accent`, `text-info`, `text-success`, `text-danger`).
- **Don't** use raw `gray-*` utilities or `brand-*` aliases.
- **Don't** put white text (`text-white`) on `bg-primary` (`#34D399`) or `amber-*` buttons — always use `text-on-primary`.
- **Don't** use `text-slate-300` / `text-slate-400` for readable text on light surfaces (icons/dividers/disabled states only).
- **Documented literal hex exceptions:** external partner brand badges only (`Yandex Go #FFCC00`, `Uklon #FFDF00` in `MapNavigationModal.jsx`; `Payme #00CCCC`, `Uzum #7000FF` in `AdminModals.jsx`), `ThemeContext.jsx` Telegram WebApp background hex constants, and `SafeImage.jsx` SVG fallback data URI.

## Adding a New Color

1. Add `--my-token: R G B;` under both `:root` and `.dark` in `frontend/src/index.css`.
2. Expose `'my-token': 'rgb(var(--my-token) / <alpha-value>)'` in `frontend/tailwind.config.js`.
3. Add its foreground/background contrast pair(s) to `frontend/scripts/check-contrast.mjs` and run `npm run check:contrast`.
