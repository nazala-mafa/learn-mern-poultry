import { useMutation } from "@tanstack/react-query";
import { LanguageSquareIcon, LogoutIcon, UnfoldMoreIcon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/queries";
import { language, LANGUAGES, setLanguage, t, type Language } from "@/lib/i18n";

export function NavUser() {
  const { isMobile, setOpenMobile } = useSidebar();
  const user = useAuth().data?.user;
  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => window.location.reload(),
    onError: () => toast.error(t.auth.logoutFailed),
  });

  if (!user) return null;
  const name = user.name ?? user.email;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage src={user.avatarUri ?? undefined} alt="" />
                <AvatarFallback className="rounded-lg">{name.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{name}</span>
                <span className="truncate text-xs">{user.email}</span>
              </div>
              <HugeiconsIcon icon={UnfoldMoreIcon} strokeWidth={2} className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg" side={isMobile ? "bottom" : "right"} align="end" sideOffset={4}>
            <DropdownMenuItem asChild>
              <a href="#/profile" onClick={() => setOpenMobile(false)}>
                <HugeiconsIcon icon={UserCircleIcon} strokeWidth={2} />
                {t.nav.profile}
              </a>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <HugeiconsIcon icon={LanguageSquareIcon} strokeWidth={2} />
                {t.nav.language}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {/* Changing the language reloads the page. */}
                <DropdownMenuRadioGroup value={language} onValueChange={(value) => value !== language && setLanguage(value as Language)}>
                  {LANGUAGES.map((option) => (
                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => logout.mutate()}>
              <HugeiconsIcon icon={LogoutIcon} strokeWidth={2} />
              {t.auth.logout}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
