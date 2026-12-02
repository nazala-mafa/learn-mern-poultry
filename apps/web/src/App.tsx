import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { LandingPage } from "@/pages/landing";
import { useCan } from "@/lib/permissions";
import { AppSidebar } from "@/components/app-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ImpersonationBanner } from "@/components/impersonation-banner";
import { useAuth } from "@/lib/queries";
import { useRoute } from "@/lib/routes";
import { LoginPage } from "@/pages/login";
import { t } from "@/lib/i18n";

export default function App() {
  const route = useRoute();
  const auth = useAuth();
  const can = useCan();
  // The route alone does not change between "#/" and "#/login", so follow the hash itself.
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);

  if (auth.isPending) return <p className="text-muted-foreground p-4 text-sm">{t.common.loading}</p>;
  // Visitors get the landing page at the root; deep links go straight to the login form.
  if (!auth.data) return hash === "" || hash === "#/" ? <LandingPage /> : <LoginPage />;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="flex h-16 shrink-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbPage>{route.title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <ModeToggle className="ml-auto" />
        </header>
        <ImpersonationBanner />
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {!route.permission || can(route.permission) ? route.page : <p className="text-muted-foreground text-sm">{t.common.forbidden}</p>}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
