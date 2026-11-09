import { describe, expect, it } from 'vitest';
import css from '../styles.css?raw';
import { contrast, readThemes } from './contrast';

const themes = readThemes(css);

// [foreground token, background token, where it is used]
const TEXT_PAIRS: Array<[string, string, string]> = [
  ['ink', 'bg', 'body text on page'],
  ['ink', 'surface', 'text on cards'],
  ['muted', 'surface', 'hints and labels on cards'],
  ['muted', 'bg', 'help button icon, input hints'],
  ['muted', 'accent-soft', 'labels inside the Output card'],
  ['ink', 'accent-soft', 'Output text and valid chips'],
  ['accent', 'surface', 'step tokens'],
  ['accent-ink', 'accent', 'primary button'],
  ['ok', 'ok-bg', 'valid pill'],
  ['err', 'err-bg', 'error pill and message'],
  ['err', 'surface', 'field error text'],
  ['ink', 'err-bg', 'invalid example chips'],
  ['ink', 'mark', 'highlighted bad characters'],
  ['bg', 'ink', 'tooltip text on tooltip background'],
];

// WCAG 1.4.11: borders of controls and focus rings need 3:1 against what they sit on.
const UI_PAIRS: Array<[string, string, string]> = [
  ['control', 'surface', 'input border on card'],
  ['control', 'bg', 'input border against input fill'],
  ['accent', 'surface', 'focus ring on card'],
  ['accent', 'bg', 'focus ring on page'],
  ['accent', 'accent-soft', 'focus ring on tinted chips and Output card'],
  ['err', 'bg', 'invalid input border'],
  ['err', 'surface', 'invalid input border on card'],
];

for (const [theme, tokens] of Object.entries(themes)) {
  describe(`contrast (${theme} theme)`, () => {
    for (const [fg, bg, use] of TEXT_PAIRS) {
      it(`text ${fg} on ${bg} is at least 4.5:1 (${use})`, () => {
        expect(contrast(tokens[`--${fg}`], tokens[`--${bg}`])).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const [fg, bg, use] of UI_PAIRS) {
      it(`ui ${fg} on ${bg} is at least 3:1 (${use})`, () => {
        expect(contrast(tokens[`--${fg}`], tokens[`--${bg}`])).toBeGreaterThanOrEqual(3);
      });
    }
  });
}
