import type { HeroSlide } from "@/modules/cms/types";

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "default-hero-1",
    imagePublicId: "/images/site/hero-1.jpg",
    alt: "Woman in an embroidered teal festive sharara suit set",
    eyebrow: "The Festive Edit",
    title: "Elegance Woven in Every Thread",
    subtitle: "Discover timeless Indian craftsmanship and contemporary ethnic elegance.",
    primaryCta: { label: "Explore Collection", href: "/shop" },
    secondaryCta: { label: "Shop New Arrivals", href: "/shop?flag=new&sort=newest" },
  },
  {
    id: "default-hero-2",
    imagePublicId: "/images/site/hero-2.jpg",
    alt: "Woman smiling in a pink embroidered kurti framed by bougainvillea",
    eyebrow: "Everyday Elegance",
    title: "Comfort, Cut With Intention",
    subtitle: "Suit sets, kurtis and co-ords for the days between the celebrations.",
    primaryCta: { label: "Explore Collection", href: "/shop" },
    secondaryCta: { label: "Shop New Arrivals", href: "/shop?flag=new&sort=newest" },
  },
  {
    id: "default-hero-3",
    imagePublicId: "/images/site/hero-3.jpg",
    alt: "Woman in a yellow embroidered Anarkali suit outdoors",
    eyebrow: "After Dark",
    title: "Made for the Main Event",
    subtitle: "Festive 3-piece suit sets and Anarkalis, ready to ship or made to measure.",
    primaryCta: { label: "Explore Collection", href: "/shop" },
    secondaryCta: { label: "Shop New Arrivals", href: "/shop?flag=new&sort=newest" },
  },
];
