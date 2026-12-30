import { useTranslation } from "@/hooks/useTranslation";
import type { Surface } from "@/lib/surfaces";
import type { Tooth } from "@/lib/teeth";

/** Stable B and L codes have different names by tooth class and arch. */
export function useSurfaceName() {
  const { t } = useTranslation();
  return (tooth: Tooth, code: Surface) => {
    if (
      code === "B" &&
      (tooth.toothClass === "incisor" || tooth.toothClass === "canine")
    )
      return t("surface_labial");
    if (code === "L" && tooth.arch === "upper") return t("surface_palatal");
    return t(`surface_${code}`);
  };
}
