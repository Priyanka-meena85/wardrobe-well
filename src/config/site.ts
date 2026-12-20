/**
 * Public, non-secret brand and navigation configuration.
 * Navigation will move to the CMS module (Milestone 2); until then it lives here
 * so header, footer and mobile nav share one definition.
 */
export const siteConfig = {
  name: "HOUSE OF D'SEEHRA",
  tagline: "Tradition, Reimagined.",
  description:
    "HOUSE OF D'SEEHRA is an Indian women's ethnic fashion house: sarees, lehengas, Anarkalis and made-to-measure occasionwear, crafted with heritage techniques.",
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
  { label: "Sarees", href: "/category/sarees" },
  { label: "Suits & Sets", href: "/category/kurta-sets" },
  { label: "Lehengas", href: "/category/lehengas" },
  { label: "Indo-Western", href: "/category/indo-western" },
  { label: "Festive Collection", href: "/category/festive-wear" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Shop",
    items: [
      { label: "New Arrivals", href: "/shop?flag=new&sort=newest" },
      { label: "Sarees", href: "/category/sarees" },
      { label: "Kurta Sets", href: "/category/kurta-sets" },
      { label: "Anarkali Suits", href: "/category/anarkalis" },
      { label: "Lehengas", href: "/category/lehengas" },
      { label: "Co-ord Sets", href: "/category/co-ord-sets" },
      { label: "Salwar Suits", href: "/category/salwar-suits" },
      { label: "Dupattas", href: "/category/dupattas" },
    ],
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
      { label: "Heritage Weaves", href: "/collections/heritage-weaves" },
      { label: "Made to Measure", href: "/collections/made-to-measure" },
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
