import LegalDocument from "@/components/LegalDocument";

export const metadata = {
  title: "Legal Disclaimer | Voltera Sciences",
  description:
    "Defining the parameters of liability and scientific intended use for all Voltera Sciences materials.",
};

const sections = [
  {
    title: "01. No Medical Advice",

    noticeTitle: "URGENT NOTICE",

    notice:
      "The materials provided on this website are intended exclusively for laboratory research purposes. They are NOT intended for use as food additives, drugs, cosmetics, or any other application involving human or animal subjects.",

    paragraphs: [
      "The information provided on this website, including but not limited to product descriptions, HPLC data, and scientific articles, is for informational purposes only. It does not constitute medical advice, diagnosis, or treatment. Users should never disregard professional medical advice or delay seeking it because of something read on this site.",
    ],
  },
  {
    title: "02. Laboratory Research Only",

    paragraphs: [
      "By purchasing from Voltera Sciences, the customer acknowledges that the products have not been tested by Voltera Sciences for safety and efficacy in food, drug, medical device, cosmetic, commercial or any other applications. The customer represents and warrants to Voltera Sciences that the customer will properly test and use any products purchased from Voltera Sciences in accordance with the practices of a reasonable person who is an expert in the relevant scientific field.",
    ],
  },
  {
    title: "03. Accuracy of Data",

    paragraphs: [
      "While Voltera Sciences strives to provide the most accurate and up-to-date analytical data (HPLC, MS, COA), scientific results may vary based on laboratory equipment, environmental conditions, and testing methodology. We do not guarantee that the information on this website is free from technical inaccuracies or typographical errors.",
    ],
  },
  {
    title: "04. Assumption of Risk",

    paragraphs: [
      "Chemicals and peptides can be hazardous if handled improperly. The buyer assumes all responsibility for the safe handling, storage, and disposal of all materials purchased. Voltera Sciences is not liable for any injuries or damages resulting from the use or misuse of our products.",
    ],
  },
];

export default function DisclaimerPage() {
  return (
    <LegalDocument
      badge="Legal Record"
      title="Legal Disclaimer"
      description="Defining the parameters of liability and scientific intended use for all Voltera Sciences materials."
      sections={sections}
    />
  );
}
