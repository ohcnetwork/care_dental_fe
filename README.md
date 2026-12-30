# CARE Dental Chart

Record a dental examination in a CARE form. Inspect a tooth, mark individual surfaces and add notes for each finding. You can chart permanent, primary or mixed dentition and review the result in the patient's record.

![The six optional crown materials on tooth 14 with Zirconia selected and a follow-up note](https://raw.githubusercontent.com/ohcnetwork/care_dental_fe/care-3.1/docs/screenshots/charting.png)

## Chart a visit

1. Choose **Permanent**, **Mixed** or **Primary**. The patient's right is on your left. Use **FDI** or **Universal** numbering. Switching changes only the display.
2. In **Inspect**, select a tooth and choose a finding. Use **Add finding** to record another on the same tooth. You can also mark a tooth without a finding.
3. Add details or a note, then choose **Done**. The chart updates the form as you work. Submit the form to save it in CARE.

For **Crown**, you can leave the material blank or select **Ceramic**, **Zirconia**, **Metal**, **PFM** (porcelain fused to metal), **Stainless steel** or **Resin / Composite**. Tap the selected material again to clear it. The crown and notes stay in place.

## Record surfaces

For **Caries** or **Filled**, tap a surface on the biting view, use the enlarged tooth or choose the surface by name. Each finding keeps its own surfaces. **Clear surfaces** leaves the finding and its notes intact.

![Tooth 16 with mesial, occlusal and distal caries marked on the enlarged tooth](https://raw.githubusercontent.com/ohcnetwork/care_dental_fe/care-3.1/docs/screenshots/surfaces.png)

## Work across the chart

- Use **Paint** to apply a finding to several teeth. Tap individual teeth, drag across them or choose a quadrant. **Undo paint** reverses the last stroke while its entries remain unchanged.
- Record **Missing**, **Root canal treated**, **Fractured**, **Mobile** or **Extraction advised** alongside other findings. Extraction advice does not place an order.
- On narrow screens, swipe between sides or use the side buttons. With a keyboard, use the arrow keys to move between teeth and Enter or Space to inspect or paint.

## Review a saved chart

Open **Responses** in the encounter to review the chart. **Findings** groups entries by tooth and shows materials, full surface names and notes. On wide screens, you can scroll the findings while the chart stays in view. Printing includes the full list.

![Read-only chart showing a zirconia crown on tooth 14 and caries and mobility on tooth 16](https://raw.githubusercontent.com/ohcnetwork/care_dental_fe/care-3.1/docs/screenshots/saved-record.png)

## Getting started

CARE Dental Chart supports CARE 3.1 and later. An administrator can install it from **Apps**. In Studio, add **Group → Dental chart** to an encounter or patient questionnaire. You can require at least one recorded tooth. Crown material remains optional.

For an existing form, select the Dental chart group in Studio, choose **Repair schema** and save to enable the new fields and choices. Finish open drafts before upgrading. Previously submitted responses remain readable. Review older entries when copying or editing them, since CARE skips retired choices. The [schema guide](https://github.com/ohcnetwork/care_dental_fe/blob/care-3.1/SCHEMA.md) covers compatibility and observation support.

[Developer guide](https://github.com/ohcnetwork/care_dental_fe/blob/care-3.1/DEVELOPMENT.md) · [MIT license](https://github.com/ohcnetwork/care_dental_fe/blob/care-3.1/LICENSE)
