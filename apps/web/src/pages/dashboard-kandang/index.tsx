import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DashboardKandang, KandangWeek } from "@/lib/api";
import { t } from "@/lib/i18n";
import { useDashboardKandang, useKandangList } from "@/lib/queries";
import { format, LineChart, type Series } from "./line-chart";

const text = t.kandangDashboard;
const RECORD = "text-blue-600 dark:text-blue-400";
const STANDARD = "text-muted-foreground";
const CULL = "text-orange-500";

const metrics = [
  { key: "hdp", title: "HDP", unit: "%", digits: 1 },
  { key: "hhp", title: "HHP", unit: "%", digits: 1 },
  { key: "eggWeight", title: "Egg weight", unit: `g/${text.egg}`, digits: 1 },
  { key: "eggMass", title: "Egg mass", unit: text.perday, digits: 1 },
  { key: "fcr", title: "FCR", unit: text.fcr, digits: 2 },
  { key: "feed", title: text.fpb, unit: text.perday, digits: 0 },
] as const;

const day = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(t.locale, options);

function ChartCard({ title, unit, labels, series }: { title: string; unit: string; labels: number[]; series: Series[] }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{unit}</CardDescription>
      </CardHeader>
      <CardContent>
        <LineChart title={title} labels={labels} series={series} />
      </CardContent>
    </Card>
  );
}

/** Weeks that fit the collapsed table; the rest is reached by scrolling. */
const COLLAPSED_ROWS = 8;

