import type { Code, GroupQuestionDefinition } from "../types/host";

/**
 * CARE validates Question.code against the site's system-observation value set.
 * Keep the plugin usable on the stock value set. Deployments that have reviewed
 * the component codes can supply them when building the plugin.
 */
export function bindObservationCodes(
  schema: readonly GroupQuestionDefinition[],
  config?: string,
): readonly GroupQuestionDefinition[] {
  if (!config?.trim()) return schema;
  const codes: Record<string, Code> = JSON.parse(config);
  const fields = schema.map(({ link_id }) => link_id);
  const required = ["tooth", "type", "surfaces"];
  if (!codes || !required.every((key) => codes[key]))
    throw new Error(
      "Dental observations need tooth, type and surfaces question codes",
    );
  const used = new Set<string>();
  for (const [key, coding] of Object.entries(codes)) {
    if (
      !fields.includes(key) ||
      ![coding?.system, coding?.code, coding?.display].every(
        (s) => typeof s === "string" && s.trim(),
      )
    )
      throw new Error(`Invalid dental observation binding for ${key}`);
    const id = JSON.stringify([coding.system, coding.code]);
    if (used.has(id))
      throw new Error(`Duplicate dental observation binding for ${key}`);
    used.add(id);
  }
  return schema.map((field) => {
    const code = codes[field.link_id];
    return code ? { ...field, code } : field;
  });
}
