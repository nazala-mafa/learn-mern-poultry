import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { formatRaw, parseTyped, separators } from "@/lib/number-format";

type Props = Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "min" | "max" | "step"> & {
  /** Plain number text with "." as decimal point, e.g. "1234.5". */
  value: string;
  onValueChange: (value: string) => void;
  /** Digits allowed after the decimal separator. */
  decimals?: number;
  min?: number;
  max?: number;
  allowNegative?: boolean;
};

/** Number field shown with thousand separators. */
export function NumberInput({ value, onValueChange, decimals = 0, min, max, allowNegative = false, ...props }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  // A text input has no native min/max, so report them through the form validation.
  useLayoutEffect(() => {
    const number = Number(value);
    let message = "";
    if (value !== "") {
      if (Number.isNaN(number)) message = t.common.invalidNumber;
      else if (min !== undefined && number < min) message = t.common.minNumber(min.toLocaleString(t.locale));
      else if (max !== undefined && number > max) message = t.common.maxNumber(max.toLocaleString(t.locale));
    }
    ref.current?.setCustomValidity(message);
  }, [value, min, max]);

  return (
    <Input
      {...props}
      ref={ref}
      type="text"
      inputMode={decimals ? "decimal" : "numeric"}
      value={formatRaw(value, t.locale)}
      onChange={(e) => {
        const el = e.target;
        let text = el.value;
        let caret = el.selectionStart ?? text.length;
        const { group, decimal } = separators(t.locale);
        // Typing the thousand separator in a decimal field means a decimal point (e.g. a numpad ".").
        if (decimals && (e.nativeEvent as InputEvent).data === group) {
          text = text.slice(0, caret - 1) + decimal + text.slice(caret);
        }
        const raw = parseTyped(text, t.locale, decimals, allowNegative);
        const shown = formatRaw(raw, t.locale);

        // Keep the cursor after the same number of digits, as separators move around it.
        const meaningful = (c: string) => /[\d-]/.test(c) || c === decimal;
        let left = [...text.slice(0, caret)].filter(meaningful).length;
        for (caret = 0; caret < shown.length && left > 0; caret++) if (meaningful(shown[caret])) left--;
        el.value = shown;
        el.setSelectionRange(caret, caret);

        onValueChange(raw);
      }}
    />
  );
}
