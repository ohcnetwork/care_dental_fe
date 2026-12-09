# CARE Dental Chart

Chart a patient's teeth during the visit, right inside a CARE form. CARE Dental Chart adds an interactive odontogram to CARE questionnaires. Dentists and clinicians tap teeth to record caries, fillings, crowns, root canal treatment and other findings. The chart is saved with the patient's record.

![The dental chart in a CARE form, with caries, fillings, a crown, missing teeth and an extraction marked](https://raw.githubusercontent.com/ohcnetwork/care_dental_fe/care-3.1/docs/screenshots/charting.png)

## What you can do

- **Chart all 32 permanent teeth** in the standard dental layout: patient's right on your left, upper and lower arches, four quadrants.
- **Chart children and mixed dentition.** Switch between _Permanent_, _Mixed_ and _Primary_ to show the 20 primary teeth.
- **Use the numbering you know.** Switch between FDI (11–48) and Universal (1–32). CARE remembers your choice in that browser.
- **Mark findings quickly.** Pick a finding, then tap teeth. Drag across teeth to mark several at once, or tap a quadrant name to mark the whole quadrant.
- **Record more than one finding per tooth.** For example, a tooth can be filled, crowned and root canal treated.
- **Check your entries as you go.** A summary under the chart lists every finding with its teeth. Remove any one with a single tap, or start over with **Clear all**.

The findings available are **Caries, Filled, Missing, Crown, Root canal treated, Fractured, Mobile** and **Extraction advised**. To mark a tooth without a finding, use **Select**.

## In the patient's record

After you save the form, the chart appears in the encounter's **Responses**, exactly as you drew it, together with the summary. It is read-only, so it cannot be changed by mistake. It also prints with the rest of the form.

![The saved dental chart in the encounter's Responses tab](https://raw.githubusercontent.com/ohcnetwork/care_dental_fe/care-3.1/docs/screenshots/saved-record.png)

## Good to know

- Teeth are always saved with their FDI number. Switching to Universal numbering only changes what you see, never what is saved.
- The chart works with the keyboard and screen readers. The arrow keys move between teeth, and Space or Enter marks a tooth. Each tooth is read out by name, for example "Upper right first molar, 16, Caries".

## Getting started

CARE Dental Chart needs CARE 3.1 or later.

1. A CARE administrator installs **CARE Dental Chart** from the Apps page.
2. Whoever builds your forms opens a questionnaire in the questionnaire editor and adds a question of type **Group → Dental chart**. It works in both encounter and patient questionnaires. They can also require at least one tooth to be charted.
3. Clinicians fill the form from the patient's encounter as usual.

The chart is stored as ordinary CARE questionnaire answers, so no extra server setup is needed.

---

For developers: [DEVELOPMENT.md](https://github.com/ohcnetwork/care_dental_fe/blob/care-3.1/DEVELOPMENT.md) covers setup, building and styling, and [SCHEMA.md](https://github.com/ohcnetwork/care_dental_fe/blob/care-3.1/SCHEMA.md) describes the saved data. Licensed under MIT.
