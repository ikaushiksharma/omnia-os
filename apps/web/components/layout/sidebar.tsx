"use client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@repo/ui/components/sidebar";
import { ScrollArea } from "@repo/ui/components/scroll-area";
import { LogOut, Radar } from "lucide-react";
import { NavGroup, NavMain } from "./nav-main";
import { PieChart, Notebook, Bookmark, ChefHat, Folder, LayoutList, Mail } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import Link from "next/link";
import { signOut } from "@/lib/auth-client";

const navData: NavGroup[] = [
  {
    group: "Dashboard",
    items: [{ title: "Home", icon: PieChart, href: "/" }],
  },
  {
    group: "Lifestyle",
    items: [
      { title: "Watchlist", icon: Bookmark, href: "/lifestyle/watchlist" },
      { title: "Recipes", icon: ChefHat, href: "/lifestyle/recipes" },
    ],
  },
  {
    group: "Productivity",
    items: [
      { title: "Notes", icon: Notebook, href: "/productivity/notes" },
      {
        title: "Projects",
        icon: Folder,
        children: [
          { title: "GoAudience", href: "/productivity/projects/goaudience" },
          { title: "Farhan", href: "/productivity/projects/farhan" },
          { title: "Office", href: "/productivity/projects/office" },
          { title: "Everything OS", href: "/productivity/projects/everything-os" },
        ],
      },
      { title: "Todo", icon: LayoutList, href: "/productivity/todo" },
    ],
  },

  {
    group: "Communications",
    items: [{ title: "Emails", icon: Mail, href: "/communications/emails" }],
  },
  // {
  //   group: "Settings",
  //   items: [
  //     { title: "Profile", icon: PieChart, href: "/settings/profile" },
  //     { title: "Account", icon: PieChart, href: "/settings/account" },
  //   ],
  // },
];

export function AppSidebar() {
  return (
    <Sidebar className="px-0 h-full **:data-[slot=sidebar-inner]:h-full">
      {/* ---------------- Header ---------------- */}
      <SidebarHeader className="px-4">
        <SidebarMenu>
          <Link href="/">
            <SidebarMenuItem className="flex items-center gap-2 text-lg p-4">
              <Radar className="size-10" /> Everything OS
            </SidebarMenuItem>
          </Link>
        </SidebarMenu>
      </SidebarHeader>

      {/* ---------------- Content ---------------- */}
      <SidebarContent className="overflow-hidden">
        <ScrollArea className="h-[calc(100vh-100px)]">
          <div className="px-4">
            <NavMain items={navData} />
          </div>
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter>
        <Button
          variant={"outline"}
          onClick={() => signOut()}
          className="flex items-center justify-center gap-2"
        >
          <LogOut className="size-4" />
          Logout
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
