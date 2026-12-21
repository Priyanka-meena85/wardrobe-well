/**
 * Public, non-secret brand and navigation configuration.
 * Navigation will move to the CMS module (Milestone 2); until then it lives here
 * so header, footer and mobile nav share one definition.
 */
export const siteConfig = {
  name: "HOUSE OF D'SEEHRA",
  tagline: "Tradition, Reimagined.",
  description:
    "HOUSE OF D'SEEHRA is an Indian women's ethnic wear label: suit sets, co-ord sets, kurtis, festive and fusion wear, crafted with heritage techniques.",
  locale: "en_IN",
  currency: "INR",
  supportEmail: "care@houseofdseehra.in",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "919800000000",
  announcement: "Complimentary shipping across India on orders above ₹2,999",
  /** Rotating announcement bar messages. Keep offers factual: update when a real offer ends. */
  announcements: [
    "Complimentary shipping across India on orders above ₹2,999",
    "New: The Festive Edit has just arrived",
    "Use code WELCOME10 for 10% off your first order",
  ],
} as const;

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: "New Arrivals", href: "/shop?flag=new&sort=newest" },
  { label: "3-Piece Sets", href: "/category/3-piece-suit-sets" },
  { label: "Co-ord Sets", href: "/category/ethnic-coord-sets" },
  { label: "Kurtis", href: "/category/kurtis-tunics" },
  { label: "Festive Wear", href: "/category/festive-occasion-wear" },
  { label: "Sale", href: "/shop?onSale=1" },
];

/** All shop categories, one source of truth for the footer and the mobile menu drawer. */
export const shopCategories: NavItem[] = [
  { label: "New Arrivals", href: "/shop?flag=new&sort=newest" },
  { label: "3-Piece Suit Sets", href: "/category/3-piece-suit-sets" },
  { label: "2-Piece Suit Sets", href: "/category/2-piece-suit-sets" },
  { label: "Ethnic Co-ord Sets", href: "/category/ethnic-coord-sets" },
  { label: "Kurtis & Tunics", href: "/category/kurtis-tunics" },
  { label: "Bottom Wear", href: "/category/bottom-wear" },
  { label: "Festive & Occasion Wear", href: "/category/festive-occasion-wear" },
  { label: "Fusion Ethnic Wear", href: "/category/fusion-ethnic-wear" },
  { label: "Dupattas", href: "/category/dupattas" },
  { label: "Sale", href: "/shop?onSale=1" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Shop",
    items: shopCategories,
  },
  {
    title: "Client Care",
    items: [
      { label: "My Account", href: "/account" },
      { label: "Shipping & Delivery", href: "/pages/shipping" },
      { label: "Returns & Exchanges", href: "/pages/returns" },
      { label: "Size Guide", href: "/pages/size-guide" },
      { label: "FAQs", href: "/pages/faq" },
    ],
  },
  {
    title: "The House",
    items: [
      { label: "Our Story", href: "/pages/about" },
      { label: "Craftsmanship", href: "/pages/craft" },
      { label: "Journal", href: "/journal" },
      { label: "Contact Us", href: "/pages/contact" },
      { label: "Privacy Policy", href: "/pages/privacy" },
      { label: "Terms & Conditions", href: "/pages/terms" },
      { label: "Cookie Policy", href: "/pages/cookie-policy" },
      { label: "Refund Policy", href: "/pages/refunds" },
    ],
  },
];

/**
 * Social profiles. Add the real URLs when the accounts exist; only configured ones are shown.
 * (Left empty on purpose: linking to guessed handles would send customers to someone else's page.)
 */
export const socialLinks: { label: string; href: string }[] = [
  // { label: "Instagram", href: "https://www.instagram.com/yourhandle" },
];

export const megaMenu: { title: string; items: NavItem[] }[] = [
  {
    title: "Shop",
    items: [
      { label: "2-Piece Suit Sets", href: "/category/2-piece-suit-sets" },
      { label: "Fusion Ethnic Wear", href: "/category/fusion-ethnic-wear" },
      { label: "Bottom Wear", href: "/category/bottom-wear" },
      { label: "Dupattas", href: "/category/dupattas" },
    ],
  },
  {
    title: "Occasion",
    items: [
      { label: "Wedding Guest", href: "/shop?occasion=wedding-guest" },
      { label: "Festive Celebrations", href: "/shop?occasion=festive" },
      { label: "Everyday Elegance", href: "/shop?occasion=everyday" },
      { label: "Party Wear", href: "/shop?occasion=party" },
      { label: "Wedding Collection", href: "/shop?occasion=wedding" },
    ],
  },
  {
    title: "Collections",
    items: [
      { label: "The Festive Edit", href: "/collections/festive" },
      { label: "Summer Collection", href: "/collections/summer" },
      { label: "Office Wear Collection", href: "/collections/office-wear" },
      { label: "Premium Collection", href: "/collections/premium" },
      { label: "Best Sellers", href: "/shop?flag=bestseller" },
      { label: "Under ₹999", href: "/shop?maxPrice=999" },
    ],
  },
  {
    title: "Services",
    items: [
      { label: "AI Fashion Stylist", href: "/stylist" },
      { label: "Virtual Try-On", href: "/try-on" },
      { label: "Offers & Sale", href: "/shop?onSale=1" },
      { label: "Size Guide", href: "/pages/size-guide" },
      { label: "Fabric Guide", href: "/pages/fabric-guide" },
      { label: "Customisation", href: "/pages/customisation" },
    ],
  },
];
