// // Helper to generate product variants with prices
// const createVariants = (slug, variants) =>
//   variants.map(([dosage, price, compareAt]) => ({
//     id: `${slug}-${dosage.toLowerCase()}`,
//     label: dosage,
//     price,
//     compareAt,
//     inStock: true,
//   }));

// export const products = [
//   // {
//   //   id: "1",
//   //   slug: "pp-1-cag",
//   //   name: "PP-1 Cag",
//   //   category: "Research Peptides",
//   //   description:
//   //     "PP-1 Cag research peptide supplied for controlled laboratory investigation and scientific analysis.",
//   //   image: "/products/pp-1cag.webp",
//   //   badge: "Featured",
//   //   variants: createVariants("pp-1-cag", [
//   //     ["5mg", 49, 65],
//   //     ["10mg", 79, 99],
//   //   ]),
//   //   defaultVariant: 0,
//   // },

// ];

// export const getProductBySlug = (slug) =>
//   products.find((product) => product.slug === slug);

// export const getFeaturedProducts = () =>
//   products.filter((product) => product.badge === "Featured");

// All prices are estimated demo prices in USD.
// Replace them with approved prices before launching.

const createVariants = (slug, variants) =>
  variants.map(([dosage, price, compareAt]) => ({
    id: `${slug}-${dosage
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}`,
    label: dosage,
    price,
    compareAt,
    inStock: true,
  }));

