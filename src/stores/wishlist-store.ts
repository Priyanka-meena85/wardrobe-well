import { create } from "zustand";
import { toast } from "@/stores/toast-store";

type State = {
  ids: Set<string>;
  loaded: boolean;
  signedIn: boolean | null;
  load: () => Promise<void>;
  /** Returns "login" when the visitor must sign in first. */
  toggle: (productId: string) => Promise<"saved" | "removed" | "login" | "error">;
};

export const useWishlistStore = create<State>((set, get) => ({
  ids: new Set(),
  loaded: false,
  signedIn: null,
  load: async () => {
    if (get().loaded) return;
    set({ loaded: true });
    try {
      const res = await fetch("/api/v1/wishlist");
      if (res.status === 401) return set({ signedIn: false });
      const body = await res.json();
      set({ ids: new Set<string>(body.data.ids), signedIn: true });
    } catch {
      set({ loaded: false });
    }
  },
  toggle: async (productId) => {
    const { ids, signedIn } = get();
    if (signedIn === false) return "login";
    const has = ids.has(productId);
    // Optimistic: flip now, undo if the server refuses.
    const next = new Set(ids);
    if (has) next.delete(productId);
    else next.add(productId);
    set({ ids: next });
    try {
      const res = await fetch(
        has ? `/api/v1/wishlist/${productId}` : "/api/v1/wishlist",
        {
          method: has ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: has ? undefined : JSON.stringify({ productId }),
        },
      );
      if (res.status === 401) {
        set({ ids, signedIn: false });
        return "login";
      }
      if (!res.ok) throw new Error();
      return has ? "removed" : "saved";
    } catch {
      set({ ids });
      toast.error("Could not update your wishlist");
      return "error";
    }
  },
}));
