import type { CategoryContent, CollectionContent } from "./types";

/*
 * Category, collection and occasion copy lives in code for now. Info pages,
 * journal posts and hero slides have moved to the database — see pages.service.ts.
 */

export const categories: CategoryContent[] = [
  {
    slug: "sarees",
    name: "Sarees",
    tagline: "Six yards of heritage",
    intro:
      "Silks, georgettes and handwoven drapes, chosen for the way they move. From festive zari to quiet everyday weaves.",
    subcategories: ["Silk", "Georgette", "Organza", "Cotton", "Ready-to-wear"],
    seo: {
      title: "Sarees",
      description:
        "Shop silk, georgette and handcrafted sarees for weddings, festivals and every day at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "lehengas",
    name: "Lehengas",
    tagline: "For the days that matter",
    intro:
      "Bridal and occasion lehengas with considered embroidery, balanced silhouettes and the option to be made to your measurements.",
    subcategories: ["Bridal", "Sangeet", "Mehendi", "Festive", "Made to measure"],
    seo: {
      title: "Lehengas",
      description:
        "Bridal and occasion lehengas with fine embroidery, available ready-to-ship or made to measure.",
    },
  },
  {
    slug: "anarkalis",
    name: "Anarkali Suits",
    tagline: "Flow, in full circle",
    intro:
      "Floor-grazing Anarkalis in rich fabrics, from embroidered festive sets to lighter daytime pieces.",
    subcategories: ["Embroidered", "Zari", "Printed", "Festive", "Ready-to-ship"],
    seo: {
      title: "Anarkalis",
      description:
        "Embroidered and zari Anarkali suits for festive occasions, crafted with heritage techniques.",
    },
  },
  {
    slug: "kurta-sets",
    name: "Kurta Sets",
    tagline: "Everyday, elevated",
    intro:
      "Considered kurta sets that move easily from the office to an evening celebration.",
    subcategories: ["Chikankari", "Cotton", "Silk blend", "Co-ords", "Festive"],
    seo: {
      title: "Kurta Sets",
      description:
        "Chikankari, cotton and silk-blend kurta sets that move from daytime to celebration.",
    },
  },
  {
    slug: "co-ord-sets",
    name: "Co-ord Sets",
    tagline: "Matched, modern, effortless",
    intro:
      "Tailored top-and-trouser and kurta-and-sharara sets in breathable weaves, made to be worn together or mixed apart.",
    subcategories: ["Chanderi", "Linen blend", "Cotton silk", "Printed"],
    seo: {
      title: "Co-ord Sets",
      description:
        "Ethnic co-ord sets in Chanderi, linen blend and cotton silk: polished, comfortable and easy to style.",
    },
  },
  {
    slug: "salwar-suits",
    name: "Salwar Suits",
    tagline: "Classic cuts, fresh colour",
    intro:
      "Straight-cut and Patiala salwar suits with mirror work, phulkari and block prints, finished with matching dupattas.",
    subcategories: ["Straight suit", "Patiala", "Mirror work", "Phulkari"],
    seo: {
      title: "Salwar Suits",
      description:
        "Salwar suit sets with mirror work, phulkari and block prints, complete with a matching dupatta.",
    },
  },
  {
    slug: "indo-western",
    name: "Indo-Western Dresses",
    tagline: "Heritage, cut differently",
    intro:
      "Gowns, jacket sets and fusion dresses that carry Indian weaves and embroidery into contemporary silhouettes.",
    subcategories: ["Gowns", "Jacket sets", "Fusion dresses", "Capes"],
    seo: {
      title: "Indo-Western Dresses",
      description:
        "Indo-western gowns, jacket sets and fusion dresses with Indian weaves in contemporary silhouettes.",
    },
  },
  {
    slug: "festive-wear",
    name: "Festive Wear",
    tagline: "Made for the celebrations",
    intro:
      "Sharara sets, embroidered kurtas and silk ensembles for Diwali, Eid, Karwa Chauth and every family gathering.",
    subcategories: ["Sharara sets", "Silk kurtas", "Gharara", "Embroidered sets"],
    seo: {
      title: "Festive Wear",
      description:
        "Festive ethnic wear for Diwali, Eid and family celebrations: sharara sets, silk kurtas and embroidered ensembles.",
    },
  },
  {
    slug: "wedding-collection",
    name: "Wedding Collection",
    tagline: "For the main event",
    intro:
      "Bridal lehengas, heavily worked sarees and couture-level ensembles for the bride and the wedding party.",
    subcategories: ["Bridal lehenga", "Bridal saree", "Reception", "Wedding guest"],
    seo: {
      title: "Wedding Collection",
      description:
        "Bridal lehengas, wedding sarees and reception looks with hand embroidery, ready to ship or made to measure.",
    },
  },
  {
    slug: "dupattas",
    name: "Dupattas",
    tagline: "The finishing touch",
    intro:
      "Banarasi, phulkari, Chanderi and organza dupattas that lift a plain suit into an occasion outfit.",
    subcategories: ["Banarasi", "Phulkari", "Chanderi", "Organza"],
    seo: {
      title: "Dupattas",
      description:
        "Banarasi, phulkari, Chanderi and organza dupattas to complete any ethnic outfit.",
    },
  },
  {
    slug: "kurtis",
    name: "Kurtis",
    tagline: "Effortless everyday craft",
    intro:
      "Breathable cotton, mulmul and block-printed kurtis tailored for workdays, errands and casual gatherings.",
    subcategories: ["A-line", "Straight", "Anarkali", "Short kurtis"],
    seo: {
      title: "Kurtis",
      description:
        "Shop cotton, mulmul and handcrafted kurtis for work and everyday wear at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "ethnic-gowns",
    name: "Ethnic Gowns",
    tagline: "Fluid evening silhouettes",
    intro:
      "Floor-length embroidered and flared gowns crafted for receptions, sangeets and cocktail evenings.",
    subcategories: ["Reception", "Cape gowns", "Silk gowns", "Embroidered"],
    seo: {
      title: "Ethnic Gowns",
      description:
        "Floor-length ethnic gowns with hand embroidery for receptions and evening celebrations.",
    },
  },
  {
    slug: "blouses",
    name: "Blouses",
    tagline: "Tailored to the drape",
    intro:
      "Brocade, raw silk and hand-embroidered saree blouses available ready-to-wear or stitched to measure.",
    subcategories: ["Brocade", "Raw silk", "Embroidered", "Custom stitched"],
    seo: {
      title: "Blouses",
      description:
        "Brocade, raw silk and embroidered saree blouses, ready to wear or made to measure.",
    },
  },
  {
    slug: "ethnic-bottoms",
    name: "Ethnic Bottoms",
    tagline: "Paired with precision",
    intro:
      "Palazzos, shararas, churidars and tapered trousers cut to complement kurtas and tunics.",
    subcategories: ["Palazzos", "Shararas", "Cigarette pants", "Skirts"],
    seo: {
      title: "Ethnic Bottoms",
      description:
        "Palazzos, shararas and tailored ethnic trousers in cotton, Chanderi and silk blends.",
    },
  },
  {
    slug: "accessories",
    name: "Accessories",
    tagline: "Heirloom accents",
    intro:
      "Potlis, embroidered clutches, stoles and finishing accents chosen to pair with your ensemble.",
    subcategories: ["Potlis", "Clutches", "Stoles", "Hair accents"],
    seo: {
      title: "Accessories",
      description:
        "Embroidered potlis, clutches and ethnic accessories curated by HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "custom-stitched",
    name: "Custom-Stitched Outfits",
    tagline: "Made to your measure",
    intro:
      "Bespoke lehengas, sarees with custom blouses and occasionwear tailored to your exact measurements.",
    subcategories: ["Bridal", "Custom lehengas", "Custom blouses", "Anarkalis"],
    seo: {
      title: "Custom-Stitched Outfits",
      description:
        "Ethnic outfits tailored to your exact measurements and produced to order at HOUSE OF D'SEEHRA.",
    },
  },
];

export const collections: CollectionContent[] = [
  {
    slug: "festive",
    name: "The Festive Edit",
    eyebrow: "Collection",
    intro: "Rich colour, fine zari and silhouettes made for celebration.",
    story: [
      "The Festive Edit gathers our most celebratory pieces in one place: jewel tones, metallic thread and embroidery that catches the light.",
      "Each piece is chosen to be worn, danced in and remembered.",
    ],
    seo: {
      title: "The Festive Edit",
      description: "Festive sarees, lehengas and Anarkalis in rich colour and zari.",
    },
  },
  {
    slug: "heritage-weaves",
    name: "Heritage Weaves",
    eyebrow: "Collection",
    intro: "Handloom textures and traditional weaves, reimagined for today.",
    story: [
      "Heritage Weaves celebrates the textures of handloom: the slight irregularity, the weight, the story in the cloth.",
      "We pair classic weaves with contemporary cuts so tradition feels current.",
    ],
    seo: {
      title: "Heritage Weaves",
      description:
        "Handloom-inspired sarees and sets pairing classic weaves with contemporary cuts.",
    },
  },
  {
    slug: "made-to-measure",
    name: "Made to Measure",
    eyebrow: "Collection",
    intro: "Your outfit, stitched to your measurements.",
    story: [
      "Select a design, share your measurements through our guided form, and we produce your outfit after you order.",
      "Made-to-measure pieces have a production lead time, shown clearly on each product before you buy.",
    ],
    seo: {
      title: "Made to Measure",
      description: "Outfits stitched to your measurements, produced after you order.",
    },
  },
  {
    slug: "wedding",
    name: "Wedding Trousseau",
    eyebrow: "Collection",
    intro: "Bridal lehengas, zardozi sarees and reception silhouettes.",
    story: [
      "Our Wedding Trousseau brings together heirloom weaves and bridal embroidery for pheras, sangeet and reception evenings.",
      "Every piece can be ordered ready-to-ship or tailored to your measurements.",
    ],
    seo: {
      title: "Wedding Trousseau",
      description:
        "Bridal lehengas, zardozi sarees and reception outfits at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "limited-edition",
    name: "Limited Edition",
    eyebrow: "Collection",
    intro: "Small-batch weaves crafted in numbered runs.",
    story: [
      "Woven and embroidered in small batches with artisan clusters across India, never mass-reproduced.",
    ],
    seo: {
      title: "Limited Edition",
      description:
        "Small-batch artisan weaves and embroidered occasionwear at HOUSE OF D'SEEHRA.",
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
