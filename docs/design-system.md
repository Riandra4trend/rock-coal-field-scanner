# Field kit design system

Field kit is a field instrument, not an office app. Its users stand at a pit face, a trench or a core shed in tropical sun, often wearing gloves, sometimes in rain, with patchy signal and a phone that may be dusty. So the interface is high contrast for direct sunlight, every control is at least 48 dp for gloved hands, each screen has one primary action, and colour is reserved for meaning: signal lime only for the next action, ore gold only for mineral flags, alert red only for problems, each paired with an icon and a word. A permanent "Indicative screening, not an assay" banner in chalk on coal sits above every screen, because the most dangerous failure of this product is a screening result mistaken for a lab result.

The tokens live in code, in `mobile/src/theme/tokens.ts`; `mobile/src/theme/tokens.test.ts` checks the contrast of every colour pair the components use, with the WCAG formula in `mobile/src/theme/contrast.ts`.

## Colour

| Token | Hex | Role | Contrast where used |
| --- | --- | --- | --- |
| Basalt `COLOR.BASALT` | `#1c1917` | All text and icons by default, including text on lime and gold fills; outlines of inputs and buttons | 16.7:1 on chalk, 14.2:1 on sandstone light, 10.5:1 on sandstone, 5.7:1 on lime, 5.4:1 on gold |
| Basalt muted `COLOR.BASALT_MUTED` | `#44403c` | Secondary text: captions, hints, units, inactive tabs | 9.8:1 on chalk, 8.3:1 on sandstone light, 6.1:1 on sandstone |
| Chalk `COLOR.CHALK` | `#fafaf9` | Screen background; callouts and chips that must carry red text; banner text on coal | 14.5:1 as text on coal |
| Sandstone `COLOR.SANDSTONE` | `#d6c7a1` | Input fills, inactive segments, neutral chips, interval bands in charts | Inputs also get a basalt outline, because sandstone barely stands off chalk (1.6:1) |
| Sandstone light `COLOR.SANDSTONE_LIGHT` | `#efe7d3` | Card surfaces, the active tab | Carries basalt and muted text only |
| Coal `COLOR.COAL` | `#262626` | The indicative banner, dark status chips ("Lab result in", "Waiting for signal"), photo placeholders | Chalk text at 14.5:1 |
| Ore gold `COLOR.ORE_GOLD` | `#b8860b` | Mineral flags only (Au, Cu, Ni, S and other raised elements), as a fill behind basalt text | Never text on chalk (3.1:1) |
| Signal lime `COLOR.SIGNAL_LIME` | `#65a30d` | The single primary action on each screen, with basalt text | Lime against chalk is 2.96:1, just under the 3:1 non-text minimum, so the primary button always carries a 2 px basalt outline |
| Alert red `COLOR.ALERT_RED` | `#dc2626` | Errors, refusals, failed checks, "outside the interval", possible drift | 4.6:1 as text on chalk; only 3.9:1 on sandstone light, so red text inside a card always sits in a chalk callout; red outlines and icons on cards pass the 3:1 non-text minimum |

## Typography

Atkinson Hyperlegible, designed by the Braille Institute for low-vision readers, sets all text (`FONT.REGULAR` 400 and `FONT.BOLD` 700). It is bundled with the app through `@expo-google-fonts/atkinson-hyperlegible`, so it works offline and on the web export without a font CDN. Its deliberately distinct letterforms (0 and O; 1, I and l) keep sample IDs such as `CP-26-0190` unambiguous when read off a label in glare.

| Token | Size / line height | Used for |
| --- | --- | --- |
| `TYPE.CAPTION` | 15 / 20 | Notes, hints, units, timestamps |
| `TYPE.LABEL` | 16 / 22 | Field labels, chips, table values |
| `TYPE.BODY` | 17 / 24 | Body text, input values |
| `TYPE.TITLE` | 21 / 28 | Card titles, prediction set members, button labels |
| `TYPE.VALUE` | 25 / 32 | Headline numbers: the GAR range, summary tiles |
| `TYPE.HEADLINE` | 27 / 34 | Screen titles and the sample ID |

