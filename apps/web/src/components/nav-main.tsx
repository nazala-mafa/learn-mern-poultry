import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { routes, useRoute } from "@/lib/routes";

export function NavMain() {
  const current = useRoute();
  const { setOpenMobile } = useSidebar();

  // Ungrouped routes share the "Menu" group; groups appear in the order of their first route.
  const groups = [...new Set(routes.map((r) => r.group ?? "Menu"))];

  return groups.map((group) => (
    <SidebarGroup key={group}>
      <SidebarGroupLabel>{group}</SidebarGroupLabel>
      <SidebarMenu>
        {routes
          .filter((route) => (route.group ?? "Menu") === group)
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
