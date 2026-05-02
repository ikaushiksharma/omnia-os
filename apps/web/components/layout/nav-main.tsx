import React from "react";
import { ChevronRight, LucideIcon } from "lucide-react";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@repo/ui/components/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@repo/ui/components/sidebar";
import { cn } from "@repo/ui/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  title: string;
  icon?: LucideIcon;
  href?: string;
  children?: NavItem[];
};

export type NavGroup = {
  group: string;
  items: NavItem[];
};

export function NavMain({ items }: { items: NavGroup[] }) {
  return (
    <>
      {items.map((group) => (
        <SidebarGroup key={group.group} className="p-0 pt-5 first:pt-0">
          <SidebarGroupLabel className="p-0 text-xs font-medium uppercase text-sidebar-foreground">
            {group.group}
          </SidebarGroupLabel>
          <SidebarMenu>
            {group.items.map((item) => (
              <NavMainItem key={item.title} item={item} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}

function NavMainItem({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const hasChildren = !!item.children?.length;
  const isActive = !hasChildren
    ? pathname === item.href || pathname.startsWith(item.href + "/")
    : (item.children?.some(
        (child) => child.href && (pathname === child.href || pathname.startsWith(child.href + "/")),
      ) ?? false);

  if (hasChildren) {
    return (
      <Collapsible defaultOpen={isActive}>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              id={`nav-main-trigger-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              tooltip={item.title}
              isActive={isActive}
              className={cn(
                "rounded-md text-sm font-medium px-3 py-2 h-9 transition-colors cursor-pointer",
                isActive ? "bg-primary! text-primary-foreground!" : "",
              )}
            >
              {item.icon && <item.icon size={16} />}
              <span>{item.title}</span>
              <ChevronRight
                className={cn("ml-auto transition-transform duration-200", isActive && "rotate-90")}
              />
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub className="me-0 pe-0">
              {item.children!.map((child) => (
                <NavMainSubItem key={child.title} item={child} pathname={pathname} />
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        id={`nav-main-button-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
        tooltip={item.title}
        isActive={isActive}
        asChild
      >
        <Link
          className={cn(
            "rounded-md text-sm font-medium px-3 py-2 h-9 transition-colors cursor-pointer",
            isActive ? "bg-primary! text-primary-foreground!" : "",
          )}
          href={item.href || "#"}
        >
          {item.icon && <item.icon />}
          {item.title}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavMainSubItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive = item.href
    ? pathname === item.href || pathname.startsWith(item.href + "/")
    : false;

  return (
    <SidebarMenuSubItem className="w-full">
      <SidebarMenuSubButton
        asChild
        id={`nav-sub-button-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
        className={cn(
          "w-full rounded-md transition-colors",
          isActive ? "bg-muted! text-foreground!" : "",
        )}
        isActive={isActive}
      >
        <Link href={item.href || "#"}>{item.title}</Link>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}
