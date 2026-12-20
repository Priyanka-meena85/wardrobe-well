import { HeroCarouselClient } from "./hero-carousel-client";
import { listHeroSlides } from "@/modules/cms/pages.service";

export async function HeroCarousel() {
  const slides = await listHeroSlides();
  if (slides.length === 0) return null;
  return <HeroCarouselClient slides={slides} />;
}
