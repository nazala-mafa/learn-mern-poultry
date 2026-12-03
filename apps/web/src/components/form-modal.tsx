import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { t } from "@/lib/i18n";

type FormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Called on submit, after the browser's built-in validation passes. */
  onSubmit: () => void;
  /** Disables the buttons and blocks closing while saving. */
  isPending?: boolean;
  /** Blocks submitting, e.g. while something the user must see is still loading. */
  submitDisabled?: boolean;
  submitLabel?: string;
  pendingLabel?: string;
  submitVariant?: "default" | "destructive";
  /** The form fields. They unmount when the modal closes. */
  children?: ReactNode;
};

/** Modal with a form, used for add and edit (and for confirmations, without fields). */
export function FormModal({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  isPending = false,
  submitDisabled = false,
  submitLabel = t.common.save,
  pendingLabel = t.common.saving,
  submitVariant = "default",
  children,
}: FormModalProps) {
  const handleOpenChange = (next: boolean) => {
    if (!isPending) onOpenChange(next);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {/* Radix expects a description; keep one for screen readers when none is given. */}
          <DialogDescription className={description ? undefined : "sr-only"}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isPending} onClick={() => handleOpenChange(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" variant={submitVariant} disabled={isPending || submitDisabled}>
              {isPending ? pendingLabel : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Label plus control. Give the control the same `id` as `htmlFor`. */
/** Shown inside a dropdown that has nothing to pick. */
export function NoOptions() {
  return <p className="text-muted-foreground px-3 py-2 text-sm">{t.common.noData}</p>;
}

export function FormField({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
