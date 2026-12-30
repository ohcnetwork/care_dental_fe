import { useTranslation } from "@/hooks/useTranslation";
import { CROWN_MATERIALS } from "@/lib/group";

export function useCrownOptions() {
  const { t } = useTranslation();
  return CROWN_MATERIALS.map((value) => ({
    value,
    label: t(`material_${value}`),
  }));
}
