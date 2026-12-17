# Design System — Academic Gazette

<!-- impeccable:design-schema 1 -->
world: academic-gazette
seed: seed:36863b6f59fbfe49

## Visual World

**Academic Gazette** — modeled on a Pakistani medical university prospectus and academic merit broadsheet. Replaces generic dark-blue/purple AI SaaS gradients with warm archival paper in light mode, matte charcoal-ink in dark mode, crisp 1px hairline dividers, surgical emerald primary actions, terracotta merit callouts, and editorial serif display typography paired with clean geometric sans and tabular numerals.

## Color Tokens

### Light Mode (Archival Broadsheet)
- `--ace-bg`: `#f8f5ee` (warm archival paper ground)
- `--ace-surface`: `#ffffff` (clean reading card / MCQ field)
- `--ace-surface-alt`: `#f2ede2` (ledger & secondary panel ground)
- `--ace-border`: `#d9d2c3` (hairline 1px editorial rule)
- `--ace-text`: `#11161f` (primary carbon ink)
- `--ace-text-muted`: `#3d4554` (secondary ink, ≥4.5:1 contrast)
- `--ace-primary`: `#0b6e58` (surgical emerald primary CTA & active state)
- `--ace-primary-hover`: `#085846`
- `--ace-accent`: `#c2410c` (terracotta merit / syllabus ledger accent)

### Dark Mode (Night Revision Broadsheet)
- `--ace-bg`: `#101317` (matte obsidian-charcoal ground)
- `--ace-surface`: `#161b22` (clean dark reading surface)
- `--ace-surface-alt`: `#1b212a` (ledger & secondary panel)
- `--ace-border`: `#2a323d` (hairline dark rule)
- `--ace-text`: `#f2efe8` (warm ivory ink)
- `--ace-text-muted`: `#a8b2c1` (muted slate ink)
- `--ace-primary`: `#10b981` (luminous emerald primary CTA)
- `--ace-accent`: `#f59e0b` (warm study-lamp amber accent)

## Typography

- **Display:** `'Newsreader', Georgia, serif` (weight 600–700, tracking `-0.025em` to `-0.03em`) for hero headlines, brand wordmark, and syllabus ledger titles.
- **Body / UI:** `'Plus Jakarta Sans', system-ui, sans-serif` (400–700, 15px–18px body, `tabular-nums` for scores, timers, and aggregate/syllabus percentages).
- **Math:** KaTeX rendered inside clean achromatic `.mcq-renderer` fields.

## Surface & Component Discipline

- **Single elevation:** Prefer crisp `1px` borders (`#d9d2c3` / `#2a323d`) or soft offset shadows, never stacked neon borders + heavy glows.
- **No gradient text, no generic blue/indigo/purple AI backdrops.**
- **Card radii:** `10px–14px` for editorial cards and MCQ panels; `999px` pills for provincial board tags and quick filters.
- **Reading fields stay achromatic:** MCQ stems, explanations, and options stay neutral with emerald strictly marking selected/correct states.
