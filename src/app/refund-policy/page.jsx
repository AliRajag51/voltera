import { pageSeo } from "@/lib/wp/seo";
import LegalPage from "@/components/LegalPage";

export const generateMetadata = pageSeo("refund-returns", "/refund-policy", {
  title: "Refund & Return Policy | Voltera Sciences",
  description:
    "This Refund & Return Policy governs returns, replacements, store credit and refunds for orders placed on volterasciences.com. It operates alongside our Terms & Conditions and, where shipping is involved, our Shipping Policy.",
});

const sections = [
  {
    title: "01. All Sales Are Final, With Stated Exceptions",
    paragraphs: [
      "This Refund & Return Policy governs returns, replacements, store credit and refunds for orders placed on volterasciences.com. It operates alongside our Terms & Conditions and, where shipping is involved, our Shipping Policy.",
      "IMPORTANT",
      "ALL SALES ARE FINAL. Because of the nature, integrity and chain of custody requirements of research materials, all sales are final except as expressly provided in this policy or as required by law.",
      "Once a product leaves our facility, we cannot verify how it was transported, stored, opened, handled or prepared. For that reason, returns are limited to the circumstances described in section 02.",
      "All products are sold for research use only. Nothing in this policy waives any right that applicable consumer law makes non-waivable.",
    ],
  },
  {
    title: "02. What May Be Eligible",
    paragraphs: [
      "A replacement, store credit or refund may be considered for:",
    ],
    items: [
      "Fulfillment errors: an incorrect item, incorrect strength or missing item, verified against our packing records",
      "Damage in transit, reported within 48 hours of delivery with photos",
      "Packages lost in transit, confirmed by the carrier, when shipping protection was purchased at checkout",
      "Ordering errors: the wrong product, strength or quantity, if the item is unopened and reported within 48 hours of delivery. Eligible for store credit or exchange only. Return shipping is the customer's responsibility.",
    ],
  },
  {
    title: "03. Eligibility Requirements",
    items: [
      "Issues must be reported within 48 hours of delivery. Lost package claims follow the timeline in section 05.",
      "Items being returned must be unopened, unused and in original condition, in their original packaging with intact security seals.",
    ],
    afterItems: [
      "For items damaged in transit, photo documentation submitted within 48 hours replaces the condition requirements above.",
    ],
    note: "Important: Due to the sensitive nature of research products, opened, tampered or used items are not eligible for return or refund.",
  },
  {
    title: "04. Not Eligible",
    paragraphs: [
      "Requests that do not qualify include, but are not limited to:",
    ],
    items: [
      "Change of mind",
      "Opened, used, mixed or reconstituted products",
      "Research outcomes or results",
      "Any use outside of laboratory research purposes",
      "Incorrect shipping information entered at checkout",
      "Orders shipped to freight forwarders, consolidation services or reshippers",
      "Requests submitted after the applicable reporting window",
    ],
  },
  {
    title: "05. Lost, Damaged and Delayed Packages",
    items: [
      "With shipping protection: if your package is lost or damaged in transit and the carrier confirms it, we'll replace or reship your order.",
      "Without shipping protection: once a package is handed to the carrier, any loss or damage in transit is between the customer and the carrier. We'll gladly provide the order and tracking details needed to file a claim.",
      "Lost packages: a package is considered lost if tracking shows no movement for 7 business days. Lost package claims must be submitted within 14 days of the ship date.",
      "Packages marked delivered by the carrier are considered delivered.",
      "Voltera Sciences is not responsible for carrier delays.",
    ],
  },
  {
    title: "06. How to Submit a Claim",
    paragraphs: [
      "Email support@volterasciences.com within the applicable window (48 hours of delivery, or 14 days of the ship date for lost packages) and include:",
    ],
    items: [
      "Your order number and, for shipping issues, the tracking number",
      "The affected item and the lot number shown on the vial label",
      "A description of the issue and when it was discovered",
      "Clear photos of the outer packaging, the shipping label and the product as received",
    ],
    afterItems: [
      "IMPORTANT",
      "Please keep all packaging until your claim is resolved. Carriers and shipping protection providers often require it for inspection.",
      "Voltera Sciences may request additional information, such as video, carrier records or return of the product for inspection, before reaching a decision. Reviewing a claim does not constitute an admission of fault.",
    ],
  },
  {
    title: "07. Return Authorization",
    paragraphs: [
      "NOTE",
      "Do not ship anything back without written return authorization from Voltera Sciences. Unauthorized returns will be refused or sent back at the customer's expense and are not eligible for a refund, replacement or credit.",
    ],
    items: [
      "If a return is authorized, we'll send return instructions.",
      "For a verified Voltera Sciences error, we'll provide a prepaid return label. For all other approved returns, return shipping is the customer's responsibility.",
      "Returned items must arrive unopened and sealed, with all packaging and labels intact. Items that arrive opened, punctured, relabeled or repackaged are not eligible for a refund or credit. Items approved for return due to transit damage are exempt from the sealed condition requirement.",
    ],
  },
  {
    title: "08. How Approved Claims Are Resolved",
    items: [
      "Review: we respond to every claim within 1 business day.",
      "Inspection: returned items are inspected within 3 business days of arrival. Resolutions are issued only after the item passes inspection.",
      "Resolution: approved claims are resolved by replacement, store credit or refund, as determined by Voltera Sciences. Replacements ship within 2 business days of approval.",
      "Availability: replacements depend on stock and batch availability. If a replacement isn't available, we'll offer store credit or a refund instead.",
      "Partial orders: if only part of an order is affected, the resolution applies to the affected items only.",
    ],
  },
  {
    title: "09. Refund Method and Timing",
    items: [
      "Refunds are issued only to the original payment method. Zelle, Venmo and Cash App refunds go back to the account the payment came from.",
      "Approved refunds are processed within 5 business days of approval. Your bank or card issuer may take another 5 to 10 business days to post it.",
      "Shipping protection is non-refundable once an order has shipped.",
      "Original shipping charges are refunded only if the entire order is cancelled before a shipping label is created, or if the entire order is affected by a verified Voltera Sciences error.",
    ],
  },
  {
    title: "10. Order Cancellation",
    items: [
      "Orders can be cancelled until a shipping label is created by emailing support with your order number. Orders placed before our 3PM CT cutoff typically ship the same day, so the cancellation window may be short.",
      "Once a shipping label is created, orders can't be cancelled, changed, combined or redirected.",
      "Voltera Sciences may cancel all or part of an order and issue a full refund for reasons including stock availability, payment verification, fraud screening, pricing or listing errors, or shipping restrictions.",
    ],
  },
  {
    title: "11. Promotions and Partial Refunds",
    paragraphs: [
      "Free and promotional items have no cash value. For partial refunds, each item's value is based on the total amount paid for the order, and any free shipping no longer met may be deducted.",
    ],
  },
  {
    title: "12. Refused, Undeliverable and Unclaimed Packages",
    paragraphs: [
      "Packages returned to us because of an incorrect address entered at checkout, refused delivery or failure to pick up are not eligible for a refund of shipping charges. Any refund of product value is at Voltera Sciences' discretion, less shipping and return costs. Reshipping requires a new shipping charge.",
    ],
  },
  {
    title: "13. Payment Disputes",
    paragraphs: [
      "If you believe a charge is incorrect, please contact support first so we can look into it and resolve it quickly. This doesn't limit any right you have to dispute a charge with your card issuer.",
    ],
  },
  {
    title: "14. Policy Updates",
    paragraphs: [
      'We may update this policy to reflect changes in our operations, carriers or legal requirements. Updates take effect when posted with a new "Last updated" date and apply to orders placed after that date.',
      "Questions? Contact our support team through the Contact page.",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund & Return Policy"
      description="Last updated: December 2026"
      sections={sections}
    />
  );
}
