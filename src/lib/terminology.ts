// LOINC Table Core 2.83. CARE validates Question.code against system-observation.
// Use the published long common names, independent of translated UI labels.
const loinc = (code: string, display: string) => ({
  system: "http://loinc.org",
  code,
  display,
});

export const DENTAL_LOINC = {
  tooth: loinc("32884-9", "Identification {Tooth}"),
  finding: loinc("32478-0", "Physical findings of Teeth and gum"),
  surfaces: loinc("32889-8", "Surface [Identifier] Tooth"),
  crown_material: loinc("34048-9", "Dental material used/Proposed"),
} as const;
