import { create } from "zustand";
import { toast } from "@/stores/toast-store";

import type { CartLineView, CartView } from "@/modules/cart/types";

export type CartLine = CartLineView;
export type { CartView };

type State = {
  cart: CartView | null;
  drawerOpen: boolean;
  busy: boolean;
  setDrawer: (open: boolean) => void;
  refresh: () => Promise<void>;
  add: (
    variantId: string,
    quantity?: number,
    customisation?: CartLine["customisation"],
    openDrawer?: boolean,
  ) => Promise<boolean>;
  setQuantity: (lineId: string, quantity: number) => Promise<void>;
  remove: (lineId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => Promise<void>;
};

async function call(
  path: string,
  init?: RequestInit,
): Promise<{ ok: boolean; data?: CartView; message?: string }> {
  try {
    const res = await fetch(`/api/v1/cart${path}`, {
      ...init,
      headers: { "Content-Type": "application/json" },
    });
    const body = await res.json();
    return res.ok
      ? { ok: true, data: body.data }
      : { ok: false, message: body?.error?.message };
  } catch {
    return { ok: false, message: "Network error. Please try again." };
  }
}

export const useCartStore = create<State>((set) => {
  const apply = (r: Awaited<ReturnType<typeof call>>, successOpen = false) => {
    if (r.ok && r.data)
      set({ cart: r.data, ...(successOpen ? { drawerOpen: true } : {}) });
    else if (!r.ok) toast.error(r.message ?? "Something went wrong");
    return r.ok;
  };
  return {
    cart: null,
    drawerOpen: false,
    busy: false,
    setDrawer: (open) => set({ drawerOpen: open }),
    refresh: async () => {
      const r = await call("");
      if (r.ok && r.data) set({ cart: r.data });
    },
    add: async (variantId, quantity = 1, customisation, openDrawer = true) => {
      set({ busy: true });
      const ok = apply(
        await call("/items", {
          method: "POST",
          body: JSON.stringify({
            variantId,
            quantity,
            ...(customisation ? { customisation } : {}),
          }),
        }),
        openDrawer,
      );
      set({ busy: false });
      return ok;
    },
    setQuantity: async (lineId, quantity) => {
      set({ busy: true });
      apply(
        await call(`/items/${lineId}`, {
          method: "PATCH",
          body: JSON.stringify({ quantity }),
        }),
      );
      set({ busy: false });
    },
    remove: async (lineId) => {
      set({ busy: true });
      apply(await call(`/items/${lineId}`, { method: "DELETE" }));
      set({ busy: false });
    },
    applyCoupon: async (code) => {
      set({ busy: true });
      const ok = apply(
        await call("/coupon", { method: "POST", body: JSON.stringify({ code }) }),
      );
      set({ busy: false });
      return ok;
    },
    removeCoupon: async () => {
      set({ busy: true });
      apply(await call("/coupon", { method: "DELETE" }));
      set({ busy: false });
    },
  };
});
