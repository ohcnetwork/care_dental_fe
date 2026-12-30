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

| Local key        | Question type | Saved value                                 |
| ---------------- | ------------- | ------------------------------------------- |
| `tooth`          | `choice`      | FDI tooth code, such as `"16"` or `"51"`    |
| `type`           | `choice`      | One finding identifier from the table below |
| `crown_stage`    | `choice`      | `preparation` or `placement`                |
| `crown_material` | `choice`      | `ceramic`, `zirconium` or `metal`           |
| `shade_notes`    | `text`        | Free text for shade matching                |
| `surfaces`       | `choice`      | One value per recorded surface, repeats     |

**Crown details** (`crown_stage`, `crown_material`, `shade_notes`) are
available only on rows with `type = "crown"`. A crown has one
current stage per tooth in a response. Changing it updates the same row and
preserves the material, shade matching notes and general notes. The editor and
validator check the finding within each row because CARE evaluates `enable_when`
against the root response during submission.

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

## SNOMED CT and observations

The plugin supplies [SNOMED CT mappings](src/lib/terminology.ts) in
`answer_option[].code` with system `http://snomed.info/sct`. FDI and the short
choice values remain the chart's identifiers. A choice's code describes
the selected answer. CARE uses `Question.code` to identify what was asked.
For example, putting the mesial concept on the surfaces question would
label every answer as mesial.

| Answer      | SNOMED CT                                 | Meaning                                             |
| ----------- | ----------------------------------------- | --------------------------------------------------- |
| `tooth`     | [52 codes by FDI](src/lib/terminology.ts) | Permanent and deciduous tooth structures            |
| `M`         | `8483002`                                 | Mesial surface                                      |
| `O`         | `83473006`                                | Occlusal surface                                    |
| `I`         | `56671003`                                | Incisal border                                      |
| `D`         | `90933009`                                | Distal surface                                      |
| `B`         | `62579006`                                | Vestibular surface, covering both buccal and labial |
| `L`         | `72203008`                                | Lingual surface, shown as palatal for upper teeth   |
| `caries`    | `80967001`                                | Dental caries                                       |
| `filled`    | `278550007`                               | Dental filling present                              |
| `missing`   | `234948008`                               | Tooth absent                                        |
| `fractured` | `36202009`                                | Fracture of tooth                                   |
| `mobile`    | `283021003`                               | Mobile tooth                                        |

The chart keeps the FDI number with each surface so it can show the precise
label for B and L. A crown entry can describe preparation. An extraction
recommendation describes a plan. The plugin keeps those markers, root canal
treatment, crown stages and materials as local values to avoid implying a
completed procedure or applying an unverified code.

