"use client";

import {
  BarChart3,
  BookOpen,
  Boxes,
  ClipboardList,
  Factory,
  FileText,
  FolderTree,
  Images,
  LayoutDashboard,
  Mail,
  Megaphone,
  Package,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  UserCog,
  Users,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Inventory", href: "/admin/inventory", icon: Boxes },
  { label: "Warehouses", href: "/admin/warehouses", icon: Warehouse },
  { label: "Suppliers", href: "/admin/suppliers", icon: Truck },
  { label: "Purchase Orders", href: "/admin/purchase-orders", icon: ClipboardList },
  { label: "Production", href: "/admin/production", icon: Factory },
  { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { label: "Returns", href: "/admin/returns", icon: RotateCcw },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "Coupons", href: "/admin/coupons", icon: Tag },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Team", href: "/admin/staff", icon: UserCog },
  { label: "Roles", href: "/admin/roles", icon: ShieldCheck },
  { label: "Campaigns", href: "/admin/campaigns", icon: Megaphone },
  { label: "Hero banners", href: "/admin/content/hero-slides", icon: Images },
  { label: "Pages", href: "/admin/content/pages", icon: FileText },
  { label: "Journal", href: "/admin/content/journal", icon: BookOpen },
  { label: "Messages", href: "/admin/notifications", icon: Mail },
  { label: "Audit log", href: "/admin/audit", icon: ScrollText },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto p-3 md:flex-col md:p-4">
      {items.map(({ label, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active ? "bg-wine text-ivory" : "text-ink hover:bg-ivory-dark",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
