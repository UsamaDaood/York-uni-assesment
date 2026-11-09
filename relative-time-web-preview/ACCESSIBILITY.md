# Accessibility notes

Target: **WCAG 2.2 level AA**. This file says what was done, where, and what was not tested.

## What was done

| WCAG criterion | What the page does | Where |
| --- | --- | --- |
| 1.1.1 Non-text content | Decorative symbols (check, cross, "i") are `aria-hidden`; the words carry the meaning. | `Pill.tsx`, `Tip.tsx` |
| 1.3.1 Info and relationships | Real `<label>`, `<fieldset>`/`<legend>` for the clock choice, `<ul>`/`<ol>` for lists, `<table>` with `<th scope>`, one `<h1>` and `<h2>` per card. | `App.tsx`, `HowToUse.tsx` |
| 1.3.2 Meaningful sequence / 2.4.3 Focus order | DOM order is reading order at every width. The three columns come from CSS grid, not reordering. | `App.tsx`, `styles.css` |
| 1.4.1 Use of colour | Valid and invalid are shown with words and symbols as well as colour. Bad characters are underlined. Fail chips have dashed borders. | `Pill.tsx`, `Diagnostic.tsx` |
| 1.4.3 Contrast (text) 4.5:1 | Every text and background token pair is measured in both themes by a test. | `contrast.test.ts` |
| 1.4.4 / 1.4.10 Resize and reflow | `rem` sizes, no fixed heights, no maximum-scale in the viewport tag, no horizontal scroll at 320px wide. | `styles.css`, `index.html` |
| 1.4.11 Non-text contrast 3:1 | Input borders and focus rings are measured by the same test. | `contrast.test.ts` |
| 1.4.13 Content on hover or focus | Help pop-ups are dismissible (Escape), hoverable (pointer can move onto them) and persistent. | `Tip.tsx` |
| 2.1.1 Keyboard | Everything is a native button, input or `<details>`. Tooltips open on focus. | all components |
| 2.4.1 Bypass blocks | "Skip to main content" link, `<main>` landmark. | `App.tsx` |
| 2.4.7 / 2.4.11 Focus visible | One 3px focus outline with 3:1 contrast on every surface. | `styles.css` |
| 2.5.8 Target size (minimum) | Help buttons 28px, chips 32px, buttons 40px, inputs 44px. Minimum is 24px. | `styles.css` |
| 3.3.1 / 3.3.3 Error identification and suggestion | Each error says what is wrong and how to fix it, and is linked to the field with `aria-describedby` and `aria-invalid`. | `App.tsx`, `Diagnostic.tsx`, `parse.ts` |
| 3.3.2 Labels or instructions | A format hint sits under the expression field. | `App.tsx` |
| 4.1.3 Status messages | One visually hidden polite status region, updated after typing pauses (700ms). The result and errors are not live regions, so they do not announce on every keystroke. In live-clock mode the text is constant, so it is not repeated each second. | `App.tsx`, `useDebounced.ts` |
| 4.1.3 / 2.2.2 Moving content | The top clock updates every second but is not a live region, so screen readers are not interrupted. It uses `<time>` elements. | `LiveClock.tsx` |
| Preferences | `prefers-color-scheme`, `prefers-reduced-motion` and `forced-colors` (Windows high contrast) are handled. | `styles.css` |

## How it was checked

- **Contrast:** `npm test` measures 42 colour pairs from `styles.css` against 4.5:1 (text) and 3:1 (controls). Change a colour token and a failing test tells you.
- **Automated scan:** axe-core (WCAG 2.0, 2.1, 2.2 AA and best-practice rules) found 0 violations at 1280px light, 1280px dark, 800px, 390px and 320px, with no horizontal scroll.
- **Keyboard behaviour:** scripted in a browser. First Tab stop is the skip link. A help pop-up opens on focus, closes on Escape and stays open while the pointer is on it.

## Not done, and worth knowing

- **No screen reader testing** (NVDA, JAWS, VoiceOver). Automated tools find roughly a third of issues, so this is the main gap.
- axe left two items for manual review: the decorative check marks inside pills (they are `aria-hidden`, so they do not need contrast) and the help buttons, where it cannot tell whether the visible "i" is part of the accessible name. I believe both are fine but have not verified the second with assistive technology.
- No user testing with disabled people.
- Fonts load from Google Fonts. If they fail, the system fallbacks are used and layout still works, but contrast was measured with the fallback fonts in my checks.

## If you extend it

- Keep colours as tokens and add new pairs to `contrast.test.ts`.
- Keep help text and error text reachable by keyboard and linked with `aria-describedby`.
- Do not make new live regions for values that change on every keystroke.
