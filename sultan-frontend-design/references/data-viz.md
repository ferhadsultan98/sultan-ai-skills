# Data Visualization Craft

Charts in generated UIs fail in predictable ways: the wrong chart for the data, rainbow palettes, legends the eye must shuttle to, and no accessible equivalent. Use these rules with the chart guidance in `component-patterns.md` and the dashboard shell in `dashboard-patterns.md`.

## Choosing the form

| Data question | Best form | Avoid |
|---|---|---|
| Change over time | line (area only for one cumulative series) | bars for 30+ time points, 3D anything |
| Compare categories | horizontal bar sorted by value | pie, donut, radar |
| Part of a whole (2–3 parts) | single stacked bar or a sentence with numbers | pie with more than 3–4 slices |
| Distribution | histogram, strip/beeswarm, box plot | averages alone |
| Correlation | scatter with a fitted line when meaningful | dual-axis lines |
| A single KPI | number + delta + sparkline | a gauge |
| Fewer than 4 data points | stat cards or a sentence | any chart |

## Volume thresholds

- Bars: ≤15 categories vertical; 15–50 horizontal; >50 becomes a searchable table or a top-N with "others".
- Points: <1,000 SVG is fine; 1,000–10,000 use canvas with downsampling; >10,000 aggregate before drawing.
- Lines: ≤5 series in one chart; beyond that use small multiples with shared axes.
- Tables with 50+ rows virtualize; 1,000+ rows need server pagination or a virtual list.

## Encoding rules

- Bars start at zero; thickness ≤24px with gaps ≥ half the bar width.
- Emphasized series 2.5–3px in the accent; comparison series ≤2px in muted neutrals. Multiple series use a lightness ramp (~12–15% L steps) of one hue before introducing a second hue.
- Label directly at the line end or bar tip and delete the legend whenever possible. Annotate the 1–2 points that matter ("Launch", "Outage").
- 3–5 light gridlines, no chart borders, no drop shadows, no gradients unless the gradient encodes value.
- Never two y-axes. Text never takes the data color (use ink tones for labels).
- Every chart carries a title stating the takeaway, unit, timeframe, and source; numbers in tooltips and tables use tabular figures.
- Semantic color (success/danger) only when the data has that meaning — a revenue line is not "success green".

## Accessibility and states

- Provide an equivalent: a visible or toggleable data table, or a text summary of the key finding, plus keyboard access to data points when the chart is interactive.
- Never rely on color alone between series; add direct labels, dash patterns, or markers.
- Respect `forced-colors`: series must stay distinguishable.
- Design the empty (no data yet), loading (skeleton in the chart's shape), partial (gaps shown as gaps, not zeros), and error states.

## Self-check

- [ ] The chart type answers the stated data question; fewer than 4 points became a stat.
- [ ] Data volume is within the rendering threshold or aggregated.
- [ ] One emphasized series, direct labels, no dual axis, zero baseline for bars.
- [ ] Title states the takeaway with unit, period, and source.
- [ ] A non-visual equivalent exists and color is never the only encoding.
