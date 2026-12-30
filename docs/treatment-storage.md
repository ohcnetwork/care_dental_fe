# Storing dental findings, prior work and recommendations

**Proposed design for CARE.** The [current schema](../SCHEMA.md) still stores
`crown`, `rct` and `extract` in `type`. Keep one chart, but give each entry
a clear clinical meaning. A dentist can see a crown, learn of a previous root
canal and recommend an extraction in the same visit. These facts have different
consequences for the patient's record.

| New chart action           | CARE questionnaire field                                          | SNOMED CT answer                              | Clinical record when appropriate                                                                                                                                          |
| -------------------------- | ----------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Crown present              | `finding` · [LOINC 32478-0](https://loinc.org/32478-0/)           | `278552004` Dental crown present              | An Observation of the tooth on exam. Record the material separately when known.                                                                                           |
| Prior root canal treatment | `procedure_history` · [LOINC 32880-7](https://loinc.org/32880-7/) | `1264277001` Treatment of root canal of tooth | Link to a known Procedure. Create a historical Procedure with status `completed` only when prior completion is confirmed.                                                 |
| Extraction advised         | `recommendation` · the field itself conveys advice                | `55162003` Tooth extraction                   | Keep the recommendation in the response. If a clinician chooses to initiate a request for review, use ServiceRequest with `intent=proposal` and initially `status=draft`. |

**Why a single LOINC code would lose information.** [29300-1](https://loinc.org/29300-1/)
identifies a procedure type. It conveys neither history nor intent. The older
`type` field can also contain physical findings. [34026-5](https://loinc.org/34026-5/)
asks for the type of prosthesis. The clinical fact we want here is that a crown
is present. A documented fitting is a separate procedure (`426222000`).
[34009-1](https://loinc.org/34009-1/) asks about a previous extraction.
No matching nominal question for tooth extraction advice surfaced in the
[LOINC 2.83 data reviewed](https://github.com/rvandewater/sumeds-ontologies/tree/69eb655a4d06f66bb1f276509cffa079483d0a86/ontologies/LOINC/2.83).
An optional question code can be left empty while its answer is fully coded.

## How to encode each entry

[Open the synthetic FHIR R4 collection](dental-chart-r4.json). The example
includes a two-tooth Questionnaire, its response and three possible clinical
records. FDI 16 carries an observed ceramic crown and separately reported
prior root canal treatment with no known date. FDI 36 carries a recommendation
that a clinician has saved as a draft proposal for review. The collection has no write
instructions. CARE's REST API uses its own field names and requires additional
encounter and workflow data.

- **Question.** Use LOINC on [Questionnaire.item.code](https://hl7.org/fhir/R4/questionnaire-definitions.html#Questionnaire.item.code)
  for the question asked. Keep the existing tooth [32884-9](https://loinc.org/32884-9/),
  surface [32889-8](https://loinc.org/32889-8/) and material
  [34048-9](https://loinc.org/34048-9/) questions. Material alone cannot prove a procedure occurred.
- **Answer.** Use [QuestionnaireResponse.item.answer.valueCoding](https://hl7.org/fhir/R4/questionnaireresponse.html)
  for a coded choice. In CARE, bind a dedicated `answer_value_set` and send
  `values[].coding` with `system`, `code` and `display`. Match on system and
  code when reopening. For example, a prior root canal answer in CARE is

  ```json
  {
    "values": [
      {
        "coding": {
          "system": "http://snomed.info/sct",
          "code": "1264277001",
          "display": "Treatment of root canal of tooth"
        }
      }
    ]
  }
  ```

- **Site.** Keep one statement per tooth per row. Use a SNOMED tooth
  structure in `bodySite` on each clinical record. Preserve the ISO 3950
  (FDI) designation and the surfaces for that specific row. Switching to
  Universal numbering only changes display. An [Observation](https://hl7.org/fhir/R4/observation.html)
  can carry the material as a component and link to the response through
  `derivedFrom`. An observed crown alone says nothing about who fitted it or when.
- **History.** A [Procedure](https://hl7.org/fhir/R4/procedure.html) records
  actual work. Keep the evidence source. Leave an unknown procedure time
  absent. The charting date is the date of documentation. Reuse an existing
  procedure when one exists and avoid counting a history answer as another
  procedure. Document a procedure performed today through the clinical workflow.
- **Advice.** The extraction code identifies the action. The recommendation
  field or [ServiceRequest.intent](https://hl7.org/fhir/R4/codesystem-request-intent.html)
  supplies its meaning. A proposal suggests an action, a plan expresses intent
  to carry it out and an order authorizes action. [Status](https://hl7.org/fhir/R4/codesystem-request-status.html)
  tracks readiness separately. A chart click must never authorize treatment,
  create a charge, mark the tooth missing or document a completed extraction.

## Implementation checks for CARE

1. **Version the schema.** Preserve the original answers and reader. CARE
   [matches fixed choices by the complete option set](https://github.com/ohcnetwork/care_fe/blob/02f0ea1f95b56346a2cb1165878e2074f3550ed6/src/components/QuestionnaireV2/groups/schema.ts#L141-L166).
   Use a new registered schema version for coded rows. Ambiguous older
   `crown` entries may include preparation. Do not infer presence from them.
   Review old `rct` and `extract` entries before creating any clinical record.
   Preserve source response, revision and a stable row identifier for safe
   corrections, repeated submissions and deduplication.
2. **Bind answer value sets before switching writes.** CARE uses
   [LOINC for observation questions](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/observation/valueset.py#L5-L14)
   and [SNOMED CT for procedures](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/procedure/valueset.py#L9-L24).
   Today the plugin saves local strings. CARE's [fixed options](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/questionnaire/spec.py#L116-L130)
   persist only a value and initial selection. A [coded answer](https://github.com/ohcnetwork/care_fe/blob/02f0ea1f95b56346a2cb1165878e2074f3550ed6/src/components/QuestionnaireV2/fill/submit/serializeValues.ts#L47-L58)
   replaces the string on submission. Validate all selected codes against
   [the configured answer value sets](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/questionnaire/utils.py#L307-L349).
   Verify the deployment's edition, release, active concepts and tooth membership in
   `system-body-site` and `system-body-site-observation`. Keep any unsupported
   material as entered. In particular, clarify zirconium versus zirconia before mapping it.
3. **Separate observation creation from ordering.** The [observation converter](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/questionnaire/utils.py#L382-L479)
   skips ordinary repeating rows in the checked revision. The companion patch
   handles rows and multiple answers. In a test, the patch produced separate
   observations for the crown and the history answer. The history observation
   only documents what was reported. It does not create a Procedure. The
   converter still needs tooth-to-body-site mapping. Creating [historical procedures](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/procedure/spec.py#L83-L114)
   or [proposals](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/resources/service_request/spec.py#L34-L94)
   requires separate integration. The [standard order form](https://github.com/ohcnetwork/care_fe/blob/02f0ea1f95b56346a2cb1165878e2074f3550ed6/src/components/Questionnaire/QuestionTypes/ServiceRequestQuestion.tsx#L753-L769)
   defaults to an active order. Its [submission path](https://github.com/ohcnetwork/care_fe/blob/02f0ea1f95b56346a2cb1165878e2074f3550ed6/src/components/QuestionnaireV2/structured/definitions/serviceRequest.ts#L14-L24) can
   [generate charges](https://github.com/ohcnetwork/care/blob/41c77bcb2ca88838ae431706aa8a926ef31d0746/care/emr/api/viewsets/service_request.py#L311-L338).

## Evidence and limits

The [SNOMED dentistry guide](https://github.com/SNOMED-Documents/snomed-dentistry-ig/blob/0017d3b30d8ce813f32eba674eaef4e9581c24e1/information-model-and-terminology-binding/information-model-and-terminology-binding.md)
distinguishes tooth findings from diagnoses and identifies the odontogram
reference set `721145008`. [HL7 Dental Data Exchange](https://github.com/HL7/dental-data-exchange/blob/9a4bc5da8f787c29885d4a474a2b785f02c73eb9/input/pagecontent/best_practices.md#L195-L205)
distinguishes prior work from planned care. Its [crown example](https://github.com/HL7/dental-data-exchange/blob/9a4bc5da8f787c29885d4a474a2b785f02c73eb9/input/pagecontent/background.md#L713-L717),
[SNOMED International's dental procedure examples](https://github.com/IHTSDO/sct-implementation-demonstrator/blob/42820ff793a90a826525eb98099902141f67fd17/src/app/benefits-demo/dentistry-record/data/dental-procedure-options.ts#L10-L36),
[HL7 Europe's tooth codes](https://github.com/hl7-eu/EHDSI-Terminology-package/blob/25202ea6a0dedb590840c93b8d595b66cdab962f/input/fsh/valuesets/mvc/eHDSIBodySite.fsh#L42-L44)
and [HL7's dental material terminology](https://github.com/HL7/CDA-dental-data-exchange/blob/f6011112ae941a98bc2753bce8a9777b9ead637f/Schematron/HL7%20CDA%20R2%20Implementation%20Guide_%20Dental%20Data%20Exchange%20Release%201%20-%20US%20Realm.xml#L100132)
support the sample identifiers.

The example passed [FHIR 4.0.1 JSON Schema](https://www.npmjs.com/package/@medplum/definitions/v/5.3.1), reference and answer checks.
CARE serialization and observation conversion were exercised in isolation
with synthetic value sets. Local SNOMED validation, a live CARE deployment
and conformance to any national profile remain unverified.
