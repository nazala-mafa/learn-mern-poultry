import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCan } from "@/lib/permissions";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { routes, useRoute, type Route } from "@/lib/routes";
import { t } from "@/lib/i18n";

export function NavMain() {
  const current = useRoute();
  const { setOpenMobile } = useSidebar();

  const can = useCan();
  const allowed = routes.filter((r) => !r.hidden && (!r.permission || can(r.permission)));

  // Ungrouped routes share the menu group; groups appear in the order of their first route.
  const groups = [...new Set(allowed.map((r) => r.group ?? t.nav.menu))];

  const link = (route: Route, icon?: Route["icon"]) => (
    <a href={route.path} onClick={() => setOpenMobile(false)}>
      {icon}
      <span>{route.title}</span>
    </a>
  );

  return groups.map((group) => (
    <SidebarGroup key={group}>
      <SidebarGroupLabel>{group}</SidebarGroupLabel>
      <SidebarMenu>
        {allowed
          .filter((route) => (route.group ?? t.nav.menu) === group)
          .map((route, _, items) => {
            const { submenu } = route;
            if (!submenu) {
              return (
                <SidebarMenuItem key={route.path}>
                  <SidebarMenuButton asChild isActive={route.path === current.path} tooltip={route.title}>
                    {link(route, route.icon)}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            }
            // The whole submenu renders at the position of its first allowed route.
            const children = items.filter((r) => r.submenu === submenu);
            if (children[0] !== route) return null;
            return (
              <Collapsible
                key={submenu.title}
                asChild
                defaultOpen={children.some((r) => r.path === current.path)}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip={submenu.title}>
                      {submenu.icon}
                      <span>{submenu.title}</span>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        strokeWidth={2}
                        className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90"
                      />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {children.map((child) => (
                        <SidebarMenuSubItem key={child.path}>
                          <SidebarMenuSubButton asChild isActive={child.path === current.path}>
                            {link(child)}
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            );
          })}
      </SidebarMenu>
    </SidebarGroup>
  ));
}
