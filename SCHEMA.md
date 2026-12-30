# Dental chart schema

[TOOTH_CHART_SCHEMA](src/lib/group.ts) defines the questionnaire fields.
The [manifest](src/manifest.tsx) registers the group and its validator.

## Group

| Property                             | Value                             |
| ------------------------------------ | --------------------------------- |
| Plugin                               | `care_dental_fe`                  |
| Group identifier (`structured_type`) | `care_dental_fe.tooth_chart`      |
| Question type                        | `group`                           |
| Repeating                            | Yes                               |
| Subjects                             | `encounter`, `patient`            |
| One row                              | One tooth and an optional finding |

CARE creates the parent and child question IDs. Local keys become
`<group.link_id>__<key>` in the saved questionnaire, for example `dental__tooth`.
Each row in `sub_results` uses the same saved child question IDs.

## Fields

Only `tooth` is required per row. Each child accepts a single string value
except for `surfaces`, which accepts multiple choices.

| Local key        | Question type | Saved value                              |
| ---------------- | ------------- | ---------------------------------------- |
| `tooth`          | `choice`      | FDI tooth code, such as `"16"` or `"51"` |
| `type`           | `choice`      | Treatment or legacy finding identifier   |
| `finding`        | `choice`      | Observed physical finding identifier     |
| `crown_material` | `choice`      | One optional crown material              |
| `surfaces`       | `choice`      | One value per recorded surface, repeats  |

**Crown material** is optional and only valid for `type = "crown"`. Changing
or clearing it preserves the crown and its note. With no selection, CARE
omits the answer on submission. The editor and validator check the treatment
within each row because CARE evaluates `enable_when` against the root response
during submission.

| Material                       | Stored value      |
| ------------------------------ | ----------------- |
| Ceramic                        | `ceramic`         |
| Zirconia                       | `zirconia`        |
| Metal                          | `metal`           |
| PFM (porcelain fused to metal) | `pfm`             |
| Stainless steel                | `stainless_steel` |
| Resin / Composite              | `resin_composite` |

**General notes** use the existing `note` property on the row's `tooth` answer.
Each finding on a tooth can have a different note. A tooth marked without a
finding can also have a note, which follows the first finding added to that tooth.

**Surfaces** are optional for `caries` and `filled`. Each row records its own
set of surfaces. If both findings affect one tooth, each can have different
surfaces. An empty or missing answer means the clinician did not specify any
surfaces. The chart never assigns them from the finding alone.

The display and write order follows [the tooth anatomy](src/lib/surfaces.ts)
for both permanent and primary teeth.

| Code | Surface            | Applies to                                          |
| ---- | ------------------ | --------------------------------------------------- |
| `M`  | Mesial             | All teeth                                           |
| `O`  | Occlusal           | Premolars and molars                                |
| `I`  | Incisal            | Incisors and canines                                |
| `D`  | Distal             | All teeth                                           |
| `B`  | Buccal or labial   | Buccal on posterior teeth, labial on anterior teeth |
| `L`  | Lingual or palatal | Lingual on lower teeth, palatal on upper teeth      |

The [tooth options](src/lib/teeth.ts) include the 32 permanent codes `11`–`18`,
`21`–`28`, `31`–`38`, `41`–`48` and the 20 primary codes `51`–`55`, `61`–`65`,
`71`–`75`, `81`–`85`.

| Field on current forms | Saved value | Meaning            |
| ---------------------- | ----------- | ------------------ |
| `type`                 | `crown`     | Crown              |
| `type`                 | `rct`       | Root canal treated |
| `type`                 | `extract`   | Extraction advised |
| `finding`              | `caries`    | Caries             |
| `finding`              | `filled`    | Filled             |
| `finding`              | `missing`   | Missing tooth      |
| `finding`              | `fractured` | Fractured          |
| `finding`              | `mobile`    | Mobile             |

[src/lib/markers.ts](src/lib/markers.ts) defines the finding identifiers.
`unknown` is reserved for displaying an unfamiliar finding.

## LOINC and observations

See the [proposed storage design](docs/treatment-storage.md) for coded findings,
procedure history and recommendations. The fields below describe the current plugin.

