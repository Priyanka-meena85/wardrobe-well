/**
 * Public, non-secret brand and navigation configuration.
 * Navigation will move to the CMS module (Milestone 2); until then it lives here
 * so header, footer and mobile nav share one definition.
 */
export const siteConfig = {
  name: "wardrobe well",
  tagline: "Tradition, Reimagined.",
  description:
    "wardrobe well is an Indian women's ethnic fashion house: sarees, lehengas, Anarkalis and made-to-measure occasionwear, crafted with heritage techniques.",
  locale: "en_IN",
  currency: "INR",
  supportEmail: "care@wardrobewell.in",
  announcement: "Complimentary shipping across India on orders above ₹2,999",
} as const;

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: "New In", href: "/shop?sort=newest" },
  { label: "Sarees", href: "/category/sarees" },
  { label: "Lehengas", href: "/category/lehengas" },
  { label: "Anarkalis", href: "/category/anarkalis" },
  { label: "Kurta Sets", href: "/category/kurta-sets" },
  { label: "Made to Measure", href: "/collections/made-to-measure" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Shop",
    items: [
      { label: "New In", href: "/shop?sort=newest" },
      { label: "Sarees", href: "/category/sarees" },
      { label: "Lehengas", href: "/category/lehengas" },
      { label: "Anarkalis", href: "/category/anarkalis" },
    ],
  },
  {
    title: "Client Care",
    items: [
      { label: "My Account", href: "/account" },
      { label: "Shipping & Delivery", href: "/pages/shipping" },
      { label: "Returns & Exchanges", href: "/pages/returns" },
      { label: "Size Guide", href: "/pages/size-guide" },
    ],
  },
  {
    title: "The House",
    items: [
      { label: "Our Story", href: "/pages/about" },
      { label: "Craftsmanship", href: "/pages/craft" },
      { label: "Journal", href: "/journal" },
      { label: "Contact", href: "/pages/contact" },
    ],
  },
];

export const megaMenu: { title: string; items: NavItem[] }[] = [
  {
    title: "Occasion",
    items: [
      { label: "Wedding", href: "/shop?occasion=wedding" },
      { label: "Haldi", href: "/shop?occasion=haldi" },
      { label: "Mehendi", href: "/shop?occasion=mehendi" },
      { label: "Festive", href: "/shop?occasion=festive" },
    ],
  },
  {
    title: "Collections",
    items: [
      { label: "The Festive Edit", href: "/collections/festive" },
      { label: "Heritage Weaves", href: "/collections/heritage-weaves" },
      { label: "Made to Measure", href: "/collections/made-to-measure" },
    ],
  },
  {
    title: "Services",
    items: [
      { label: "Personal Styling", href: "/stylist" },
      { label: "Size Guide", href: "/pages/size-guide" },
      { label: "Customisation", href: "/pages/customisation" },
    ],
  },
];
