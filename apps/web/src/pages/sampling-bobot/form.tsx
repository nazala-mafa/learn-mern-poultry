import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type SamplingDetail } from "@/lib/api";
import { useKandangList, useSampling, useSamplingDraft } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-modal";
import { today } from "../treatment/month";
import { errorMessage, Message, OptionSelect } from "../pemberian-pakan/shared";
import { LIST_HREF } from "./list";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

/** Add (no `id`) or edit one sampling. */
export function SamplingFormPage({ id }: { id?: number }) {
  const detail = useSampling(id);
  if (id === undefined) return <SamplingForm />;
  if (!detail.data) return <Message>{detail.isError ? t.common.notFound : t.common.loading}</Message>;
  return <SamplingForm data={detail.data} />;
}

type CountKey = "umurAyam" | "jumlahAyam";

function SamplingForm({ data }: { data?: SamplingDetail }) {
  const queryClient = useQueryClient();
  const kandang = useKandangList({});
  const [tanggal, setTanggal] = useState(data?.tanggal ?? today());
  const [kandangId, setKandangId] = useState(data ? String(data.kandangId) : "");

  // The draft follows the kandang and date; a saved record keeps its own values until those change.
  const unchanged = data && data.tanggal === tanggal && String(data.kandangId) === kandangId;
  const draft = useSamplingDraft(!unchanged && kandangId ? Number(kandangId) : undefined, tanggal);
  const [counts, setCounts] = useState<Partial<Record<CountKey, string>>>({});
  const count = (key: CountKey) => counts[key] ?? String((unchanged ? data[key] : draft.data?.[key]) ?? "");

  const nextKey = useRef(data?.bobot.length ?? 1);
  const [birds, setBirds] = useState(() => (data?.bobot.map(String) ?? [""]).map((value, key) => ({ key, value })));
  const addBird = () => setBirds((list) => [...list, { key: nextKey.current++, value: "" }]);
  // Alt+N adds a bird from anywhere on the form. `code` is used because Alt changes `key` on macOS.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== "KeyN" || e.repeat) return;
      e.preventDefault();
      addBird();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const filled = birds.filter((b) => b.value !== "");

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        tanggal,
        kandangId: Number(kandangId),
        umurAyam: Number(count("umurAyam")),
        jumlahAyam: Number(count("jumlahAyam")),
        bobot: filled.map((b) => Number(b.value)),
      };
      return data ? api.put(`/sampling-bobot-ayam/${data.id}`, body) : api.post("/sampling-bobot-ayam", body);
    },
    onSuccess: async () => {
      toast.success(t.common.saved);
      await queryClient.invalidateQueries({ queryKey: ["sampling"] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, t.common.saveFailed)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!filled.length) toast.error(t.sampling.needWeight);
    else save.mutate();
  };

  const changeSource = () => setCounts({});

  const countInput = (key: CountKey, label: string) => (
    <FormField label={label} htmlFor={key}>
      <NumberInput
        id={key}
        required
        min={0}
        value={count(key)}
        onValueChange={(v) => setCounts((c) => ({ ...c, [key]: v }))}
      />
    </FormField>
  );

  return (
    <form onSubmit={submit} className="grid min-w-0 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{data ? t.sampling.editTitle : t.sampling.add}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField label={t.sampling.date} htmlFor="tanggal">
            <Input
              id="tanggal"
              type="date"
              required
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                changeSource();
              }}
            />
          </FormField>
          <OptionSelect
            id="kandang"
            label={t.nav.kandang}
            options={kandang.data?.data ?? []}
            value={kandangId}
            onChange={(next) => {
              setKandangId(next);
              changeSource();
            }}
          />
          {countInput("umurAyam", t.feeding.ageWeeks)}
          {countInput("jumlahAyam", t.feeding.chickens)}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>
            {t.sampling.weights} ({filled.length})
          </CardTitle>
          <Button type="button" variant="outline" onClick={addBird} aria-keyshortcuts="Alt+N" title="Alt+N">
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            {t.sampling.addBird}
            <kbd className="text-muted-foreground text-xs">Alt+N</kbd>
          </Button>
        </CardHeader>
        <CardContent className="min-w-0">
          {/* A grid drawn as a table: four birds per row, read left to right like the detail popup. */}
          <ol className="grid grid-cols-1 border-t border-l text-sm sm:grid-cols-2 lg:grid-cols-4">
            {birds.map((bird, index) => (
              <li key={bird.key} className="flex min-w-0 items-center gap-2 border-r border-b p-2">
                <span className="text-muted-foreground w-8 shrink-0 text-right tabular-nums">{index + 1}.</span>
                <NumberInput
                  min={0.001}
                  max={20}
                  decimals={3}
                  className="min-w-0 flex-1"
                  aria-label={`${t.sampling.weight} ${index + 1}`}
                  // A row just added takes the cursor, so weights can be typed one after another.
                  autoFocus={bird.key > 0 && bird.value === ""}
                  value={bird.value}
                  onValueChange={(value) => setBirds((list) => list.map((b) => (b.key === bird.key ? { ...b, value } : b)))}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    addBird();
                  }}
                />
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t.sampling.removeBird(index + 1)}
                  title={t.common.delete}
                  disabled={birds.length === 1}
                  onClick={() => setBirds((list) => list.filter((b) => b.key !== bird.key))}
                >
                  <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                </Button>
              </li>
            ))}
          </ol>
          <p className="text-muted-foreground mt-2 text-sm">{t.sampling.addBirdHint}</p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>{t.common.back}</a>
        </Button>
        <Button type="submit" disabled={save.isPending || draft.isFetching}>
          {save.isPending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}
