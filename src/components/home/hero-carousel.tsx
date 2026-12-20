import { connection } from "next/server";
import { HeroCarouselClient } from "./hero-carousel-client";
import { listHeroSlides } from "@/modules/cms/pages.service";

export async function HeroCarousel() {
  await connection();
  let slides: Awaited<ReturnType<typeof listHeroSlides>> = [];
  try {
    slides = await listHeroSlides();
  } catch (e) {
    console.error("[home] hero slides failed", e instanceof Error ? e.message : e);
    return null;
  }
  if (slides.length === 0) return null;
  return <HeroCarouselClient slides={slides} />;
}
