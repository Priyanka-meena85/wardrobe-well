import type { CategoryContent, CollectionContent, InfoPage, JournalPost } from "./types";

/*
 * Brand content lives in code for Milestone 2 so every storefront route has real,
 * reviewable copy. Milestone 7 moves it into the admin CMS; the getters below are
 * the seam, so pages do not change when the source does.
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
        "Shop silk, georgette and handcrafted sarees for weddings, festivals and every day at wardrobe well.",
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
    name: "Anarkalis",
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
];

export const infoPages: InfoPage[] = [
  {
    slug: "about",
    title: "Our Story",
    eyebrow: "The House",
    intro:
      "wardrobe well is an Indian women's ethnic fashion house. Tradition, Reimagined.",
    status: "published",
    sections: [
      {
        heading: "Tradition, reimagined",
        paragraphs: [
          "We design and curate sarees, lehengas, Anarkalis and kurta sets that honour Indian craft while fitting the way women dress today.",
          "We are an independent brand: we design, source and sell directly, so every piece carries our name and our standards.",
        ],
      },
    ],
    seo: {
      title: "Our Story",
      description:
        "wardrobe well: an independent Indian women's ethnic fashion house. Tradition, Reimagined.",
    },
  },
  {
    slug: "craft",
    title: "Craftsmanship",
    eyebrow: "The House",
    intro: "Embroidery, weaves and finishing: the details that make a garment last.",
    status: "published",
    sections: [
      {
        heading: "What we look for",
        paragraphs: [
          "Every piece is reviewed for fabric, finish and fit before it reaches you.",
        ],
        bullets: [
          "Fabric weight and drape",
          "Embroidery density and neatness",
          "Stitching and lining",
          "Colour consistency",
        ],
      },
    ],
    seo: {
      title: "Craftsmanship",
      description:
        "The fabric, embroidery and finishing standards behind every wardrobe well piece.",
    },
  },
  {
    slug: "size-guide",
    title: "Size Guide",
    eyebrow: "Client Care",
    intro: "Measure once, choose with confidence.",
    status: "published",
    sections: [
      {
        heading: "How to measure",
        paragraphs: [
          "Use a soft tape and measure over light clothing. Keep the tape snug but not tight.",
        ],
        bullets: [
          "Bust: around the fullest part of the chest",
          "Waist: around the narrowest part of the torso",
          "Hips: around the fullest part of the hips",
          "Length: from the shoulder to where you want the hem",
        ],
      },
      {
        heading: "Between sizes?",
        paragraphs: [
          "If you fall between sizes, or want a precise fit, choose Made to Measure and share your measurements with us.",
        ],
      },
    ],
    seo: {
      title: "Size Guide",
      description: "How to measure yourself and choose the right wardrobe well size.",
    },
  },
  {
    slug: "customisation",
    title: "Customisation & Alterations",
    eyebrow: "Client Care",
    intro: "Special measurements, length changes and made-to-measure requests.",
    status: "draft",
    sections: [
      {
        paragraphs: [
          "Made-to-measure orders collect your measurements at checkout. Alteration and customisation requests for ready pieces will be handled through our support team.",
        ],
      },
    ],
    seo: {
      title: "Customisation & Alterations",
      description: "Made-to-measure, alterations and special requests at wardrobe well.",
    },
  },
  {
    slug: "shipping",
    title: "Shipping & Delivery",
    eyebrow: "Client Care",
    intro: "How and when your order reaches you.",
    status: "draft",
    sections: [
      {
        paragraphs: [
          "Delivery timelines, charges and the free-shipping threshold will be finalised with our shipping partner before launch.",
          "Made-to-measure pieces are produced after ordering, so they ship later than ready-to-ship pieces. The estimate is shown on each product.",
        ],
      },
    ],
    seo: {
      title: "Shipping & Delivery",
      description: "Delivery information for wardrobe well orders.",
    },
  },
  {
    slug: "returns",
    title: "Returns & Exchanges",
    eyebrow: "Client Care",
    intro: "Our policy for returns, exchanges and refunds.",
    status: "draft",
    sections: [
      {
        paragraphs: [
          "The return window, eligibility and refund timelines will be confirmed before launch.",
          "Made-to-measure pieces are produced for you specifically, so their return terms differ from ready-to-ship pieces.",
        ],
      },
    ],
    seo: {
      title: "Returns & Exchanges",
      description: "Return, exchange and refund policy for wardrobe well.",
    },
  },
  {
    slug: "contact",
    title: "Contact",
    eyebrow: "Client Care",
    intro: "We would love to help with sizing, styling or an order.",
    status: "published",
    sections: [
      {
        paragraphs: [
          "Write to us at the address below and we will reply as soon as we can.",
        ],
      },
    ],
    seo: { title: "Contact", description: "Contact wardrobe well customer care." },
  },
];

export const journalPosts: JournalPost[] = [
  {
    slug: "how-to-choose-a-festive-saree",
    title: "How to choose a festive saree",
    excerpt:
      "Fabric, colour and drape: three decisions that make a saree feel like yours.",
    category: "Style guide",
    readMinutes: 3,
    paragraphs: [
      "Start with the occasion. A daytime puja suits a lighter silk or cotton-silk; an evening celebration can carry heavier zari.",
      "Choose a colour that works with your skin tone and the jewellery you plan to wear. Deep wine, emerald and ivory with gold are reliable festive choices.",
      "Finally, think about the drape. Stiffer silks hold pleats; georgettes flow. Pick the one that matches how you like to move.",
    ],
    seo: {
      title: "How to choose a festive saree",
      description: "Fabric, colour and drape: how to choose a festive saree.",
    },
  },
  {
    slug: "what-is-made-to-measure",
    title: "What “made to measure” really means",
    excerpt:
      "How ordering an outfit stitched to your measurements works, and what to expect.",
    category: "Guide",
    readMinutes: 3,
    paragraphs: [
      "A made-to-measure outfit is produced after you order, using the measurements you share, rather than being pulled from stock.",
      "That means a longer wait than ready-to-ship pieces, and a closer fit. We show the production time on the product page before you buy.",
      "Take your measurements over light clothing and, if unsure, ask our team to review them before production begins.",
    ],
    seo: {
      title: "What made to measure means",
      description: "How made-to-measure ordering works at wardrobe well.",
    },
  },
  {
    slug: "styling-heavy-embroidery",
    title: "Styling heavily embroidered outfits",
    excerpt: "Let the embroidery lead and keep everything else quiet.",
    category: "Style guide",
    readMinutes: 2,
    paragraphs: [
      "When the outfit is the statement, choose simpler jewellery: a single pair of earrings or a delicate necklace.",
      "Keep the dupatta and footwear in a tone that supports the embroidery rather than competing with it.",
    ],
    seo: {
      title: "Styling heavily embroidered outfits",
      description: "Simple rules for styling heavily embroidered Indian outfits.",
    },
  },
];

export const occasions = [
  { label: "Wedding", slug: "wedding" },
  { label: "Haldi", slug: "haldi" },
  { label: "Mehendi", slug: "mehendi" },
  { label: "Festive", slug: "festive" },
] as const;

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getCollection = (slug: string) => collections.find((c) => c.slug === slug);
export const getInfoPage = (slug: string) => infoPages.find((p) => p.slug === slug);
export const getJournalPost = (slug: string) => journalPosts.find((p) => p.slug === slug);