The mappings use [HL7 Europe eHDSI Body Site 8.1.0](https://github.com/hl7-eu/EHDSI-Terminology-package/blob/25202ea6a0dedb590840c93b8d595b66cdab962f/input/fsh/valuesets/mvc/eHDSIBodySite.fsh),
[HL7 CDA Dental Data Exchange](https://github.com/HL7/CDA-dental-data-exchange/blob/f6011112ae941a98bc2753bce8a9777b9ead637f/Schematron/HL7%20CDA%20R2%20Implementation%20Guide_%20Dental%20Data%20Exchange%20Release%201%20-%20US%20Realm.xml)
and [SNOMED International's surface options](https://github.com/IHTSDO/sct-implementation-demonstrator/blob/42820ff793a90a826525eb98099902141f67fd17/src/app/benefits-demo/dentistry-record/data/dental-surface-options.ts).
Check activity and local applicability in the deployment's SNOMED CT edition.
The [dentistry guide](https://github.com/SNOMED-Documents/snomed-dentistry-ig/blob/0017d3b30d8ce813f32eba674eaef4e9581c24e1/fhir-representation/fhir-representation.md#odontogram-tooth-level-recording)
distinguishes the finding from its anatomical site.

### Optional encounter observations

The default build records questionnaire answers. In
[CARE 41c77bc](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/questionnaire/utils.py#L382-L479),
the [observation question value set](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/observation/valueset.py#L5-L14)
defaults to LOINC. The backend drops fixed option codes during question save,
keeps only the last repeated value during observation conversion and can create
an empty panel. The questionnaire response still contains all selected surfaces.

1. Use a CARE release with fixes for those behaviors or review and apply the
   companion backend patch to that revision. Confirm that saved choice options
   retain their codes and that each repeated value yields a separate component.
2. Set `VITE_DENTAL_OBSERVATION_CODES` at build time to a JSON object keyed
   by child field name. Each value is a distinct `{ system, code, display }`
   object approved for the site's `system-observation` value set. Include
   `tooth`, `type` and `surfaces` together so every finding retains its location.
   Include `crown_stage`, `crown_material` and `shade_notes` to carry those
   details into the observation too. The [binding helper](src/lib/observations.ts)
   checks the structure. CARE validates terminology when the form is saved.
3. In an encounter questionnaire, add the group or **Repair schema**. In the
   group's **Coding** tab select the approved panel code, enable **Component**
   (`is_component`) and save. Keep the same bindings when repairing the form.
   The plugin manages the child codes. Patient-only forms store responses
   without creating encounter observations.
4. Verify in a test encounter. Record caries MOD and a filling DB on tooth 16
   with different notes. The observation API should return two panels, each
   with its own tooth, finding and surface components. Confirm that an empty
   chart creates no panel. Query without `ignore_group` to include panels.
   A plain selection has a tooth component only and implies no diagnosis.

## Rows and empty answers

- Inspecting a tooth creates no row. Explicitly marking a tooth without a finding
  creates a row with an empty `type`. This makes no claim about the tooth's health.
- A missing tooth requires `type = "missing"`. An absent row means no answer.
- Multiple findings on one tooth occupy separate rows. The chart combines them visually.
- CARE represents a cleared child value as `values: []` and omits unanswered children
  on submission. If the chart has no rows, CARE omits the group.
- Removing a finding removes its row, including its notes, surfaces and crown details.
  Undoing a paint stroke removes its newly added rows and restores previous plain
  selections. Undoing a surface added to an existing finding restores its previous
  surfaces. Undo is disabled if it would discard new details or notes.
- A required group needs at least one recorded row.

## Submitted answer example

This parent result in `results` records crown preparation and root canal treatment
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
    [
      { "question_id": "tooth-id", "values": [{ "value": "26" }] },
      { "question_id": "type-id", "values": [{ "value": "filled" }] },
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
`{ type: "string", value: "16" }` as `{ value: "16" }`. When a host persists
fixed option codes, reopening and submitting a coded choice can send
`{ coding: { system, code, display } }`. CARE resolves the stored coding
against the matching option when reopening the response.

## Submission validation

CARE calls [validateToothChart](src/lib/validate.ts) for enabled, compatible groups.
It checks answer counts, choices against the saved `answer_option` lists,
text notes and the restriction on crown fields. Surfaces must be distinct and
valid for the tooth and finding. Repeating a tooth and finding
pair, including a plain selection, produces a group error. Two crown stages
or different surfaces of the same finding on separate rows for one tooth count
as a duplicate. Field errors identify
the child question and row path. CARE checks required fields and rows.

## Presentation and compatibility

FDI codes identify teeth. Universal numbering, dentition view, Inspect or Paint
mode, the active tooth, undo state, drawing and colors are display preferences
or transient state. Read-only responses and print derive the chart and findings
summary from the stored rows.

New charts use the current schema. Older forms use their saved fields and
support notes on the tooth answer. Forms without `type` can still record plain
selections. To add the optional crown or surface fields, open the group in Studio, choose
**Repair schema** and save. CARE preserves matching IDs where possible and
leaves historical answers unchanged. Without the plugin, CARE renders the
ordinary child questions.
