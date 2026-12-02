import { useState } from "react";
import type { StrainMetric } from "@/lib/api";
import { useStrainMetrics, useStrains } from "@/lib/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { t } from "@/lib/i18n";

const groups = [
  ["hdp", "HDP"],
  ["hhp", "HHP"],
  ["eggWeight", t.strain.eggWeight],
  ["eggMass", "Egg Mass"],
  ["feedIntake", "Feed Intake"],
  ["fcr", "FCR"],
  ["bodyWeight", t.strain.bodyWeight],
  ["mortality", t.strain.mortality],
] as const;

const stats = [
  ["min", "Min"],
  ["max", "Max"],
  ["mean", "Mean"],
] as const;

const numberFormat = new Intl.NumberFormat(t.locale, { maximumFractionDigits: 2 });

// The first two columns stay in place while the table scrolls sideways.
const frozenNo = "bg-card sticky left-0 z-10 w-14 min-w-14 text-center";
const frozenAge = "bg-card sticky left-14 z-10 border-r text-right";

function MetricTable({ metrics, message }: { metrics: StrainMetric[]; message: string }) {
  return (
    <div className="rounded-lg border [&>[data-slot=table-container]]:max-h-[70svh] [&>[data-slot=table-container]]:overflow-auto">
      <Table className="tabular-nums">
        <TableHeader className="bg-card sticky top-0 z-20">
          <TableRow>
            <TableHead rowSpan={2} className={frozenNo}>#</TableHead>
            <TableHead rowSpan={2} className={frozenAge}>{t.strain.ageWeek}</TableHead>
            {groups.map(([key, label]) => (
              <TableHead key={key} colSpan={stats.length} className="border-r text-center">
                {label}
              </TableHead>
            ))}
          </TableRow>
          <TableRow>
            {groups.map(([key]) =>
              stats.map(([stat, label]) => (
                <TableHead key={`${key}-${stat}`} className="text-right last:border-r">
                  {label}
                </TableHead>
              )),
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {metrics.length === 0 ? (
            <TableRow>
              <TableCell colSpan={2 + groups.length * stats.length} className="text-muted-foreground h-24">
                {message}
              </TableCell>
            </TableRow>
          ) : (
            metrics.map((metric, index) => (
              <TableRow key={metric.id}>
                <TableCell className={frozenNo}>{index + 1}</TableCell>
                <TableCell className={frozenAge}>{metric.age}</TableCell>
                {groups.map(([key]) =>
                  stats.map(([stat]) => {
                    const value = metric[key][stat];
                    return (
                      <TableCell key={`${key}-${stat}`} className="text-right">
                        {value === null ? "" : numberFormat.format(value)}
                      </TableCell>
                    );
                  }),
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function StrainsPage() {
  const strains = useStrains();
  const [selected, setSelected] = useState<number>();
  const list = strains.data?.data ?? [];
  const activeId = selected ?? list[0]?.id;
  const metrics = useStrainMetrics(activeId);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{t.nav.strain}</CardTitle>
        <CardDescription>{t.strain.description}</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0">
        {activeId === undefined ? (
          <p className="text-muted-foreground text-sm">
            {strains.isLoading ? t.common.loading : strains.isError ? t.strain.loadFailed : t.strain.empty}
          </p>
        ) : (
          <Tabs value={String(activeId)} onValueChange={(value) => setSelected(Number(value))} className="min-w-0">
            <TabsList className="max-w-full justify-start overflow-x-auto">
              {list.map((strain) => (
                <TabsTrigger key={strain.id} value={String(strain.id)}>
                  {strain.name}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={String(activeId)} className="min-w-0">
              <MetricTable
                metrics={metrics.data ?? []}
                message={metrics.isLoading ? t.common.loading : metrics.isError ? t.strain.metricsFailed : t.common.noData}
              />
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
