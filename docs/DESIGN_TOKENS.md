# Design Tokens — Glassmorphism

Reference mockup: `mockups/crm-dashboard-styles.html` (style = "glass").

## Palette (light — primary theme)
| Token | Value |
|---|---|
| `--bg` gradient | radial purples/blues over `#e6ecff` (see below) |
| primary | `#6d28d9` |
| primary-fg | `#ffffff` |
| accent | `#0ea5e9` |
| text | `#1e213a` |
| muted | `#5b6180` |
| surface | `rgba(255,255,255,.55)` + `backdrop-filter: blur(18px)` |
| surface-2 | `rgba(255,255,255,.35)` |
| border | `rgba(255,255,255,.6)` |
| good | `#059669` · warn | `#b45309` · bad | `#dc2626` |
| radius | card `20px`, control `12px` |
| shadow | `0 4px 24px rgba(80,70,180,.14)` ; lg `0 16px 50px rgba(80,70,180,.22)` |

Background gradient:
```css
background:
  radial-gradient(1000px 600px at 10% -10%, #a5b4fc55, transparent),
  radial-gradient(900px 500px at 100% 0%, #7dd3fc55, transparent),
  radial-gradient(800px 800px at 50% 120%, #f0abfc44, transparent), #e6ecff;
background-attachment: fixed;
```

## Dark variant (optional, keep accent working)
bg `#0b1020`, surface `rgba(255,255,255,.06)` + blur, text `#e5edf7`, border `rgba(255,255,255,.12)`.

## Type
Font family: `system-ui, -apple-system, "Segoe UI", sans-serif` (no external CDN font — CSP-safe). Headings weight 700, tracking `-0.01em`.

## Component rules
- Every card = frosted glass: translucent bg + `backdrop-blur` + 1px light border + soft shadow.
- Icons: use `lucide-react` (SVG), never emoji.
- Semantic pills: won=good, open=warn, lost=bad. Role badges outlined.
- Charts: recharts, gridlines low-contrast `rgba(120,110,200,.18)`, area fills at ~12% opacity.
- Respect `prefers-reduced-motion`; focus rings visible.
