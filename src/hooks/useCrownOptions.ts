import { useTranslation } from "@/hooks/useTranslation";
import { CROWN_MATERIALS, CROWN_STAGES } from "@/lib/group";

export function useCrownOptions() {
  const { t } = useTranslation();
  return {
    crown_stage: CROWN_STAGES.map((value) => ({
      value,
      label: t(`crown_${value}`),
      shortLabel: t(value),
    })),
    crown_material: CROWN_MATERIALS.map((value) => ({
      value,
      label: t(`material_${value}`),
      shortLabel: t(`material_${value}`),
    })),
  };
}
