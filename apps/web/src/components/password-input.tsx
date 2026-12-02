import { useState, type ComponentProps } from "react";
import { ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Password field with a button that shows or hides what is typed. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = useState(false);
  const label = visible ? t.users.hidePassword : t.users.showPassword;

  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-10", className)} />
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="absolute inset-y-0 right-0.5 my-auto"
        aria-label={label}
        title={label}
        onClick={() => setVisible((v) => !v)}
      >
        <HugeiconsIcon icon={visible ? ViewOffSlashIcon : ViewIcon} strokeWidth={2} />
      </Button>
    </div>
  );
}
