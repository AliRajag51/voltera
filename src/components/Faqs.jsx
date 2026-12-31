import Link from "next/link";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "What are research peptides?",
    answer:
      "Research peptides are short chains of amino acids used for laboratory, in-vitro, or analytical science work. They are not approved for human or veterinary use and are intended solely for experimental or research purposes.",
  },
  {
    question: "What does “research use only” actually mean?",
    answer:
      "It means these products are sold for laboratory and in vitro research only. They are not intended for human or veterinary use, not for consumption or administration in any form, and not for use as drugs, supplements, foods, or cosmetics. Nothing we sell is intended to diagnose, treat, cure, or prevent any disease or condition. By ordering you are confirming you are at least 21, and that you have the qualifications and facilities to handle the material safely and lawfully. By purchasing, you accept full responsibility for how these compounds are handled, stored, and used, and Voltera Sciences assumes no liability for misuse.",
    link: { label: "Legal Disclaimer", href: "/disclaimer" },
  },
  {
    question: "How should the peptides be stored?",
    answer:
      "Peptides are best kept in cool, dry conditions. Lyophilized (powder) peptides should be protected from moisture and stored according to the product-specific recommendations. After reconstitution, follow laboratory-specific guidance and the storage instructions indicated on the product page.",
  },
  {
    question: "Do you provide reconstitution or dosing guidance?",
    answer:
      "No. We provide product specifications and storage information, but we cannot provide reconstitution protocols, concentrations, dosing, or administration guidance. Those decisions belong to the qualified researcher and depend entirely on the research application. Storage conditions for each compound are published on its product page.",
  },
  {
    question: "How long does shipping take?",
    answer:
      "Orders placed by 3 PM CT Monday through Friday ship the same day. We don't ship on weekends, so orders placed after 3 PM CT on Friday ship Monday. Orders placed after the cutoff or on holidays ship the next shipping day. Most orders arrive in 2 to 3 business days with our Express Shipping.",
  },
  {
    question: "What is your refund / return policy?",
    answer:
      "Due to the nature of research compounds, we are unable to accept returns once a product has left our facility, except in cases of an error on our part or other limited exceptions outlined in our policy.",
    link: { label: "View our full Refund and Return Policy", href: "/refund-policy" },
  },
];

export default function FAQ() {
  return (
    <section
      id="faqs"
      aria-labelledby="faq-heading"
      className="bg-white px-4 py-14 sm:px-6 md:py-20"
    >
      <div className="mx-auto max-w-[816px]">
        <header className="mb-5 text-center md:mb-8">
          <h2 id="faq-heading" className="section-heading">
            Frequently Asked <span className="text-secondary">Questions</span>
          </h2>
        </header>

        <div className="border-primary/15 border-t">
          {faqs.map((faq) => (
            <details key={faq.question} className="faq-item border-primary/15 border-b">
              <summary className="font-heading text-primary hover:text-secondary-dark flex cursor-pointer list-none items-center justify-between gap-5 py-6 text-base leading-[1.35] font-semibold transition-colors sm:text-lg">
                <span>{faq.question}</span>
                <span className="faq-icon grid size-8 shrink-0 place-items-center rounded-full">
                  <ChevronDown size={17} aria-hidden="true" />
                </span>
              </summary>

              <div className="text-primary-dark/80 space-y-3 pb-6 text-[15px] leading-[1.7] sm:pr-12 sm:text-base">
                <p>{faq.answer}</p>
                {faq.link && (
                  <p>
                    <Link
                      href={faq.link.href}
                      className="text-primary hover:text-secondary-dark font-semibold underline underline-offset-4"
                    >
                      {faq.link.label}
                    </Link>
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
