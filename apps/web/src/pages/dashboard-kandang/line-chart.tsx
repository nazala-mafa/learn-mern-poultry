import { t } from "@/lib/i18n";

export type Series = { label: string; className: string; values: (number | null)[] };

const WIDTH = 400;
const HEIGHT = 200;
const LEFT = 44;
const BOTTOM = 34;
const TOP = 8;

export const format = (value: number | null, digits = 1) =>
  value === null ? "–" : value.toLocaleString(t.locale, { maximumFractionDigits: digits });

/** Smallest "round" step that covers `max` in four grid lines. */
function step(max: number) {
  const raw = max / 4 || 1;
  const base = 10 ** Math.floor(Math.log10(raw));
  return base * [1, 2, 2.5, 5, 10].find((f) => f * base >= raw)!;
}

/** Lines over the age in weeks. A missing value leaves a gap. */
export function LineChart({ title, labels, series }: { title: string; labels: number[]; series: Series[] }) {
  const gap = step(Math.max(0, ...series.flatMap((s) => s.values.map((v) => v ?? 0))));
  const x = (i: number) => LEFT + ((i + 0.5) * (WIDTH - LEFT)) / labels.length;
  const y = (v: number) => TOP + (1 - v / (gap * 4)) * (HEIGHT - TOP - BOTTOM);
  const every = Math.ceil(labels.length / 14);

  const path = (values: (number | null)[]) =>
    values.map((v, i) => (v === null ? "" : `${i && values[i - 1] !== null ? "L" : "M"}${x(i)},${y(v)}`)).join("");

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={title}>
      {[0, 1, 2, 3, 4].map((n) => (
        <g key={n}>
          <line x1={LEFT} x2={WIDTH} y1={y(gap * n)} y2={y(gap * n)} className="stroke-border" />
          <text x={LEFT - 6} y={y(gap * n) + 3} textAnchor="end" className="fill-muted-foreground text-[10px]">
            {format(gap * n, 2)}
          </text>
        </g>
      ))}
      {labels.map((label, i) =>
        i % every ? null : (
          <text key={label} x={x(i)} y={HEIGHT - 18} textAnchor="middle" className="fill-muted-foreground text-[10px]">
            {label}
          </text>
        ),
      )}
      <text x={(WIDTH + LEFT) / 2} y={HEIGHT - 3} textAnchor="middle" className="fill-muted-foreground text-[10px]">
        {t.kandangDashboard.age}
      </text>
      {series.map((s) => (
        <g key={s.label} className={s.className}>
          <path d={path(s.values)} fill="none" stroke="currentColor" strokeWidth={1.5} />
          {s.values.map((v, i) =>
            v === null ? null : (
              <circle key={labels[i]} cx={x(i)} cy={y(v)} r={2.5} fill="currentColor">
                <title>{`${s.label} · ${t.kandangDashboard.ageS} ${labels[i]}: ${format(v, 2)}`}</title>
              </circle>
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
