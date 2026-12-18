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

export const infoPages: InfoPage[] = [
  {
    slug: "about",
    title: "Our Story",
    eyebrow: "The House",
    intro:
      "HOUSE OF D'SEEHRA is an Indian women's ethnic fashion house. Tradition, Reimagined.",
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
        "HOUSE OF D'SEEHRA: an independent Indian women's ethnic fashion house. Tradition, Reimagined.",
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
        "The fabric, embroidery and finishing standards behind every HOUSE OF D'SEEHRA piece.",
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
      description: "How to measure yourself and choose the right HOUSE OF D'SEEHRA size.",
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
      description:
        "Made-to-measure, alterations and special requests at HOUSE OF D'SEEHRA.",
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
      description: "Delivery information for HOUSE OF D'SEEHRA orders.",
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
      description: "Return, exchange and refund policy for HOUSE OF D'SEEHRA.",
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
    seo: { title: "Contact", description: "Contact HOUSE OF D'SEEHRA customer care." },
  },
  {
    slug: "faq",
    title: "Frequently asked questions",
    eyebrow: "Client Care",
    intro: "Quick answers on sizing, orders, delivery and care.",
    status: "published",
    sections: [
      {
        heading: "Sizing and fit",
        paragraphs: [
          "Every product page lists the fit. Use the size guide to match your measurements, and if you are between sizes, choose the larger one: we can advise on alterations.",
          "Selected lehengas and bridal pieces can be made to your measurements. Look for the Made to order label.",
        ],
      },
      {
        heading: "Orders and payment",
        paragraphs: [
          "You can pay online by UPI, card or netbanking. Cash on delivery is available on eligible orders up to the limit shown at checkout.",
          "You can cancel an order from your account until it ships. Paid orders are refunded to the original payment method.",
        ],
      },
      {
        heading: "Delivery and returns",
        paragraphs: [
          "Delivery across India is complimentary on orders above ₹2,999. See Shipping & Delivery for timelines.",
          "Eligible items can be returned within 7 days of delivery. See Returns & Exchanges for what qualifies.",
        ],
      },
      {
        heading: "Fabric care",
        paragraphs: [
          "Silks, velvets, nets and organza: dry clean only. Cottons and linen blends: gentle hand wash in cold water and dry in shade. Each product page lists its care instructions.",
        ],
      },
    ],
    seo: {
      title: "FAQs",
      description:
        "Answers on sizing, orders, payment, delivery, returns and fabric care at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    eyebrow: "Legal",
    intro: "How we collect, use and protect your personal information.",
    status: "draft",
    sections: [
      {
        heading: "Who we are",
        paragraphs: [
          "This policy explains how HOUSE OF D'SEEHRA (“we”, “us”) collects and uses personal data when you visit our website, create an account, place an order or contact us. We are the data fiduciary for the data described here. Contact us at care@houseofdseehra.in for any privacy question.",
        ],
      },
      {
        heading: "What we collect",
        paragraphs: ["We collect only what we need to serve you:"],
        bullets: [
          "Account details: name, email address, phone number and password (stored only as a one-way hash).",
          "Order details: delivery and billing addresses, items bought, order and payment status, returns and refunds.",
          "Fit details you choose to save, such as body measurements for made-to-measure pieces.",
          "Messages you send us, including support requests and styling questions.",
          "Technical data: device and browser type, pages viewed and approximate location, collected through cookies if you accept analytics.",
        ],
      },
      {
        heading: "Payments",
        paragraphs: [
          "Card, UPI and netbanking details are entered with our payment provider (Razorpay) and are never stored on our servers. We receive only the payment status and a reference number.",
        ],
      },
      {
        heading: "How we use your data",
        paragraphs: ["We use your data to:"],
        bullets: [
          "Process, deliver, track and support your orders, returns and refunds.",
          "Verify your account and keep it secure, including detecting fraud and misuse.",
          "Send order updates by email, SMS or WhatsApp.",
          "Send our newsletter and offers, only if you subscribe. Each message has an unsubscribe link.",
          "Understand and improve the site, using analytics only with your consent.",
          "Meet our legal duties, such as tax and invoicing records.",
        ],
      },
      {
        heading: "Who we share it with",
        paragraphs: [
          "We do not sell your personal data. We share it only with service providers who help us run the store, under obligations to protect it: payment processing, courier and logistics partners, email and messaging services, image and cloud hosting, analytics (with your consent), and, where you use the styling assistant, an AI service that receives your question and the products shown. We may also disclose data where required by law or to protect our rights.",
        ],
      },
      {
        heading: "Cookies",
        paragraphs: [
          "We use essential cookies to keep you signed in and remember your bag. Analytics cookies are set only after you accept them in the cookie banner, and you can change your choice at any time by clearing site data.",
        ],
      },
      {
        heading: "How long we keep it",
        paragraphs: [
          "We keep account and order data while your account is active and for as long as the law requires us to retain tax and transaction records. Newsletter data is kept until you unsubscribe. When data is no longer needed we delete or anonymise it.",
        ],
      },
      {
        heading: "Security",
        paragraphs: [
          "We protect your data with encrypted connections, hashed passwords, optional two-factor sign-in, access controls and rate limiting. No system is perfectly secure; if a breach affecting your data occurs we will notify you and the authorities as the law requires.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "Under applicable Indian law, including the Digital Personal Data Protection Act, 2023, you may:",
        ],
        bullets: [
          "Ask what personal data we hold about you and how it is used.",
          "Ask us to correct or complete inaccurate data.",
          "Ask us to delete your data, subject to records we must keep by law. You can also request account deletion from your account page.",
          "Withdraw consent to marketing at any time.",
          "Nominate someone to exercise these rights on your behalf, and make a complaint to us or to the Data Protection Board of India.",
        ],
      },
      {
        heading: "Children",
        paragraphs: [
          "Our store is intended for adults. We do not knowingly collect data from children under 18 without a parent or guardian’s consent.",
        ],
      },
      {
        heading: "Changes and contact",
        paragraphs: [
          "We may update this policy and will change the date on this page when we do. Write to care@houseofdseehra.in for questions or to exercise your rights; we aim to reply within 7 working days.",
        ],
      },
    ],
    seo: {
      title: "Privacy policy",
      description:
        "How HOUSE OF D'SEEHRA collects, uses and protects your personal information.",
    },
  },
  {
    slug: "terms",
    title: "Terms & conditions",
    eyebrow: "Legal",
    intro: "The terms that apply when you shop with HOUSE OF D'SEEHRA.",
    status: "draft",
    sections: [
      {
        heading: "About these terms",
        paragraphs: [
          "These terms apply when you use this website and buy from HOUSE OF D'SEEHRA (“we”, “us”). By placing an order you agree to them. If you do not agree, please do not use the site.",
        ],
      },
      {
        heading: "Your account",
        paragraphs: [
          "You must be at least 18 to create an account and buy. Give accurate details, keep your password private and tell us at once if you suspect misuse. You are responsible for activity on your account. We may suspend accounts used for fraud or abuse.",
        ],
      },
      {
        heading: "Products and descriptions",
        paragraphs: [
          "We take care to show colours, fabrics and embroidery accurately, but screens differ and handcrafted pieces vary slightly. Slight variations in weave, dye lots and handwork are natural and are not defects. Please use the size guide and product details before ordering.",
        ],
      },
      {
        heading: "Prices and payment",
        paragraphs: [
          "Prices are in Indian rupees and include GST unless stated. Shipping and any cash-on-delivery fee are shown at checkout before you pay. We may correct pricing errors and will tell you before the order is processed, giving you the option to cancel for a full refund. Online payments are handled by our payment provider; we never see your card or UPI details.",
        ],
      },
      {
        heading: "Orders and cancellation",
        paragraphs: [
          "An order is confirmed when payment is received or, for cash on delivery, when you verify it. We may decline or cancel an order if stock is unavailable, payment fails or we suspect fraud, and will refund any amount paid. You can cancel from your account before the order ships.",
        ],
      },
      {
        heading: "Made-to-order pieces",
        paragraphs: [
          "Made-to-measure items are cut for you using the measurements you provide, with a lead time shown on the product page. Because they are made specifically for you, they can be cancelled only before production starts and are not returnable except for defects or errors on our part.",
        ],
      },
      {
        heading: "Delivery",
        paragraphs: [
          "Delivery timelines are estimates and depend on your pincode and the courier. Risk in the goods passes to you on delivery. See Shipping & Delivery for details. Please inspect the parcel on receipt and tell us promptly about any damage.",
        ],
      },
      {
        heading: "Returns, exchanges and refunds",
        paragraphs: [
          "Eligible items can be returned or exchanged within the period set out on our Returns & Exchanges page, unworn, unwashed and with tags. Refunds go to the original payment method (or by bank transfer for cash-on-delivery orders) once we have received and checked the item.",
        ],
      },
      {
        heading: "Coupons and offers",
        paragraphs: [
          "Coupons and offers are valid for the stated period, cannot be combined unless stated, have no cash value and may be withdrawn if misused.",
        ],
      },
      {
        heading: "Intellectual property",
        paragraphs: [
          "All designs, images, text, logos and illustrations on this site belong to us or our licensors. You may not copy, reproduce or use them commercially without our written permission.",
        ],
      },
      {
        heading: "Acceptable use",
        paragraphs: [
          "Do not misuse the site: no attempts to gain unauthorised access, interfere with its operation, scrape it at scale, or submit unlawful, false or abusive content.",
        ],
      },
      {
        heading: "Liability",
        paragraphs: [
          "To the extent the law allows, we are not liable for indirect or consequential loss arising from use of the site, and our total liability for any order is limited to the amount you paid for it. Nothing in these terms limits rights you have under the Consumer Protection Act, 2019 or any other law that cannot be excluded.",
        ],
      },
      {
        heading: "Governing law and disputes",
        paragraphs: [
          "These terms are governed by the laws of India. Courts at Jaipur, Rajasthan have jurisdiction, without affecting your right to approach a consumer commission available to you. If you have a complaint, write to care@houseofdseehra.in first: our grievance officer will acknowledge it within 48 hours and aim to resolve it within one month.",
        ],
      },
      {
        heading: "Changes",
        paragraphs: [
          "We may update these terms; the version on this page when you order applies to that order.",
        ],
      },
    ],
    seo: {
      title: "Terms & conditions",
      description: "The terms that apply when you shop with HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "fabric-guide",
    title: "Fabric Guide",
    eyebrow: "Client Care",
    intro: "Understand our silks, cottons, organzas and care standards.",
    status: "published",
    sections: [
      {
        heading: "Natural & handloom weaves",
        paragraphs: [
          "Pure Banarasi silk, Chanderi and raw silk have subtle slubs that mark authentic handloom weaving.",
        ],
        bullets: [
          "Katan & Banarasi silk: dry clean only, store wrapped in muslin",
          "Georgette & Organza: steam gently on low heat, dry clean recommended",
          "Mulmul & Chikankari cotton: gentle cold hand wash, dry in shade",
        ],
      },
    ],
    seo: {
      title: "Fabric Guide",
      description:
        "Guide to silks, Chanderi, georgette and garment care at HOUSE OF D'SEEHRA.",
    },
  },
  {
    slug: "refunds",
    title: "Refund Policy",
    eyebrow: "Client Care",
    intro: "How refunds are processed for online and Cash on Delivery orders.",
    status: "draft",
    sections: [
      {
        heading: "Refund timelines",
        paragraphs: [
          "Online payments are refunded to the original UPI, card or bank account within 5–7 working days after quality inspection.",
          "Cash on Delivery refunds are transferred via bank/UPI payout once your return is received and inspected.",
        ],
      },
    ],
    seo: {
      title: "Refund Policy",
      description:
        "Refund eligibility and processing timelines for HOUSE OF D'SEEHRA orders.",
    },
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
      description: "How made-to-measure ordering works at HOUSE OF D'SEEHRA.",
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
  { label: "Wedding Guest", slug: "wedding-guest" },
  { label: "Festive Celebrations", slug: "festive" },
  { label: "Everyday Elegance", slug: "everyday" },
  { label: "Party Wear", slug: "party" },
  { label: "Wedding Collection", slug: "wedding" },
] as const;

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getCollection = (slug: string) => collections.find((c) => c.slug === slug);
export const getInfoPage = (slug: string) => infoPages.find((p) => p.slug === slug);
export const getJournalPost = (slug: string) => journalPosts.find((p) => p.slug === slug);