The [question codes](src/lib/terminology.ts) use CARE's default
[observation value set](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/observation/valueset.py#L5-L14).
Each code is stored on the child question in `Question.code`, with system
`http://loinc.org`. Answers remain plain strings. The codes are active nominal
terms in [LOINC Table Core 2.83](https://github.com/rvandewater/sumeds-ontologies/tree/69eb655a4d06f66bb1f276509cffa079483d0a86/ontologies/LOINC/2.83).

| Child field      | LOINC                                 | Long common name                   | Example answer                 |
| ---------------- | ------------------------------------- | ---------------------------------- | ------------------------------ |
| `tooth`          | [32884-9](https://loinc.org/32884-9/) | Identification {Tooth}             | `16`                           |
| `finding`        | [32478-0](https://loinc.org/32478-0/) | Physical findings of Teeth and gum | `caries`                       |
| `surfaces`       | [32889-8](https://loinc.org/32889-8/) | Surface [Identifier] Tooth         | `M`, `O`, `D` as three answers |
| `crown_material` | [34048-9](https://loinc.org/34048-9/) | Dental material used/Proposed      | `ceramic`                      |

A row carries at most one marker. **Treatment or other finding** (`type`) is
the only uncoded question. It covers treatment history and advice. In particular,
`extract` records a recommendation and provides no evidence of a completed
extraction. CARE stores these answers in the questionnaire response without
creating a separate LOINC observation for the treatment.

The original `type` choices remain intact so CARE can bind older forms.
Forms without `finding` keep writing their markers to `type`. To read data
across versions, use the first populated value of `finding` or `type`.
Existing answers are never copied into the new field automatically.

### Encounter submission

New questions carry their LOINC codes without build settings. On an existing
questionnaire select the dental group in Studio, choose **Repair schema** and
save. Review any site-specific child codes before repair. The plugin leaves
the parent as an ordinary repeating group. No panel code is assigned.

[CARE at 41c77bc](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/questionnaire/utils.py#L382-L479)
saves all questionnaire answers but skips ordinary repeated rows during
observation conversion. It can also drop all but the last surface when
converting repeated choices. Automatic observations require a backend that
handles both cases. Check that the backend processes each populated row
and emits one observation per selected value. Patient-only questionnaires
store the response without encounter observations.

Verify with a test encounter by recording caries MOD and a filling DB on
tooth 16. Group the observations by `parent` in the observation API. The two
rows should have distinct parent IDs. Each should include the tooth, its
finding and all its individual surfaces. Check the note on each tooth answer.
An empty chart should produce no observations.

## Rows and empty answers

- Inspecting a tooth creates no row. Explicitly marking a tooth without a finding
  leaves both `type` and `finding` empty. This makes no claim about tooth health.
- A missing tooth has the `missing` marker. An absent row means no answer.
- Multiple findings on one tooth occupy separate rows. The chart combines them visually.
- CARE represents a cleared child value as `values: []` and omits unanswered children
  on submission. If the chart has no rows, CARE omits the group.
- Removing a finding removes its row, including its notes, surfaces and crown details.
  Undoing a paint stroke removes its newly added rows and restores previous plain
  selections. Undoing a surface added to an existing finding restores its previous
  surfaces. Undo is disabled if it would discard new details or notes.
- A required group needs at least one recorded row.

## Submitted answer example

This parent result in `results` records a zirconia crown and root canal treatment
on tooth 16, a filling on the mesial and occlusal surfaces of tooth 26 and a
plain selection of tooth 21. The IDs stand in for saved question IDs.

```json
{
  "question_id": "dental-group-id",
  "sub_results": [
    [
      {
        "question_id": "tooth-id",
        "values": [{ "value": "16" }],
        "note": "Review at next visit."
      },
      { "question_id": "type-id", "values": [{ "value": "crown" }] },
      { "question_id": "material-id", "values": [{ "value": "zirconia" }] }
    ],
    [
      { "question_id": "tooth-id", "values": [{ "value": "16" }] },
      { "question_id": "type-id", "values": [{ "value": "rct" }] }
    ],
    [
      { "question_id": "tooth-id", "values": [{ "value": "26" }] },
      { "question_id": "finding-id", "values": [{ "value": "filled" }] },
      {
        "question_id": "surfaces-id",
        "values": [{ "value": "M" }, { "value": "O" }]
      }
    ],
    [{ "question_id": "tooth-id", "values": [{ "value": "21" }] }]
  ]
}
```

The parent has no custom chart value. CARE serializes a frontend entry such as
`{ type: "string", value: "16" }` as `{ value: "16" }`.

## Submission validation

CARE calls [validateToothChart](src/lib/validate.ts) for enabled, compatible groups.
It checks answer counts, choices against the saved `answer_option` lists,
text notes and the restriction on crown material. Surfaces must be distinct
and valid for the tooth and finding. Repeating a tooth and finding pair,
including a plain selection, produces a group error even when the material or
surfaces differ. Field errors identify the child question and row path.
CARE checks required fields and rows.

## Presentation and compatibility

FDI codes identify teeth. Universal numbering, dentition view, Inspect or Paint
mode, the active tooth, undo state, drawing and colors are display preferences
or transient state. Read-only responses and print derive the chart and findings
summary from the stored rows.

New charts use the current schema. Older forms use their saved fields and
support notes on the tooth answer. Forms without `type` can still record plain
selections. To update the fields and codes, open the group in Studio, choose
**Repair schema** and save. CARE preserves matching IDs where possible and
leaves historical answers unchanged. Without the plugin, CARE renders the
ordinary child questions.

Forms with the earlier three material choices, `crown_stage` or `shade_notes`
require **Repair schema** before CARE will accept new submissions. Finish
drafts or copy important details into **Notes** before upgrading. Original
submitted responses retain their values in CARE's standard group view.
Draft restore, edit and copy into the new form skip retired fields and
the old `zirconium` option. Verify the material before selecting **Zirconia**.
CARE preserves the `crown_material` question ID and its LOINC code `34048-9` on
repair when upgrading the three-choice version.
