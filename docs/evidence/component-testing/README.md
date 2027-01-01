# Component testing comparison

Captured with Chromium 156, en-US, 1×, from static builds of the same Input and CTA Button stories. The baseline is `260c5c7f`. The implementation is `bd761fb8`. The after screenshots use the matching root report.

| Story | Viewport | Theme | Baseline | Tests collapsed | Tests expanded |
| --- | --- | --- | --- | --- | --- |
| input | 1440 × 900 | light | [Before](input-1440-light-before.png) | [Closed](input-1440-light-after.png) | [Open](input-1440-light-after-open.png) |
| input | 1440 × 900 | dark | [Before](input-1440-dark-before.png) | [Closed](input-1440-dark-after.png) | [Open](input-1440-dark-after-open.png) |
| input | 390 × 844 | light | [Before](input-390-light-before.png) | [Closed](input-390-light-after.png) | [Open](input-390-light-after-open.png) |
| input | 390 × 844 | dark | [Before](input-390-dark-before.png) | [Closed](input-390-dark-after.png) | [Open](input-390-dark-after-open.png) |
| cta-button | 1440 × 900 | light | [Before](cta-button-1440-light-before.png) | [Closed](cta-button-1440-light-after.png) | [Open](cta-button-1440-light-after-open.png) |
| cta-button | 1440 × 900 | dark | [Before](cta-button-1440-dark-before.png) | [Closed](cta-button-1440-dark-after.png) | [Open](cta-button-1440-dark-after-open.png) |
| cta-button | 390 × 844 | light | [Before](cta-button-390-light-before.png) | [Closed](cta-button-390-light-after.png) | [Open](cta-button-390-light-after-open.png) |
| cta-button | 390 × 844 | dark | [Before](cta-button-390-dark-before.png) | [Closed](cta-button-390-dark-after.png) | [Open](cta-button-390-dark-after-open.png) |

## Measurements

- All eight comparisons had zero document overflow in both states. The Controls button stayed at 95 × 21 px, with 14 px text and 21 px line height. The Tests summary uses the same typography, with 14 px vertical and 12 px horizontal padding.
- The first iframe remained 644 px wide on desktop and 316 px on mobile. It was 80 px tall for Input and 90 px for CTA Button. Measured Controls and frame colors, padding and dimensions matched the baseline in each theme.
- [Before measurements](before.json) and [after measurements](after.json) include computed styles and offset sizes. A collapsed disclosure has no visible case rows.

## Interaction checks

In each configuration, focus the summary and press Enter. Copy the case command, compare the clipboard to the exact command, then select malformed JSON, a mismatched build, a failed case and the current report in sequence. Verify Invalid, Stale, Failed and Passed. Collapse with Space, then check Required or edit Label and verify the change inside the preview.