Titles, headlines and values are bold; the smallest text is 15 px. Every number is printed with its unit and basis ("GAR, gross as received: 4,314 to 4,850 kcal/kg"), and every estimate with its interval level.

## Spacing, shape and layout

- Spacing scale `SPACE`: 4, 8, 12, 16, 24, 32
- Radii `RADIUS`: 6 (bars), 10 (buttons, inputs, callouts), 14 (cards), pill (chips)
- Borders `BORDER`: 1 px for inputs and outline chips, 2 px for buttons, focused or invalid inputs, danger chips and callouts
- Touch `TOUCH`: 48 dp minimum for every control, 56 dp for the primary button
- Layout `LAYOUT`: a 16 px gutter; content capped at 1,180 px; at 900 px and wider, screens split into two columns; at 1,100 px and wider, the bottom tab bar becomes a 232 px sidebar and the footer action is capped at 440 px and aligned right

## Components

All in `mobile/src/components/`, built on React Native primitives with no UI kit, so the same components render on Android, iOS and the web export.

| Component | What it does |
| --- | --- |
| `IndicativeBanner` | The permanent chalk-on-coal "Indicative screening, not an assay" banner above every screen |
| `Screen` | Scrolling content with a heading and a sticky footer that holds the one primary action |
| `PrimaryButton` | Lime fill, 2 px basalt outline, 56 dp, bold title; shows a spinner and its busy label while working |
| `SecondaryButton` | Chalk fill, basalt outline, 48 dp; `compact` for a back button that does not stretch |
| `Card` | Sandstone light surface with an icon and a title |
| `TextField` | Sandstone fill with a basalt outline, the unit inside the field, a hint below; focus thickens the outline to 2 px, an error turns it red and shows a red callout |
| `Segmented` | Large choices instead of dropdowns (basis, site, sample filter); the selected segment is basalt with chalk text |
| `Chip` | Status by icon and word as well as colour: neutral, mineral (gold), danger (red outline on chalk), dark, outline |
| `Callout` | Chalk box with a 2 px outline, icon and bold text; the only place red text appears inside a card |
| `KeyValue` | A labelled value row with a hairline divider |
| `RangeBar` | An interval drawn as a band with the estimate as a bar and, when the lab has reported, the lab value as a ring |
| `LoadingState`, `EmptyState`, `ErrorState` | The three non-data states every remote view uses; errors name the cause and offer "Try again", with the server's request ID as a reference when the server answered |
| `SyncChip`, `SampleStatusChip`, `FlagChip` | Queue state, custody state and pXRF flag level, each with its own icon and label |

## Accessibility rules

- Text meets WCAG AA (4.5:1) everywhere it is used, and the tests fail if a token change breaks a pair
- Colour never carries meaning alone: chips pair colour with an icon and a word; residual points inside an interval are filled, points outside are hollow red rings; failed checks carry an icon and a sentence
- Red text only on chalk, gold never as text, lime only behind basalt text with a basalt outline
- Every control is at least 48 dp; the primary action is full width on a phone, at the bottom of the screen, where a gloved thumb finds it
- One primary action per screen: save the sample, sync now, send to lab, import lab results, save settings
- Inputs are labelled, show their unit, accept a decimal comma as typed on Indonesian keyboards, and say what is wrong next to the field
- Roles are set for assistive technology: `alert` on errors and danger callouts, `radiogroup` and `radio` on segmented choices, `button` on pressables, `progressbar` on loading states
- Uncertainty is part of the content, not decoration: prediction sets list every member, ranges show their level, and the model says it was trained on synthetic textures
- The app speaks the field team's language: English or Bahasa Indonesia from Settings, with Indonesian decimal commas and thousands points, and units (kcal/kg, ppm) left as the trade writes them
