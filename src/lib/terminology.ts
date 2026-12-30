import type { Code } from "../types/host";
import type { Surface } from "./surfaces";

// These are codes for the individual choices. CARE uses a separate, fixed
// Question.code for an observation. Sources and binding scope are in SCHEMA.md.
function snomed(code: string, display: string): Required<Code> {
  return { system: "http://snomed.info/sct", code, display };
}

// FDI / ISO 3950 -> SNOMED CT structure (including the primary dentition).
export const TOOTH_CODES: Readonly<Record<string, Code>> = {
  "11": snomed(
    "422653006",
    "Structure of permanent maxillary right central incisor tooth",
  ),
  "12": snomed(
    "424877001",
    "Structure of permanent maxillary right lateral incisor tooth",
  ),
  "13": snomed(
    "860767006",
    "Structure of permanent maxillary right canine tooth",
  ),
  "14": snomed(
    "57826002",
    "Structure of permanent maxillary right first premolar tooth",
  ),
  "15": snomed(
    "36492000",
    "Structure of permanent maxillary right second premolar tooth",
  ),
  "16": snomed(
    "865995000",
    "Structure of permanent maxillary right first molar tooth",
  ),
  "17": snomed(
    "863902006",
    "Structure of permanent maxillary right second molar tooth",
  ),
  "18": snomed(
    "68085002",
    "Structure of permanent maxillary right third molar tooth",
  ),
  "21": snomed(
    "424399000",
    "Structure of permanent maxillary left central incisor tooth",
  ),
  "22": snomed(
    "423185002",
    "Structure of permanent maxillary left lateral incisor tooth",
  ),
  "23": snomed(
    "860780009",
    "Structure of permanent maxillary left canine tooth",
  ),
  "24": snomed(
    "61897005",
    "Structure of permanent maxillary left first premolar tooth",
  ),
  "25": snomed(
    "23226009",
    "Structure of permanent maxillary left second premolar tooth",
  ),
  "26": snomed(
    "865988009",
    "Structure of permanent maxillary left first molar tooth",
  ),
  "27": snomed(
    "863901004",
    "Structure of permanent maxillary left second molar tooth",
  ),
  "28": snomed(
    "87704003",
    "Structure of permanent maxillary left third molar tooth",
  ),
  "31": snomed(
    "425106001",
    "Structure of permanent mandibular left central incisor tooth",
  ),
  "32": snomed(
    "423331005",
    "Structure of permanent mandibular left lateral incisor tooth",
  ),
  "33": snomed(
    "860782001",
    "Structure of permanent mandibular left canine tooth",
  ),
  "34": snomed(
    "2400006",
    "Structure of permanent mandibular left first premolar tooth",
  ),
  "35": snomed(
    "24573005",
    "Structure of permanent mandibular left second premolar tooth",
  ),
  "36": snomed(
    "866006002",
    "Structure of permanent mandibular left first molar tooth",
  ),
  "37": snomed(
    "863898000",
    "Structure of permanent mandibular left second molar tooth",
  ),
  "38": snomed(
    "74344005",
    "Structure of permanent mandibular left third molar tooth",
  ),
  "41": snomed(
    "424575004",
    "Structure of permanent mandibular right central incisor tooth",
  ),
  "42": snomed(
    "423937004",
    "Structure of permanent mandibular right lateral incisor tooth",
  ),
  "43": snomed(
    "860785004",
    "Structure of permanent mandibular right canine tooth",
  ),
  "44": snomed(
    "80140008",
    "Structure of permanent mandibular right first premolar tooth",
  ),
  "45": snomed(
    "8873007",
    "Structure of permanent mandibular right second premolar tooth",
  ),
  "46": snomed(
    "866005003",
    "Structure of permanent mandibular right first molar tooth",
  ),
  "47": snomed(
    "863899008",
    "Structure of permanent mandibular right second molar tooth",
  ),
  "48": snomed(
    "38994002",
    "Structure of permanent mandibular right third molar tooth",
  ),
  "51": snomed(
    "88824007",
    "Structure of deciduous maxillary right central incisor tooth",
  ),
  "52": snomed(
    "65624003",
    "Structure of deciduous maxillary right lateral incisor tooth",
  ),
  "53": snomed(
    "30618001",
    "Structure of deciduous maxillary right canine tooth",
  ),
  "54": snomed(
    "17505006",
    "Structure of deciduous maxillary right first molar tooth",
  ),
  "55": snomed(
    "27855007",
    "Structure of deciduous maxillary right second molar tooth",
  ),
  "61": snomed(
    "51678005",
    "Structure of deciduous maxillary left central incisor tooth",
  ),
  "62": snomed(
    "43622005",
    "Structure of deciduous maxillary left lateral incisor tooth",
  ),
  "63": snomed(
    "73937000",
    "Structure of deciduous maxillary left canine tooth",
  ),
  "64": snomed(
    "45234009",
    "Structure of deciduous maxillary left first molar tooth",
  ),
  "65": snomed(
    "51943008",
    "Structure of deciduous maxillary left second molar tooth",
  ),
  "71": snomed(
    "89552004",
    "Structure of deciduous mandibular left central incisor tooth",
  ),
  "72": snomed(
    "14770005",
    "Structure of deciduous mandibular left lateral incisor tooth",
  ),
  "73": snomed(
    "43281008",
    "Structure of deciduous mandibular left canine tooth",
  ),
  "74": snomed(
    "38896004",
    "Structure of deciduous mandibular left first molar tooth",
  ),
  "75": snomed(
    "49330006",
    "Structure of deciduous mandibular left second molar tooth",
  ),
  "81": snomed(
    "67834006",
    "Structure of deciduous mandibular right central incisor tooth",
  ),
  "82": snomed(
    "22445006",
    "Structure of deciduous mandibular right lateral incisor tooth",
  ),
  "83": snomed(
    "6062009",
    "Structure of deciduous mandibular right canine tooth",
  ),
  "84": snomed(
    "58646007",
    "Structure of deciduous mandibular right first molar tooth",
  ),
  "85": snomed(
    "61868007",
    "Structure of deciduous mandibular right second molar tooth",
  ),
};

// B and L are the chart's paired categories. Their precise clinical labels
// (buccal/labial and lingual/palatal) still depend on the recorded tooth.
export const SURFACE_CODES: Readonly<Record<Surface, Code>> = {
  M: snomed("8483002", "Structure of mesial surface of tooth"),
  O: snomed("83473006", "Structure of occlusal surface of tooth"),
  I: snomed("56671003", "Structure of incisal border of tooth"),
  D: snomed("90933009", "Structure of distal surface of tooth"),
  B: snomed("62579006", "Structure of vestibular surface of tooth"),
  L: snomed("72203008", "Structure of lingual surface of tooth"),
};

// A crown can still be in preparation, and an extraction recommendation
// is a plan. Never infer a completed procedure from a marker.
export const FINDING_CODES: Readonly<Partial<Record<string, Code>>> = {
  caries: snomed("80967001", "Dental caries"),
  filled: snomed("278550007", "Dental filling present"),
  missing: snomed("234948008", "Tooth absent"),
  mobile: snomed("283021003", "Mobile tooth"),
  fractured: snomed("36202009", "Fracture of tooth"),
};
