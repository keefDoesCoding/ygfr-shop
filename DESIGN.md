# Design

The look for every page of the shop. New pages read this and match it. Tokens live at the top of `public/css/site.css`.

## Idea

A calm white shop window. The product photos carry the brand's pink and its shooting-star artwork; the interface around them stays quiet and uses one cobalt for actions. One type family, no decoration.

## Colour

| Role | Value | Use |
| --- | --- | --- |
| Ground | `#ffffff` | Every section. One background; no tinted bands. |
| Surface | `#f7f6f6` | Panels (closing panel, admin page), photo wells, framed drawings. |
| Text | `#201f20` | Headings and body. |
| Secondary text | `#494949` | Intros, answers, reason text. |
| Muted text | `#606060` | Captions, labels, meta. |
| Hairline | `#e0e0df` | Rules inside components only. Control borders use `#c4c3c2`. |
| Accent | `#2e5bff` | Primary button fill, open-state icons, focus-adjacent marks. Not for text on white. |
| Accent as text | `#2440d6` | Any blue text or line drawing on white (7.6:1). |
| Inverse | `#141314` / `#fcfcfd` | Selected chips, badges. |

- Pink (`#ff66c4` family) appears only in photos, the star mark and the logo artwork. Never as a UI colour.
- Every text pairing clears WCAG AA and APCA Lc 75. `#2e5bff` on white is Lc 74.7, so it is never used for text.

## Type

- **Host Grotesk** only (`public/fonts`, OFL), weights 400 and 500.
- Body 16px / 1.55. Intros 18px.
- H1 48px at 1440, 36px at 390 (`--h1`). H2 36px → 28px (`--h2`). Weight 500, tracking −0.02 to −0.03em. No italics, no colour emphasis.
- Section headings (H2), buttons and menu labels use Title Case ("New In", "Shop All", "Add to Bag"). Sentences, including the H1 and the closing heading, use sentence case.
- Prices and counts use tabular figures (`.num`).

## Space and shape

- Container 1200px, page margin 24px.
- Section padding 96px top / 64px bottom at desktop, 64 / 48 on phones. Sections are separated by space only, never by rules.
- Surfaces and in-grid photos: 8px corners. Controls (buttons, chips, the header bar): full pills. Photos that run off the page edge have square corners.
- Cards are flat: no shadows. The one emphasised card (featured category) gets a 1.5px ink border.

## Imagery

- Photos: real product shots on concrete. Square in grids, 4:3 in the strip. Desktop hero: one large, top-aligned square photo contained in the right column and one small pick beside the heading. On phones the large photo runs edge-to-edge without corners.
- Illustration: one-colour line drawings in accent ink, 1.6 stroke, drawn on a 64px grid, framed in a surface tile. The logo artwork appears framed on white in the closing panel.
- Icons: Phosphor regular, one colour.

## Rules followed

- Real facts only. Figures (stock count, shipping, free-shipping threshold, 45-minute hold, prices) are computed from the catalogue and Settings, never typed into copy.
- No invented reviews or claims. The testimonials slot is a social call-out that only shows when a handle or email is set.
- Every home-page line is editable at `/admin > Home Page`; empty headings fall back to the default, empty optional lines are hidden.
- Product categories are managed at `/admin > Categories`. Owners can add, rename, and remove unused categories, choose which appear in the header/footer navigation, and assign products to custom categories. Category URLs stay stable when names change.
- Motion is brief, one-shot, and uses the shared easing. The hero stages its title, main photo, supporting copy, small photo, and facts. Product photos wipe in as cards and the photo strip wipe-reveals left-to-right while scrolling.
- Product cards and hero photos morph into the product gallery on navigation and back when cross-document view transitions are supported. The FAQ and product accordions expand in place; FAQ plus/minus and Add to Bag/Added to Bag states cross-fade with blur. The logo mark spins and cross-fades to the home icon while pressed.
- Adding a piece first confirms on the button, then opens the dimmed, softly blurred bag drawer; the added line and photo pulse once. The count rings and scales on increases, and changed quantities pulse in place.
- The product gallery uses an elastic edge pull for mouse dragging and horizontal trackpad input. Touch keeps native horizontal scrolling and edge behavior. `prefers-reduced-motion` skips entrances, morphs, and elastic movement and applies states immediately.
