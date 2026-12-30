# CARE Dental Chart

The **Dental chart** plugin adds an interactive odontogram to [CARE](https://github.com/ohcnetwork/care_fe)
patient and encounter questionnaires. CARE stores the findings in the questionnaire
response and handles drafts and submission. The plugin needs no separate backend.

![Choosing Zirconia for a crown on tooth 14](docs/chart.png)

## Charting a visit

The chart shows side and biting views of the 32 permanent and 20 primary teeth,
with the patient's right on the viewer's left. Choose **Permanent**, **Mixed** or
**Primary**. Switching between FDI and Universal (ADA) numbering changes the
display only. The browser remembers the numbering preference.

On narrow screens, swipe or use **Patient’s right** and **Patient’s left** to
switch sides. Switching sides leaves the recorded findings unchanged.

- **Inspect** a tooth or open an entry in **Findings** to review it. Inspecting
  alone leaves the answer unchanged. Matching letter codes identify findings
  on the chart and in the list. If a tooth has multiple findings, select the
  specific one in its row. Choose a finding or **Mark tooth without a
  finding** to record the tooth. Each finding has its own notes.
- **Surfaces** apply to **Caries** and **Filled**. Pick one or more areas on a
  tooth's biting view and choose the finding to apply them to. You can also
  select **Pick surfaces** in the panel. Open a recorded finding to toggle
  individual surfaces on the enlarged tooth or by name. **Clear surfaces**
  keeps the finding and its note. A blank surface list means unspecified.
- **Crown material** is optional. Choose **Ceramic**, **Zirconia**, **Metal**,
  **PFM** (porcelain fused to metal), **Stainless steel** or **Resin / Composite**.
  Tap the selected material again to clear it. The crown and its **Notes** stay
  in the chart. Edits reach the questionnaire as you make them. **Done** closes
  the panel.
- **Paint** adds the chosen finding to several teeth. Tap individual teeth,
  drag with a mouse or pen, or choose a quadrant label. With **Caries** or
  **Filled**, tapping a single surface adds it to the finding. Dragging across
  teeth and selecting quadrants preserve existing surface details.
  **Undo paint** reverses the last stroke while its affected rows remain
  unchanged and editable. Confirm **Remove** or **Clear all** to delete
  recorded findings.
- **Keyboard** users can tab into the chart, move with the arrow keys and use
  Enter or Space to inspect or paint. Escape closes the panel and exits Paint.
- **Read-only responses and print** show the recorded teeth, findings, crown
  details and notes together. Surface abbreviations expand into full names.
  Red marks caries, blue marks a filling and a split surface shows both.

![Mesial, occlusal and distal caries on tooth 16](docs/surfaces.png)

![Read-only chart with the crown material, surfaces and notes grouped by tooth](docs/saved-record.png)

## Questionnaire setup

In Studio, choose **Group → Dental chart**. The builder can require at least one
recorded tooth. CARE saves one row per tooth and finding in `sub_results`.
See [SCHEMA.md](SCHEMA.md) for the fields, validation and an example submission.

For existing forms, finish drafts or copy details you need into **Notes**
before upgrading. In Studio, select the Dental chart group, choose **Repair schema**
and save to enable all six materials and the surface picker. Previously
submitted answers remain readable. When copying or editing an older response,
review the material. CARE skips retired choices, including `zirconium`.

The plugin uses CARE's standard LOINC question codes for tooth identification,
observed dental findings, tooth surfaces and crown material. Automatic
encounter observations require CARE to process repeating groups and all
values of a multi-select answer. See [LOINC and observations](SCHEMA.md#loinc-and-observations)
for the mapping, response compatibility and backend requirements.

## How it plugs into CARE

The manifest contributes `care_dental_fe.tooth_chart` to `registeredQuestionGroups`
with an ordinary question schema, a builder and a form renderer. CARE supplies
nullable child bindings, row callbacks and an add-row callback. The same renderer
runs disabled for recorded responses and print.

Keep the mirrored types in [src/types/host.ts](src/types/host.ts) in sync with
the host's group registry contract.

- `src/manifest.tsx` registers the group and lazy renderers.
- `src/lib/group.ts` defines the schema and maps child answers to chart entries.
  `src/lib/validate.ts` checks the saved answers.
- `src/lib/teeth.ts` defines numbering, quadrants and chart rows.
  `src/lib/geometry.ts` orients the tooth drawings.
- `src/lib/markers.ts` defines the legend. `src/lib/chart.ts` and `src/lib/paint.ts`
  handle chart operations and paint undo.
- `src/components/tooth-chart/` contains the group renderer, chart, tooth panel,
  finding editor and summary.
- `public/locale/en.json` provides the English defaults for the `care_dental_fe`
  namespace. Other languages load from `<plugin origin>/locale/<lng>.json`.
- `src/style/index.css` compiles Tailwind utilities against the host's theme tokens
  with `theme(reference)`, without preflight or its own `:root` theme. During the
  build, `scopeToPluginRoot` in `vite.config.ts` scopes selectors to
  `.care-dental-fe` so they cannot override host utilities such as `hidden md:flex`.
  The production entry is `src/index.tsx`. The dev harness uses `index.html`,
  `src/standalone.tsx` and `harness.css` and stays out of the production build.

## Development

```bash
npm install
npm test          # data-model tests (node --test)
npm run typecheck
npm run lint
npm run dev       # run the chart with local state, no CARE needed
```

### In-tree with the host (recommended)

Place a real checkout at `care_fe/apps/care_dental_fe` and run the host's
`npm run dev`. Symlinks are unsupported. The host auto-discovers
`apps/*/src/manifest.tsx`, serves the plugin through its own Vite graph with
HMR, and loads the locale from `/local-plugins/care_dental_fe/locale/<lng>.json`.

### Standalone remote (production)

```bash
npm run build     # dist/assets/remoteEntry.js + dist/locale/
npm run preview   # serves dist/ on :4177
```

Enable the remote with `REACT_ENABLED_APPS` at build time or a backend
`plug_config` row at runtime. For local testing, set the following value.

```
REACT_ENABLED_APPS=ohcnetwork/care_dental_fe@localhost:4177/assets/remoteEntry.js
```

Everything the host owns as a singleton that this plugin imports is declared in
`federation.shared` (`react`, `react-dom`, `react-i18next`). Check the host's
`vite.config.mts` before adding a dependency that the host also ships.

The standalone build stays on **Vite 6** because `@originjs/vite-plugin-federation`
rewrites a CSS placeholder in `remoteEntry.js` during the build. Vite 8's bundler
skips this rewrite, leaving a remote the host cannot load (`e.forEach is not a
function` while enabling the app). The host's own Vite version does not matter
for in-tree development.

## License

The plugin uses the [MIT License](LICENSE). The tooth drawings come from
[React Advanced Odontogram](https://github.com/ZoliQua/React-Advanced-Odontogram)
by Zoltán Dul via [Care UI](https://github.com/ohcnetwork/careui/blob/4f041af8c9177be1bd8094040bff3933864be0d8/src/lib/dental-chart/dental-chart-geometry.ts).
The build includes the [upstream MIT license](public/LICENSE-react-advanced-odontogram.txt).

This material contains content from LOINC (http://loinc.org). LOINC is copyright © Regenstrief Institute, Inc. and the Logical Observation Identifiers Names and Codes (LOINC) Committee and is available at no cost under the license at http://loinc.org/license. LOINC® is a registered United States trademark of Regenstrief Institute, Inc.
