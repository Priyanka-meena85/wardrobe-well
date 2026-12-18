"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";
import { CartDrawer } from "./cart-drawer";

/** Loads the bag once per visit and mounts the drawer. */
export function CartBootstrap() {
  const refresh = useCartStore((s) => s.refresh);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return <CartDrawer />;
}