const catalog = [
  {
    slug: "5-amino-1mq",
    name: "5-Amino-1MQ",
    form: "lyophilized",
    description: "5-amino-1mq is a research-use-only peptide designed for laboratory applications. This compound demonstrates potential in targeted biological studies but is strictly not intended for human consumption or therapeutic use.",
    image: "/products/5-amino-1mq-10mg.png",
    liveSlug: "5-amino-1mq-10mg",
    variants: [
      ["10mg", 52.99, null],
      ["50mg", 105.99, null],
    ],
  },
  {
    slug: "aod-9604",
    name: "AOD-9604",
    form: "lyophilized",
    description: "AOD-9604 is a research-use-only peptide designed for laboratory and academic investigation. This compound is a small-molecule modulator with potential structural and functional applications in biological research.",
    image: "/products/aod-9604-5mg.png",
    liveSlug: "aod-9604",
    variants: [
      ["5mg", 49.99, null],
      ["10mg", 69.99, null],
    ],
  },
  {
    slug: "acetic-acid",
    name: "Acetic Acid",
    category: "Research Supplies",
    form: "lyophilized",
    description: "Acetic Acid is primarily employed in laboratory-based research involving solution preparation, pH adjustment, acid-base reactions, and analytical testing.",
    image: "/products/acetic-acid-10ml.png",
    liveSlug: "acetic-acid-10ml",
    variants: [["10ml", 14.99, null]],
  },
  {
    slug: "adamax",
    name: "Adamax",
    image: "/products/adamax-10mg.png",
    variants: [["10mg", 54.99, 69.99]],
  },
  {
    slug: "alprostadil",
    name: "Alprostadil",
    image: "/products/alprostadil-20mg.png",
    variants: [["20mg", 49.99, 64.99]],
  },
  {
    slug: "b-12",
    name: "B-12",
    image: "/products/b-12-10mg.png",
    variants: [["10mg", 29.99, 39.99]],
  },
  {
    slug: "bpc-157-tb-500",
    name: "BPC-157 + TB-500",
    image: "/products/bpc-157-tb-500-10mg-5mg-5mg.png",
    variants: [
      ["10mg (5mg + 5mg)", 79.99, 104.99],
      ["20mg (10mg + 10mg)", 119.99, 154.99],
    ],
  },
  {
    slug: "bpc-157",
    name: "BPC-157",
    image: "/products/bpc-157-10mg.png",
    variants: [["10mg", 54.99, 69.99]],
  },
  {
    slug: "bw-h",
    name: "BW-eBAC",
    category: "Research Supplies",
    description: "BW-eBAC is a research-use-only peptide designed for laboratory and academic applications in biochemical and pharmacological studies.",
    image: "/products/bw-h-30ml.png",
    liveSlug: "bw-h-30ml",
    variants: [["30ml", 25.99, null]],
  },
  {
    slug: "bac-water",
    name: "Bac Water",
    category: "Research Supplies",
    description: "BW is a research-use-only peptide designed for laboratory exploration. It is a potential scaffold for targeted biochemical studies.",
    image: "/products/bac-water-3ml.png",
    liveSlug: "bw",
    variants: [
      ["3ml", 8.99, null],
      ["10ml", 14.99, null],
    ],
  },
  {
    slug: "bacteriostatic-water",
    name: "Bacteriostatic Water",
    category: "Research Supplies",
    image: "/products/bacteriostatic-water-standard.png",
    variants: [["Standard", 14.99, 19.99]],
  },
  {
    slug: "cjc-1295-no-dac-ipamorelin",
    name: "CJC-1295 No DAC + Ipamorelin",
    image: "/products/cjc-1295-no-dac-ipamorelin-5mg-5mg.png",
    variants: [["5mg + 5mg", 79.99, 104.99]],
  },
  {
    slug: "cagrilintide",
    name: "Cagrilintide",
    image: "/products/cagrilintide-10mg.png",
    variants: [["10mg", 69.99, 89.99]],
  },
  {
    slug: "dsip",
    name: "DSIP",
    form: "lyophilized",
    description: "DSIP is primarily employed in laboratory-based research involving peptide characterization, biochemical analysis, molecular interactions, and cellular research.",
    image: "/products/dsip-10mg.png",
    liveSlug: "dsip",
    variants: [["10mg", 49.99, null]],
  },
  {
    slug: "epithalon",
    name: "Epithalon",
    form: "lyophilized",
    description: "Epithalon is primarily employed in laboratory-based research involving peptide characterization, biochemical analysis, molecular interactions, and cellular research.",
    image: "/products/epithalon-50mg.png",
    liveSlug: "epithalon-50mg",
    variants: [["50mg", 110.99, null]],
  },
  {
    slug: "ghk-cu",
    name: "GHK-CU",
    image: "/products/ghk-cu-50mg.png",
    variants: [
      ["50mg", 49.99, 64.99],
      ["100mg", 74.99, 99.99],
    ],
  },
  {
    slug: "glow",
    name: "GLOW",
    form: "lyophilized",
    description: "A peptide blend combining BPC-157, GHK-Cu, and TB-500 in a 70mg formulation designed for laboratory and research use.",
    image: "/products/glow-70mg.png",
    liveSlug: "bpc-157-10mg-ghk-cu-50mg-tb-500",
    variants: [["70mg", 89.99, null]],
  },
  {
    slug: "glutathione",
    name: "Glutathione",
    form: "lyophilized",
    description: "Glutathione is a high-purity research-use-only peptide designed for laboratory applications. Derived from natural sources, it provides a controlled formulation for biochemical studies.",
    image: "/products/glutathione-1500mg.png",
    liveSlug: "glow-10ml",
    variants: [["1500mg", 72.99, null]],
  },
  {
    slug: "igf-1lr3",
    name: "IGF-1 LR3",
    form: "lyophilized",
    description: "IGF-1 LR3 is primarily employed in preclinical and laboratory-based studies investigating cellular physiology, growth-factor signaling pathways, and metabolic response mechanisms.",
    image: "/products/igf-1lr3-0-1mg.png",
    liveSlug: "igf-lr3-1mg",
    variants: [["1mg", 95.99, null]],
  },
  {
    slug: "ipamorelin",
    name: "Ipamorelin",
    image: "/products/ipamorelin-10mg.png",
    variants: [["10mg", 54.99, 69.99]],
  },
  {
    slug: "klow",
    name: "KLOW",
    image: "/products/klow-80mg.png",
    variants: [["80mg", 99.99, 129.99]],
  },
  {
    slug: "kpv",
    name: "KPV",
    image: "/products/kpv-standard.png",
    variants: [["Standard", 49.99, 64.99]],
  },
  {
    slug: "kisspeptin",
    name: "Kisspeptin",
    form: "lyophilized",
    description: "Kisspeptin is primarily employed in preclinical and laboratory-based studies investigating neuroendocrine physiology, hormonal signaling pathways, and reproductive response mechanisms.",
    image: "/products/kisspeptin-10mg.png",
    liveSlug: "kisspeptin-10mg",
    variants: [["10mg", 49.99, null]],
  },
  {
    slug: "mots-c",
    name: "MOTS-c",
    image: "/products/mots-c-10mg.png",
    variants: [
      ["10mg", 49.99, 64.99],
      ["40mg", 114.99, 149.99],
    ],
  },
  {
    slug: "mt-11",
    name: "MT-11",
    image: "/products/mt-11-10ml.png",
    variants: [["10ml", 39.99, 54.99]],
  },
  {
    slug: "mt-2",
    name: "MT-2",
    form: "lyophilized",
    description: "MT-2 is a research-use-only peptide under investigation for its potential role in laboratory studies. This 10 mg formulation is designed for academic and scientific research applications only. For research use only.",
    image: "/products/mt-2-10mg.png",
    liveSlug: "mt-2-10mg",
    variants: [["10mg", 49.99, null]],
  },
  {
    slug: "na-semax-amidate",
    name: "NA-SEMAX Amidate",
    form: "sprays",
    image: "/products/na-semax-amidate-10mg.png",
    liveSlug: "na-semax-amidate-10ml",
    variants: [["10mg", 79.99, null]],
  },
  {
    slug: "nad-plus",
    name: "NAD+",
    image: "/products/nad-plus-500mg.png",
    variants: [
      ["500mg", 59.99, 79.99],
      ["1000mg", 89.99, 114.99],
    ],
  },
  {
    slug: "pt-141",
    name: "PT-141",
    form: "lyophilized",
    description: "PT-141 is primarily employed in preclinical and laboratory-based studies investigating neurological physiology, melanocortin signaling pathways, and central response mechanisms.",
    image: "/products/pt-141-10mg.png",
    liveSlug: "pt-141",
    variants: [["10mg", 55.99, null]],
  },
  {
    slug: "ss-31",
    name: "SS-31",
    form: "lyophilized",
    description: "SS-31 is a potent pentapeptide under investigation for its potential biochemical effects in research settings.",
    image: "/products/ss-31-10mg.png",
    liveSlug: "ss-31",
    variants: [
      ["10mg", 49.99, null],
      ["50mg", 139.99, null],
    ],
  },
  {
    slug: "selank",
    name: "Selank",
    image: "/products/selank-10mg.png",
    variants: [["10mg", 44.99, 59.99]],
  },
  {
    slug: "semax",
    name: "Semax",
    image: "/products/semax-10mg.png",
    variants: [["10mg", 49.99, 64.99]],
  },
  {
    slug: "semax-selank",
    name: "Semax + Selank",
    form: "lyophilized",
    description: "Semax 5MG / Selank 5MG is primarily employed in preclinical and laboratory-based studies investigating neurological signaling, neuropeptide activity, and neurochemical response mechanisms.",
    image: "/products/semax-selank-5mg-5mg.png",
    liveSlug: "semax-5mg-selank-5mg",
    variants: [["5mg + 5mg", 65.99, null]],
  },
  {
    slug: "sermorelin-acetate",
    name: "Sermorelin Acetate",
    form: "lyophilized",
    description: "Sermorelin Acetate is primarily employed in laboratory-based research involving peptide characterization, biochemical analysis, molecular interactions, and cellular research.",
    image: "/products/sermorelin-acetate-10mg.png",
    liveSlug: "sermolin-acetate",
    variants: [["10mg", 62.99, null]],
  },
  {
    slug: "sleep-rem-15",
    name: "Sleep REM",
    form: "sprays",
    image: "/products/sleep-rem-15-standard.png",
    liveSlug: "sleep-rem",
    variants: [["Standard", 79.99, null]],
  },
  {
    slug: "snap-8-ghk-serum",
    name: "Snap-8 + GHK Serum",
    form: "complex-elixirs",
    image: "/products/snap-8-ghk-serum-standard.png",
    liveSlug: "snap-8-ghk-serum",
    variants: [["Standard", 49.99, null]],
  },
  {
    slug: "tb-500",
    name: "TB-500",
    form: "lyophilized",
    description: "TB-500 (Thymosin B4 Acetate) 10MG is a research-use-only peptide derived from bovine thymus, containing thymosin B4 in its acetate form.",
    image: "/products/tb-500-10mg.png",
    liveSlug: "tb-500-thymosin-b4-acetate-10mg",
    variants: [["10mg", 50.99, null]],
  },
  {
    slug: "tesamorelin",
    name: "Tesamorelin",
    image: "/products/tesamorelin-10mg.png",
    variants: [
      ["10mg", 79.99, 104.99],
      ["20mg", 119.99, 154.99],
    ],
  },
  {
    slug: "thymosin-alpha-1",
    name: "Thymosin Alpha-1",
    form: "lyophilized",
    description: "Thymosin alpha-1 (10MG) is a research-use-only peptide under investigation for its potential biological properties in controlled laboratory settings.",
    image: "/products/thymosin-alpha-1-10mg.png",
    liveSlug: "thymosin-alpha-1-10mg",
    variants: [["10mg", 59.99, null]],
  },
  {
    slug: "vls-1sm",
    name: "VLS-1SM",
    image: "/products/vls-1sm-5mg.png",
    variants: [
      ["5mg", 49.99, 64.99],
      ["10mg", 74.99, 99.99],
    ],
  },
  {
    slug: "vls-2trz",
    name: "VLS-2TRZ",
    image: "/products/vls-2trz-10mg.png",
    variants: [
      ["10mg", 69.99, 89.99],
      ["15mg", 89.99, 114.99],
      ["20mg", 104.99, 134.99],
      ["30mg", 134.99, 174.99],
      ["60mg", 209.99, 269.99],
    ],
  },
  {
    slug: "vls-3rt",
    name: "VLS-3RT",
    image: "/products/vls-3rt-10mg.png",
    variants: [
      ["10mg", 79.99, 104.99],
      ["20mg", 119.99, 154.99],
      ["30mg", 154.99, 199.99],
      ["60mg", 239.99, 304.99],
    ],
  },
  {
    slug: "vls-3rt-eloralintide",
    name: "VLS-3RT + Eloralintide",
    form: "lyophilized",
    image: "/products/vls-3rt-eloralintide-10mg-2-5mg.png",
    liveSlug: "vls-3rt-elora",
    variants: [["10mg + 2.5mg", 119.99, null]],
  },
  {
    slug: "pt-141-spray",
    name: "PT-141 Spray",
    form: "sprays",
    image: "/products/imgi_12_PT-141-10ML-1.png",
    liveSlug: "pt-141-10ml",
    variants: [["10ml", 69.99, null]],
  },
  {
    slug: "mt-2-spray",
    name: "MT-2 Spray",
    form: "sprays",
    image: "/products/imgi_4_MT-2-10ML-2-300x300.png",
    liveSlug: "mt-2-10ml",
    variants: [["10ml", 69.99, null]],
  },
];

// The four shop categories the client uses. Each product opts in with a
// `form` field (one of these slugs). Products without one appear under All only.
export const PRODUCT_FORMS = [
  { slug: "lyophilized", label: "Lyophilized" },
  { slug: "complex-elixirs", label: "Complex / Elixirs" },
  { slug: "sprays", label: "Sprays" },
];

export const products = catalog.map((product, index) => ({
  id: String(index + 1),
  slug: product.slug,
  name: product.name,
  category: product.category || "Research Compounds",
  form: product.form || null,
  description:
    product.description ||
    `${product.name} supplied for laboratory research and analytical use only.`,
  liveSlug: product.liveSlug || null,
  image: product.image,
  badge: product.badge || null,
  variants: createVariants(product.slug, product.variants),
  defaultVariant: 0,
}));

export const getProductBySlug = (slug) =>
  products.find((product) => product.slug === slug);

export const getFeaturedProducts = () =>
  products.filter((product) => product.badge === "Featured");
