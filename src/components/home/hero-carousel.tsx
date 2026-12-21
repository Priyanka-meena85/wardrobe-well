import { connection } from "next/server";
import { HeroCarouselClient } from "./hero-carousel-client";
import { DEFAULT_HERO_SLIDES } from "./hero-defaults";
import { listHeroSlides } from "@/modules/cms/pages.service";

export async function HeroCarousel() {
  await connection();
  let slides: Awaited<ReturnType<typeof listHeroSlides>> = [];
  try {
    slides = await listHeroSlides();
  } catch (e) {
    console.error("[home] hero slides failed", e instanceof Error ? e.message : e);
  }
  return <HeroCarouselClient slides={slides.length > 0 ? slides : DEFAULT_HERO_SLIDES} />;
}
