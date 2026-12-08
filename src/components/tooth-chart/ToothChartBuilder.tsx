import { useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import { useTranslation } from "@/hooks/useTranslation";
import { PLUG_ROOT_CLASS } from "@/lib/plug-root";
import "@/style/index.css";
import type { GroupBuilderProps } from "@/types/host";

export default function ToothChartBuilder({
  question,
  onChange,
}: GroupBuilderProps) {
  const { t } = useTranslation();
  const labelId = useId();
  return (
    <div className={PLUG_ROOT_CLASS}>
      <Label className="w-fit">
        <Checkbox
          aria-labelledby={labelId}
          checked={!!question.required}
          onCheckedChange={(checked) =>
            onChange({
              required: checked,
            })
          }
        />
        <span id={labelId}>{t("require_tooth_selection")}</span>
      </Label>
    </div>
  );
}
