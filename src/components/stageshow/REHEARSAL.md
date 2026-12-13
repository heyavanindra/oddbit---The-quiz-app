# Stageshow Rehearsal Notes

## Gold Starting Points
- **`OddbitPhoneDemo`** (`oddbit-phone-demo.tsx`) — adapted from `examples/phone-touch` (pinned bottom-bleed `<Phone />`, `<Expand />` card-to-screen continuous morph, touch cursor, `<Roll />`, `<Meter />`, `<States />`, unseen `a.snap` loop reset).
- **`JsonToPhoneDemo`** (`json-to-phone-demo.tsx`) — adapted from `examples/device-pair` (`<Window />` + `<Code />` JSON editor paired with straddling dark `<Phone />` lockscreen notification, with dedicated `compact` 358px phone layout).

## Product Adaptations
- Mapped Oddbit's **Day Paper** (`#F9F8F4`, `#C5BDFF`, `#5347E6`, `#35D06A`, `#FE9514`) and **Night Ink** (`#101014`, `#BEB5FF`, `#8C8EFF`) tokens + **Goeist Sans / Goeist Mono** into `oddbit-look.css`.
- Used Oddbit's real 2×2 odd-bit mark in the phone header and lockscreen notification (no generic placeholder marks).

## Captured & Verified
- Filmed and visually inspected both demos via `scripts/film.mjs` at desktop (`1100px` / `1280px`) and phone (`390px`) widths in both Light and Dark themes.
- Cleared all demo-owned findings: aligned `.ob-head` flush with `.ob-card__name` (`32px` reading edge), moved `.ob-option` press scale to `::before` so labels never land on a transform, increased phone-compact label sizes (`ob-progress-pill`, `ob-hero__kicker`), fixed desktop `compact` threshold (`below: 410` for `420px` column), shortened JSON line 7 so it clears the straddling phone, and anchored the `Shareable` badge beside `world-cities.json` so it stays whole in the `358px` phone crop.
- Note: Next.js bundles `kit/phone.css` into the unified app stylesheet, which triggers `film.mjs`'s stylesheet-origin `kit override` heuristic on built-in `.ss-phone__*` rules even though no demo CSS modifies kit phone geometry.