function WeeklyTable({ weeks }: { weeks: KandangWeek[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{text.weekly}</CardTitle>
      </CardHeader>
      <CardContent className={expanded ? undefined : "[&_[data-slot=table-container]]:max-h-96"}>
        <Table className="tabular-nums">
          <TableHeader className="bg-card sticky top-0 z-10">
            <TableRow>
              <TableHead>{text.ageS}</TableHead>
              <TableHead>{text.start}</TableHead>
              {metrics.map((m) => [
                <TableHead key={m.key} className="text-right">{m.title}</TableHead>,
                <TableHead key={`${m.key}-std`} className="text-right">Std</TableHead>,
              ])}
              <TableHead className="text-right">{text.dead}</TableHead>
              <TableHead className="text-right">{text.cull}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {weeks.map((w) => (
              <TableRow key={w.umur}>
                <TableCell>{w.umur}</TableCell>
                <TableCell>{day(w.mulai, { day: "2-digit", month: "2-digit" })}</TableCell>
                {metrics.map((m) => [
                  <TableCell key={m.key} className="text-right">{format(w[m.key], m.digits)}</TableCell>,
                  <TableCell key={`${m.key}-std`} className="text-muted-foreground text-right">
                    {format(w.standar[m.key], m.digits)}
                  </TableCell>,
                ])}
                <TableCell className="text-right">{w.mati}</TableCell>
                <TableCell className="text-right">{w.afkir}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {weeks.length > COLLAPSED_ROWS && (
          <Button variant="ghost" className="mt-2 w-full" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? text.showLess : text.showAll(weeks.length)}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryTable({ summary }: { summary: DashboardKandang["summary"] }) {
  const percent = (n: number) => (summary.ayamAwal ? `${format((n * 100) / summary.ayamAwal, 2)}%` : "–");
  const cells: [string, string][] = [
    [t.nav.kandang, summary.kandang],
    [text.init, format(summary.ayamAwal)],
    [text.dead, format(summary.mati)],
    [text.pd, percent(summary.mati)],
    [
      text.sd,
      summary.standarMati === null ? "–" : `${format(summary.standarMati, 2)}% (${text.atAge} ${summary.standarUmur})`,
    ],
    [text.cull, format(summary.afkir)],
    [text.pc, percent(summary.afkir)],
    [text.alive, format(summary.hidup)],
    [text.last, summary.dataTerakhir ? day(summary.dataTerakhir, { day: "numeric", month: "short" }) : "–"],
  ];
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{text.sum}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table className="tabular-nums">
          <TableHeader>
            <TableRow>
              {cells.map(([label]) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              {cells.map(([label, value]) => (
                <TableCell key={label}>{value}</TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function Charts({ data }: { data: DashboardKandang }) {
  const { weeks, summary } = data;
  const labels = weeks.map((w) => w.umur);

  // Counted back from the totals, so losses before the date range are included.
  let dead = summary.mati - weeks.reduce((sum, w) => sum + w.mati, 0);
  let culled = summary.afkir - weeks.reduce((sum, w) => sum + w.afkir, 0);
  const percent = (n: number) => (summary.ayamAwal ? (n * 100) / summary.ayamAwal : null);
  const cumulative = weeks.map((w) => ({ dead: percent((dead += w.mati)), culled: percent((culled += w.afkir)) }));

  return (
    <>
      <div className="flex flex-wrap gap-4 text-xs">
        <span className={RECORD}>● {text.rec}</span>
        <span className={STANDARD}>● {text.std}</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {metrics.map((m) => (
          <ChartCard
            key={m.key}
            title={m.title}
            unit={m.unit}
            labels={labels}
            series={[
              { label: text.std, className: STANDARD, values: weeks.map((w) => w.standar[m.key]) },
              { label: text.rec, className: RECORD, values: weeks.map((w) => w[m.key]) },
            ]}
          />
        ))}
      </div>
      <WeeklyTable weeks={weeks} />
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <ChartCard title={text.deadW} unit={text.birds} labels={labels} series={[{ label: text.dead, className: RECORD, values: weeks.map((w) => w.mati) }]} />
        <ChartCard title={text.cullW} unit={text.birds} labels={labels} series={[{ label: text.cull, className: CULL, values: weeks.map((w) => w.afkir) }]} />
        <ChartCard
          title={text.cum}
          unit={`${text.of} (${format(summary.ayamAwal)}) · ${text.dead} / ${text.cull}`}
          labels={labels}
          series={[
            { label: text.dead, className: RECORD, values: cumulative.map((c) => c.dead) },
            { label: text.cull, className: CULL, values: cumulative.map((c) => c.culled) },
          ]}
        />
      </div>
      <SummaryTable summary={summary} />
    </>
  );
}

export function KandangDashboard() {
  const kandang = useKandangList({});
  const [selected, setSelected] = useState<string>();
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const kandangId = selected ?? kandang.data?.data[0]?.id.toString();
  const dashboard = useDashboardKandang({
    kandangId: kandangId === undefined ? undefined : Number(kandangId),
    dateStart: dateStart || undefined,
    dateEnd: dateEnd || undefined,
  });

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-semibold">{text.title}</h2>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="dashboard-kandang">{text.pick}</Label>
          <Select value={kandangId ?? ""} onValueChange={setSelected}>
            <SelectTrigger id="dashboard-kandang" className="w-48">
              <SelectValue placeholder={text.pick} />
            </SelectTrigger>
            <SelectContent>
              {kandang.data?.data.map((k) => (
                <SelectItem key={k.id} value={String(k.id)}>{k.nama}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="dashboard-start">{text.dr}</Label>
          <Input id="dashboard-start" type="date" value={dateStart} max={dateEnd} onChange={(e) => setDateStart(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="dashboard-end">{text.to}</Label>
          <Input id="dashboard-end" type="date" value={dateEnd} min={dateStart} onChange={(e) => setDateEnd(e.target.value)} />
        </div>
      </div>
      {dashboard.isError ? (
        <p className="text-destructive text-sm">{text.fail}</p>
      ) : !dashboard.data ? (
        <p className="text-muted-foreground text-sm">{kandang.isSuccess && !kandangId ? t.kandang.empty : t.common.loading}</p>
      ) : dashboard.data.weeks.length ? (
        <Charts data={dashboard.data} />
      ) : (
        <p className="text-muted-foreground text-sm">{text.empty}</p>
      )}
    </section>
  );
}
