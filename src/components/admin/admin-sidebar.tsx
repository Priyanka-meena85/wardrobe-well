"use client";

import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Users,
  Settings,
  Tag,
  UserCog,
  ShieldCheck,
  ScrollText,
  Megaphone,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Links to sections built in later milestones are shown disabled rather than hidden or broken. */
const items = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, ready: true },
  { label: "Products", href: "/admin/products", icon: Package, ready: true },
  { label: "Inventory", href: "/admin/inventory", icon: Boxes, ready: true },
  { label: "Coupons", href: "/admin/coupons", icon: Tag, ready: true },
  { label: "Orders", href: "/admin/orders", icon: ShoppingCart, ready: true },
  { label: "Customers", href: "/admin/customers", icon: Users, ready: true },
  { label: "Team", href: "/admin/staff", icon: UserCog, ready: true },
  { label: "Roles", href: "/admin/roles", icon: ShieldCheck, ready: true },
  { label: "Campaigns", href: "/admin/campaigns", icon: Megaphone, ready: true },
  { label: "Messages", href: "/admin/notifications", icon: Mail, ready: true },
  { label: "Audit log", href: "/admin/audit", icon: ScrollText, ready: true },
  { label: "Settings", href: "/admin/settings", icon: Settings, ready: false },
];

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto p-3 md:flex-col md:p-4">
      {items.map(({ label, href, icon: Icon, ready }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const base =
          "flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors";
        return ready ? (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              base,
              active ? "bg-wine text-ivory" : "text-ink hover:bg-ivory-dark",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        ) : (
          <span
            key={href}
            aria-disabled="true"
            className={cn(base, "text-ink-muted/60 cursor-not-allowed")}
          >
            <Icon className="size-4" />
            {label}
          </span>
        );
      })}
    </nav>
  );
}
