# Developing care_dental_fe

This guide is for developers. For what the plugin does in CARE, see [README.md](README.md). For the saved data format, see [SCHEMA.md](SCHEMA.md).

## CARE compatibility

| Branch     | CARE versions |
| ---------- | ------------- |
| `care-3.1` | 3.1 and later |

This plugin follows CARE's [compatibility-branch model](https://openhealthcarenetwork.atlassian.net/wiki/spaces/CareEngineering/pages/19038441/Care+Versioning#Care-Plugin-Versioning). A `care-X.Y` branch names the lowest CARE version it supports, and stays current until a CARE release changes the plugin interface and a new `care-X.Z` branch starts. Releases within a branch use semantic versioning and immutable tags. Deploy the newest branch that does not exceed your CARE version.

## Chart and storage

The plugin registers `care_dental_fe.tooth_chart` for encounter and patient
questionnaires. The editor and read-only view share an anatomical chart.
**Inspect** opens one tooth and **Paint** applies a finding to several.
Caries and fillings have independent surface selections. Crowns have a
single optional material selected from six choices. Every finding can
have its own note.

CARE stores rows in `sub_results` on the questionnaire response. Each row
records an FDI tooth and at most one finding or treatment. The optional
`crown_material` and `surfaces` fields apply only to the corresponding row.
Notes use the tooth answer's `note` property. CARE checks required fields
and rows. The plugin checks the saved choices, duplicates, surface anatomy
and material applicability.

See [SCHEMA.md](SCHEMA.md) for the five questions, four LOINC codes, answer
examples, upgrade steps and backend requirements for observation conversion.
The chart itself needs no separate backend.

## How it plugs into CARE

The manifest contributes `registeredQuestionGroups`, containing an ordinary question
schema, a builder renderer, and a form renderer. The renderer receives nullable child
bindings, row callbacks and an add-row callback. The host uses the same form
renderer, disabled, for recorded responses and print.

The host types used by the plugin are mirrored in [`src/types/host.ts`](src/types/host.ts).
Keep them in sync with the host's group registry contract.

- `src/manifest.tsx` registers the group and lazy renderers.
- `src/lib/group.ts` maps the questions to chart entries. `validate.ts`
  checks saved answers and `terminology.ts` defines the LOINC codes.
- `src/lib/teeth.ts`, `geometry.ts` and `surfaces.ts` define numbering,
  tooth anatomy and valid surfaces.
- `src/lib/chart.ts` and `paint.ts` implement chart updates and undo.
- `src/components/tooth-chart/` holds the editor, surface selector, chart
  and read-only summary.
- `public/locale/en.json` provides English defaults. CARE can load additional
  languages from `<plugin origin>/locale/<lng>.json`.

## Styling

The editor and chart use a light background, CARE's primary palette and
fixed colors for clinical markings. The builder uses the host theme.
Production loads `src/index.tsx`. The standalone harness uses
`index.html` and `src/standalone.tsx` with local sample data.

- `src/components/ui/` holds copies of the CareUI components shipped in `care_fe/src/components/ui/`, made with care_fe's `npm run clone-component -- @/components/ui/<name> care_dental_fe`. Do not edit them; re-clone with `--force` to pick up CARE updates. A component that portals (Select, Tooltip, Popover, …) must mount its popup in the plug root (`src/lib/plug-root.ts`), marked as a plugin adaptation, so the scoped stylesheet still reaches it.
- `src/style/careui.css` maps Tailwind utilities to CARE's tokens as a reference only (`bg-primary` → `var(--primary)`); it declares no token of its own. Copy its blocks again from `care_fe/src/style/careui.css` when CARE's theme changes.
- The production stylesheet is scoped to `.care-dental-fe` so its utilities cannot restyle CARE. `npm run guard` checks the build: every rule is scoped, no CareUI token is redeclared, and no chunk calls hooks on a bundled React.
- The standalone harness has no CARE around it, so `src/style/harness.css` declares CARE's tokens (the `:root` and `.dark` blocks of `care_fe/src/style/careui.css`) for `npm run dev` only.

## Development

```bash
npm install
npm test          # data-model tests (node --test)
npm run typecheck
npm run lint
npm run dev       # standalone harness: the chart with local state, no CARE needed
```

### In-tree with the host (recommended)

Place this repository at `care_fe/apps/care_dental_fe` as a real directory (not a symlink)
and run the host's `npm run dev`. The host auto-discovers `apps/*/src/manifest.tsx`, serves
the plugin through its own Vite graph with HMR, and loads the locale from
`/local-plugins/care_dental_fe/locale/<lng>.json`.

### Standalone remote (production)

```bash
npm run build     # dist/assets/remoteEntry.js + dist/locale/
npm run guard     # checks the build (see Styling)
npm run preview   # serves dist/ on :4177
```

Enable it on the host with `REACT_ENABLED_APPS` (build-time) or a backend `plug_config`
row (runtime), e.g. for local testing:

```
REACT_ENABLED_APPS=ohcnetwork/care_dental_fe@localhost:4177/assets/remoteEntry.js
```

Everything the host owns as a singleton that this plugin imports is declared in
`federation.shared` (`react`, `react-dom`, `react-i18next`) — see the host's
`vite.config.mts` before adding a dependency that the host also ships.

The standalone build stays on **Vite 6**: `@originjs/vite-plugin-federation` rewrites a CSS
placeholder in `remoteEntry.js` during the build, and under Vite 8's bundler that rewrite
does not happen, leaving a remote the host cannot load (`e.forEach is not a function` while
enabling the app). The host's own Vite version does not matter for in-tree development.

## License

The plugin uses the [MIT License](LICENSE). The tooth drawings come from
[React Advanced Odontogram](https://github.com/ZoliQua/React-Advanced-Odontogram)
by Zoltán Dul via [Care UI](https://github.com/ohcnetwork/careui/blob/4f041af8c9177be1bd8094040bff3933864be0d8/src/lib/dental-chart/dental-chart-geometry.ts).
The build includes the [upstream MIT license](public/LICENSE-react-advanced-odontogram.txt).

This material contains content from LOINC (http://loinc.org). LOINC is copyright © Regenstrief Institute, Inc. and the Logical Observation Identifiers Names and Codes (LOINC) Committee and is available at no cost under the license at http://loinc.org/license. LOINC® is a registered United States trademark of Regenstrief Institute, Inc.
