import { useCan } from "@/lib/permissions";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { routes, useRoute } from "@/lib/routes";
import { t } from "@/lib/i18n";

export function NavMain() {
  const current = useRoute();
  const { setOpenMobile } = useSidebar();

  const can = useCan();
  const allowed = routes.filter((r) => !r.hidden && (!r.permission || can(r.permission)));

  // Ungrouped routes share the menu group; groups appear in the order of their first route.
  const groups = [...new Set(allowed.map((r) => r.group ?? t.nav.menu))];

  return groups.map((group) => (
    <SidebarGroup key={group}>
      <SidebarGroupLabel>{group}</SidebarGroupLabel>
      <SidebarMenu>
        {allowed
          .filter((route) => (route.group ?? t.nav.menu) === group)
          .map((route) => (
            <SidebarMenuItem key={route.path}>
              <SidebarMenuButton asChild isActive={route.path === current.path} tooltip={route.title}>
                <a href={route.path} onClick={() => setOpenMobile(false)}>
                  {route.icon}
                  <span>{route.title}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
      </SidebarMenu>
    </SidebarGroup>
  ));
}
