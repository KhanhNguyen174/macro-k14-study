# Design: the chart

A nautical chart of the Ramsey phase plane. The student is a navigator: many courses run aground,
one channel reaches port. The world is drawn from the model, never pasted on as decoration.

## Rules of the world

- **Water** is the page (`--paper`, `--sea-1..3`), **land** (`--land*`) holds titles, exam questions and cautions,
  **magenta** (`--accent`) is only what the navigator adds: actions, the current course, progress.
- **Graduated bars** (alternating ink/blank) mark real scales: chart border, plot axes, sliders. Not used as ornament.
- **Soundings** on the home chart are computed: periods until the plan starting there fails.
- Chapter and lab plates are plotted from `js/models/`, so each picture is true.
- Dark theme is the night chart: dim water, dim land, no pure white.

## Type

Archivo (variable width) for interface and headings, widened to 104–118% as size grows. Literata for reading.
Reading measure 43rem. Display equations are left-aligned with an indent, on the text's own edge.

## Layout

Top bar with a contents panel, no permanent sidebar. Chapters: water header with plate, section rail, text;
the thin track under the bar shows position by section length. Below 1100px the home title leaves the chart.

## Motion

One authored moment: the ship sails its course on the home chart. Everything else is state feedback.
`prefers-reduced-motion` draws the finished course.

## Avoid

Small labels above headings, grids of identical cards, coloured side bars, gradients, glass, glyph icons.

Tokens: `css/tokens.css`. Components: `css/components.css`.
