"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@repo/ui/lib/utils";
import { User, Palette } from "lucide-react";

export function SettingsSidebar() {
  const pathname = usePathname();

  const navigation = [
    {
      title: "Profile",
      href: "/settings/profile",
      icon: User,
    },
    {
      title: "Appearance",
      href: "/settings/appearance",
      icon: Palette,
    },
  ];

  return (
    <nav className="flex space-x-2 lg:flex-col lg:space-x-0 lg:space-y-1">
      {navigation.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
            pathname === item.href
              ? "bg-primary/10 text-primary hover:bg-primary/15"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <item.icon className="size-4" />
          {item.title}
        </Link>
      ))}
    </nav>
  );
}
