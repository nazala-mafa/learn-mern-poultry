import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Add01Icon, ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type Treatment } from "@/lib/api";
import { useTreatmentMonth } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useModal } from "../master-kandang/kandang/shared";
import { addMonths, dayLabel, monthDays, monthLabel, today } from "./month";
import { TreatmentForm } from "./treatment-form";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** Month calendar of one kandang. Tasks are added, edited, and ticked off inside their day. */
export function TreatmentCalendarPage({ kandangId, bulan }: { kandangId: number; bulan: string }) {
  const month = useTreatmentMonth(kandangId, bulan);
  const queryClient = useQueryClient();
  /** `item` is the task being edited; a new task only has its date. */
  const editor = useModal<{ tanggal: string; item?: Treatment }>();

  const status = useMutation({
    mutationFn: ({ id, selesai }: { id: number; selesai: boolean }) => api.patch(`/treatments/${id}/status`, { selesai }),
    onError: () => toast.error("Gagal mengubah status"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["treatment"] }),
  });

  if (month.isLoading) return <p className="text-muted-foreground">Memuat…</p>;
  if (!month.data) return <p className="text-destructive">Gagal memuat kalender. <a href="#/treatment" className="underline">Kembali</a></p>;

  const { kandang, flocks, items } = month.data;
  const { offset, dates } = monthDays(bulan);
  const done = items.filter((t) => t.executedAt).length;
  const flockNames = (ids: number[]) =>
    ids.length ? flocks.filter((f) => ids.includes(f.id)).map((f) => f.nama).join(", ") : "Semua Flock";
  const goTo = (amount: number) => `#/treatment/${kandangId}/${addMonths(bulan, amount)}`;

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>
            {kandang.nama} — {monthLabel(bulan)}
          </CardTitle>
          <CardDescription>
            {done} dari {items.length} treatment selesai. Centang untuk menandai selesai, klik task untuk mengubah.
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <a href="#/treatment">Kembali</a>
          </Button>
          <Button variant="outline" size="icon" asChild>
            <a href={goTo(-1)} aria-label="Bulan sebelumnya" title="Bulan sebelumnya">
              <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
            </a>
          </Button>
          <Button variant="outline" size="icon" asChild>
            <a href={goTo(1)} aria-label="Bulan berikutnya" title="Bulan berikutnya">
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
            </a>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="min-w-0">
        {/* A week grid from `md` up; a plain list of days on narrow screens. */}
        <div className="grid gap-2 md:grid-cols-7">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-muted-foreground hidden text-center text-sm font-medium md:block">
              {day}
            </div>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <div key={i} className="hidden md:block" />
          ))}
          {dates.map((tanggal) => (
            <section
              key={tanggal}
              aria-label={dayLabel(tanggal)}
              className={`flex min-h-28 min-w-0 flex-col gap-1 rounded-xl border p-2 ${tanggal === today() ? "border-primary border-2" : ""}`}
            >
              <div className="flex items-center justify-between gap-1">
                <h3 className="text-sm font-medium">
                  <span className="md:hidden">{dayLabel(tanggal)}</span>
                  <span className="hidden md:inline">{Number(tanggal.slice(8))}</span>
                </h3>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Tambah treatment ${dayLabel(tanggal)}`}
                  title="Tambah treatment"
                  onClick={() => editor.open({ tanggal })}
                >
                  <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
                </Button>
              </div>
              {items
                .filter((t) => t.tanggal === tanggal)
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-1.5 rounded-lg border-l-4 p-1.5 text-xs"
                    // Translucent fill keeps the text readable in both light and dark themes.
                    style={{ backgroundColor: `${item.jenisWarna}40`, borderColor: item.jenisWarna }}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={item.executedAt !== null}
                      disabled={status.isPending}
                      aria-label={`Selesai: ${item.waktu} ${item.merkOvk}`}
                      title={item.executedAt ? `Selesai pukul ${item.executedAt}` : "Tandai selesai"}
                      onChange={(e) => status.mutate({ id: item.id, selesai: e.target.checked })}
                    />
                    <button
                      type="button"
                      className="min-w-0 flex-1 cursor-pointer text-left break-words hover:underline"
                      title={[item.jenis, item.metode, item.dosis, item.area, flockNames(item.flockIds)].filter(Boolean).join(" · ")}
                      onClick={() => editor.open({ tanggal, item })}
                    >
                      <span className={`block font-medium ${item.executedAt ? "line-through" : ""}`}>
                        {item.waktu} {item.merkOvk}
                      </span>
                      <span className="text-muted-foreground block">
                        {item.jenis} · {item.metode}
                      </span>
                    </button>
                  </div>
                ))}
            </section>
          ))}
        </div>
      </CardContent>
      {editor.state?.item && (
        <TreatmentForm
          kandangId={kandangId}
          flocks={flocks}
          tanggal={editor.state.item.tanggal}
          item={editor.state.item.item}
          onClose={editor.close}
        />
      )}
    </Card>
  );
}
