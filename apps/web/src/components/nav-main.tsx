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

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Menu</SidebarGroupLabel>
      <SidebarMenu>
        {routes.map((route) => (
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
  );
}
