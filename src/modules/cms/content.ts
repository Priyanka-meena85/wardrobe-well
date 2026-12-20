import type { CategoryContent, CollectionContent } from "./types";

/*
 * Category, collection and occasion copy lives in code for now. Info pages,
 * journal posts and hero slides have moved to the database — see pages.service.ts.
 */

export const categories: CategoryContent[] = [
  {
    slug: "3-piece-suit-sets",
    name: "3-Piece Suit Sets",
    tagline: "Kurta, pant and dupatta",
    intro:
      "Straight, Anarkali and A-line suit sets in prints and embroidery, complete with a matching dupatta.",
    subcategories: [
      "Kurta + Pant + Dupatta",
      "Straight suit sets",
      "Anarkali suit sets",
      "A-line suit sets",
      "Printed and embroidered suits",
    ],
    seo: {
      title: "3-Piece Suit Sets",
      description:
        "Shop 3-piece kurta, pant and dupatta suit sets in straight, Anarkali and A-line cuts at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "2-piece-suit-sets",
    name: "2-Piece Suit Sets",
    tagline: "Everyday, elevated",
    intro:
      "Kurta-and-pant, kurta-and-palazzo and kurta-and-skirt sets built for daily wear without the extra layer.",
    subcategories: ["Kurta + Pant", "Kurta + Palazzo", "Kurta + Skirt", "Daily wear sets"],
    seo: {
      title: "2-Piece Suit Sets",
      description:
        "Shop 2-piece kurta sets in cotton and silk blends, paired with pants, palazzos or skirts.",
    },
  },
  {
    slug: "ethnic-coord-sets",
    name: "Ethnic Co-ord Sets",
    tagline: "Matched, modern, effortless",
    intro:
      "Tailored top-and-trouser sets in breathable weaves, made to be worn together or mixed apart.",
    subcategories: [
      "Printed co-ord sets",
      "Cotton co-ord sets",
      "Office wear co-ords",
      "Festive co-ord sets",
      "Embroidered co-ords",
    ],
    seo: {
      title: "Ethnic Co-ord Sets",
      description:
        "Ethnic co-ord sets in cotton, Chanderi and printed weaves: polished, comfortable and easy to style.",
    },
  },
  {
    slug: "kurtis-tunics",
    name: "Kurtis & Tunics",
    tagline: "Effortless everyday craft",
    intro:
      "Short, long and office-wear kurtis in breathable cotton, built for workdays, errands and casual gatherings.",
    subcategories: ["Short kurtis", "Long kurtis", "Office wear kurtis", "Cotton kurtis", "Festive kurtis"],
    seo: {
      title: "Kurtis & Tunics",
      description:
        "Shop cotton and festive kurtis and tunics for work and everyday wear at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "bottom-wear",
    name: "Bottom Wear",
    tagline: "Paired with precision",
    intro: "Palazzos, straight and cigarette pants, shararas and skirts to pair with any top.",
    subcategories: ["Palazzo", "Straight pants", "Cigarette pants", "Sharara", "Skirts"],
    seo: {
      title: "Bottom Wear",
      description:
        "Palazzos, straight pants, cigarette pants and shararas to pair with your kurtis and tunics.",
    },
  },
  {
    slug: "festive-occasion-wear",
    name: "Festive & Occasion Wear",
    tagline: "Made for the celebrations",
    intro:
      "Sharara sets, gharara sets, Anarkali sets and party wear for Diwali, Eid, weddings and every family gathering.",
    subcategories: ["Sharara sets", "Gharara sets", "Anarkali sets", "Party wear suits", "Wedding guest outfits"],
    seo: {
      title: "Festive & Occasion Wear",
      description:
        "Festive and occasion ethnic wear: sharara sets, gharara sets, Anarkali sets and party wear suits.",
    },
  },
  {
    slug: "dupattas",
    name: "Dupattas",
    tagline: "The finishing touch",
    intro:
      "Cotton, chiffon, Chanderi and organza dupattas that lift a plain suit into an occasion outfit.",
    subcategories: [
      "Cotton dupattas",
      "Chiffon dupattas",
      "Chanderi dupattas",
      "Organza dupattas",
      "Printed dupattas",
    ],
    seo: {
      title: "Dupattas",
      description:
        "Cotton, chiffon, Chanderi and organza dupattas to complete any ethnic outfit.",
    },
  },
  {
    slug: "fusion-ethnic-wear",
    name: "Fusion Ethnic Wear",
    tagline: "Heritage, cut differently",
    intro:
      "Kurta-with-jacket sets, cape-style outfits and indo-western dresses that carry Indian weaves into contemporary silhouettes.",
    subcategories: [
      "Kurta with jacket sets",
      "Dhoti pant sets",
      "Indo-western sets",
      "Cape-style outfits",
    ],
    seo: {
      title: "Fusion Ethnic Wear",
      description:
        "Fusion ethnic wear: jacket sets, cape-style outfits and indo-western dresses at HOUSE OF D'SEEHRA.",
    },
  },
];

export const collections: CollectionContent[] = [
  {
    slug: "festive",
    name: "The Festive Edit",
    eyebrow: "Collection",
    intro: "Rich colour, embroidery and silhouettes made for celebration.",
    story: [
      "The Festive Edit gathers our most celebratory pieces in one place: jewel tones, metallic thread and embroidery that catches the light.",
      "Each piece is chosen to be worn, danced in and remembered.",
    ],
    seo: {
      title: "The Festive Edit",
      description: "Festive suit sets, Anarkalis and sharara sets in rich colour and embroidery.",
    },
  },
  {
    slug: "summer",
    name: "Summer Collection",
    eyebrow: "Collection",
    intro: "Breathable cotton, mulmul and muslin crafted for warm days.",
    story: [
      "Light weaves in cotton, mulmul and muslin, cut for effortless comfort through long summer days.",
    ],
    seo: {
      title: "Summer Collection",
      description: "Lightweight cotton, mulmul and muslin ethnic wear for summer.",
    },
  },
  {
    slug: "office-wear",
    name: "Office Wear Collection",
    eyebrow: "Collection",
    intro: "Tailored kurtis, co-ord sets and 2-piece suits made for workdays.",
    story: [
      "Clean silhouettes in breathable cotton, rayon and Chanderi, built to carry you comfortably from morning meetings to evening plans.",
    ],
    seo: {
      title: "Office Wear Collection",
      description: "Tailored ethnic kurtis, co-ord sets and 2-piece suits for workwear.",
    },
  },
  {
    slug: "premium",
    name: "Premium Collection",
    eyebrow: "Collection",
    intro: "Heirloom weaves, Chanderi silk, muslin and fine hand embroidery.",
    story: [
      "Signature silhouettes in Chanderi, muslin, silk organza and artisanal embroidery, finished by hand in small batches.",
    ],
    seo: {
      title: "Premium Collection",
      description: "Heirloom weaves, Chanderi, muslin and handcrafted ethnicwear.",
    },
  },
];

export const occasions = [
  { label: "Wedding Guest", slug: "wedding-guest" },
  { label: "Festive Celebrations", slug: "festive" },
  { label: "Everyday Elegance", slug: "everyday" },
  { label: "Party Wear", slug: "party" },
  { label: "Wedding Collection", slug: "wedding" },
] as const;

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getCollection = (slug: string) => collections.find((c) => c.slug === slug);
