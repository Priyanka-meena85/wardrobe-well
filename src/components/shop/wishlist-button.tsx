"use client";

import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import { useWishlistStore } from "@/stores/wishlist-store";

/** Heart toggle. Saved state comes from the server for signed-in visitors. */
export function WishlistButton({
  className,
  label,
  productId,
}: {
  className?: string;
  label: string;
  productId?: string;
}) {
  const router = useRouter();
  const { ids, load, toggle } = useWishlistStore();
  useEffect(() => {
    void load();
  }, [load]);
  const saved = productId ? ids.has(productId) : false;

  async function onClick() {
    if (!productId) return;
    const r = await toggle(productId);
    if (r === "login") {
      toast.info("Sign in to save outfits to your wishlist");
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    } else if (r === "saved") toast.success("Saved to wishlist");
  }

  return (
    <motion.button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from wishlist` : `Save ${label} to wishlist`}
      whileTap={{ scale: 0.85 }}
      onClick={onClick}
      className={cn(
        "bg-surface/90 text-wine shadow-soft hover:bg-surface inline-flex size-10 items-center justify-center rounded-full backdrop-blur",
        className,
      )}
    >
      <motion.span
        key={String(saved)}
        initial={{ scale: saved ? 0.4 : 1 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 12 }}
        className="inline-flex"
      >
        <Heart className="size-5" fill={saved ? "currentColor" : "none"} />
      </motion.span>
    </motion.button>
  );
}
