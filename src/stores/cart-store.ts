import { create } from "zustand";
import { toast } from "@/stores/toast-store";

export type CartLine = {
  id: string;
  variantId: string;
  productSlug: string;
  name: string;
  sku: string;
  size: string;
  color: string;
  imagePublicId?: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  lineTotal: number;
  /** Set when the price or availability changed since the item was added. */
  notice?: string;
};

export type CartView = {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
};

type State = {
  cart: CartView | null;
  drawerOpen: boolean;
  busy: boolean;
  setDrawer: (open: boolean) => void;
  refresh: () => Promise<void>;
  add: (variantId: string, quantity?: number) => Promise<boolean>;
  setQuantity: (lineId: string, quantity: number) => Promise<void>;
  remove: (lineId: string) => Promise<void>;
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
    add: async (variantId, quantity = 1) => {
      set({ busy: true });
      const ok = apply(
        await call("/items", {
          method: "POST",
          body: JSON.stringify({ variantId, quantity }),
        }),
        true,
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
  };
});
