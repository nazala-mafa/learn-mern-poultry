// Conversion between the raw value kept in state ("1234.5") and the text shown in an input ("1.234,5").

export function separators(locale: string) {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  const find = (type: "group" | "decimal") => parts.find((p) => p.type === type)!.value;
  return { group: find("group"), decimal: find("decimal") };
}

/** Raw value to shown text. A trailing decimal point and zeros are kept while the user is typing. */
export function formatRaw(raw: string, locale: string) {
  const { group, decimal } = separators(locale);
  const [, sign, int, fraction] = raw.match(/^(-?)(\d*)(?:\.(\d*))?$/) ?? [];
  if (int === undefined) return raw;
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return sign + grouped + (fraction === undefined ? "" : decimal + fraction);
}

/** Typed text to raw value, dropping everything that is not part of the number. */
export function parseTyped(text: string, locale: string, decimals: number, negative: boolean) {
  const { decimal } = separators(locale);
  const [head, ...rest] = text.split(decimal);
  const sign = negative && head.trim().startsWith("-") ? "-" : "";
  let int = head.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const fraction = decimals && rest.length ? rest.join("").replace(/\D/g, "").slice(0, decimals) : undefined;
  if (fraction !== undefined) int ||= "0";
  return sign + int + (fraction === undefined ? "" : `.${fraction}`);
}
