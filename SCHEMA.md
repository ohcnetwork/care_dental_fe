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

Each child accepts a single string value. Only `tooth` is required per row.

| Local key        | Question type | Saved value                                 |
| ---------------- | ------------- | ------------------------------------------- |
| `tooth`          | `choice`      | FDI tooth code, such as `"16"` or `"51"`    |
| `type`           | `choice`      | One finding identifier from the table below |
| `crown_stage`    | `choice`      | `preparation` or `placement`                |
| `crown_material` | `choice`      | `ceramic`, `zirconium` or `metal`           |
| `shade_notes`    | `text`        | Free text for shade matching                |

Only rows with `type = "crown"` accept the last three fields. A crown has one
current stage per tooth in a response. Changing it updates the same row and
preserves the material, shade matching notes and general notes. The editor and
validator check the finding within each row because CARE evaluates `enable_when`
against the root response during submission.

**General notes** use the existing `note` property on the row's `tooth` answer.
Each finding on a tooth can have a different note. A tooth marked without a
finding can also have a note, which follows the first finding added to that tooth.

The [tooth options](src/lib/teeth.ts) include the 32 permanent codes `11`–`18`,
`21`–`28`, `31`–`38`, `41`–`48` and the 20 primary codes `51`–`55`, `61`–`65`,
`71`–`75`, `81`–`85`.

| Finding identifier | Meaning            |
| ------------------ | ------------------ |
| `caries`           | Caries             |
| `filled`           | Filled             |
| `missing`          | Missing tooth      |
| `crown`            | Crown              |
| `rct`              | Root canal treated |
| `fractured`        | Fractured          |
| `mobile`           | Mobile             |
| `extract`          | Extraction advised |

[src/lib/markers.ts](src/lib/markers.ts) defines the finding identifiers.
`unknown` is reserved for displaying an unfamiliar finding.

## Rows and empty answers

- Inspecting a tooth creates no row. Explicitly marking a tooth without a finding
  creates a row with an empty `type`. This makes no claim about the tooth's health.
- A missing tooth requires `type = "missing"`. An absent row means no answer.
- Multiple findings on one tooth occupy separate rows. The chart combines them visually.
- CARE represents a cleared child value as `values: []` and omits unanswered children
  on submission. If the chart has no rows, CARE omits the group.
- Removing a finding removes its row, including its notes and any crown details.
  Undoing a paint stroke removes its newly added rows and restores previous plain
  selections. Undo is disabled if it would discard new details or notes.
- A required group needs at least one recorded row.

## Submitted answer example

This parent result in `results` records crown preparation and root canal treatment
on tooth 16, plus a plain selection of tooth 21. The IDs stand in for saved
question IDs.

```json
{
  "question_id": "dental-group-id",
  "sub_results": [
    [
      {
        "question_id": "tooth-id",
        "values": [{ "value": "16" }],
        "note": "Temporary crown fitted."
      },
      { "question_id": "type-id", "values": [{ "value": "crown" }] },
      { "question_id": "stage-id", "values": [{ "value": "preparation" }] },
      { "question_id": "material-id", "values": [{ "value": "zirconium" }] },
      {
        "question_id": "shade-id",
        "values": [{ "value": "A2, match adjacent premolar" }]
      }
    ],
    [
      { "question_id": "tooth-id", "values": [{ "value": "16" }] },
      { "question_id": "type-id", "values": [{ "value": "rct" }] }
    ],
    [{ "question_id": "tooth-id", "values": [{ "value": "21" }] }]
  ]
}
```

The parent has no custom chart value. CARE serializes a frontend entry such as
`{ type: "string", value: "16" }` as `{ value: "16" }`.

## Submission validation

CARE calls [validateToothChart](src/lib/validate.ts) for enabled, compatible groups.
It checks single string values, choices against the saved `answer_option` lists,
text notes and the restriction on crown fields. Repeating a tooth and finding
pair, including a plain selection, produces a group error. Two crown stages
on separate rows for one tooth count as a duplicate. Field errors identify
the child question and row path. CARE checks required fields and rows.

## Presentation and compatibility

FDI codes identify teeth. Universal numbering, dentition view, Inspect or Paint
mode, the active tooth, undo state, drawing and colors are display preferences
or transient state. Read-only responses and print derive the chart and findings
summary from the stored rows.

New charts use the current schema. Older forms use their saved fields and
support notes on the tooth answer. Forms without `type` can still record plain
selections. To add the optional crown fields, open the group in Studio, choose
**Repair schema** and save. CARE preserves matching IDs where possible and
leaves historical answers unchanged. Without the plugin, CARE renders the
ordinary child questions.
