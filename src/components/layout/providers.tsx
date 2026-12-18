"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { CartBootstrap } from "@/components/cart/cart-bootstrap";
import { Toaster } from "@/components/ui/toast";

/**
 * Client-side providers shared by every surface.
 * `reducedMotion="user"` makes every Motion animation honour the OS setting.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <CartBootstrap />
      <Toaster />
    </MotionConfig>
  );
}
