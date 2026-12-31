/*
 * Sample articles for reviewing the blog design locally (BLOG_SAMPLES=1).
 * Never shown on Vercel: src/lib/wp/blog.js ignores them there. Real posts
 * come from WordPress. Each is labelled "Sample" on the page.
 */

export const SAMPLE_POSTS = [
  {
    slug: "sample-how-to-read-a-certificate-of-analysis",
    title: "How to Read a Certificate of Analysis (COA) for Research Peptides",
    excerpt:
      "A certificate of analysis is the single most useful document behind any research compound. Here is what each section means, which numbers matter, and how to match a COA to the vial on your bench.",
    date: "2026-12-18T15:00:00Z",
    modified: "2026-12-19T10:00:00Z",
    author: "Voltera Sciences",
    categories: [
      { name: "Lab Documentation", slug: "lab-documentation" },
      { name: "Quality & Testing", slug: "quality-testing" },
    ],
    tags: ["COA", "HPLC", "Mass spectrometry"],
    cover: { src: "/pngs/vials/rt10-coa-page-1.png", alt: "Page one of a Voltera certificate of analysis" },
    html: `
<p>Every vial Voltera ships is backed by an independent certificate of analysis (COA). For a research team, the COA is the record that ties a lot number to measured identity and purity. Knowing how to read one takes a few minutes and saves hours of uncertainty later.</p>
<h2>What a COA actually is</h2>
<p>A COA is a report issued by the testing laboratory for one specific production lot. It states what was tested, the method used, the acceptance criteria and the result. It is not a marketing sheet: a genuine COA names the laboratory, the sample, the date and the analyst.</p>
<ul>
<li><strong>Lot or batch number</strong>: this must match the label on the vial.</li>
<li><strong>Test date</strong>: when the sample was analysed.</li>
<li><strong>Laboratory</strong>: the independent lab that performed the analysis.</li>
</ul>
<h2>Identity: is it the right compound?</h2>
<p>Identity is usually confirmed by mass spectrometry (MS). The report compares the measured molecular mass with the theoretical mass of the sequence. A close match confirms the compound is what the label says.</p>
<blockquote><p>Tip: the measured and theoretical masses should agree within the tolerance stated on the report, typically a fraction of a dalton.</p></blockquote>
<h2>Purity: how much of the vial is the target compound?</h2>
<p>Purity is measured by high-performance liquid chromatography (HPLC). The chromatogram shows a main peak for the target compound and smaller peaks for anything else. Purity is the main peak's share of the total area.</p>
<h3>Reading the chromatogram</h3>
<p>Look for one dominant, sharp peak. Wide or split peaks can point to degradation or related impurities. The report should list the retention time and the area percentage for each peak.</p>
<h3>Net content</h3>
<p>Some reports also state the measured quantity per vial. This confirms the fill matches the labelled amount, for example 10 mg.</p>
<h2>Matching the COA to your vial</h2>
<ol>
<li>Find the lot number printed on the vial label.</li>
<li>Open the COA library and search for that lot.</li>
<li>Confirm the compound name, quantity and lot all match.</li>
<li>Keep a copy of the COA with your lab records.</li>
</ol>
<p>You can look up any Voltera lot in the <a href="/coa">COA library</a>. If a document is missing or unclear, <a href="/contact">contact our team</a> and we will send it.</p>
`,
  },
  {
    slug: "sample-storing-lyophilized-peptides",
    title: "Storing Lyophilized Peptides in the Lab: Temperature, Light and Moisture",
    excerpt:
      "Freeze-dried peptides are stable, but only when they are kept cold, dry and away from light. These storage practices help preserve material integrity from delivery to use.",
    date: "2026-12-15T15:00:00Z",
    modified: null,
    author: "Voltera Sciences",
    categories: [{ name: "Lab Handling", slug: "lab-handling" }],
    tags: ["Storage", "Lyophilized"],
    cover: { src: "/pngs/vials/mots-c.png", alt: "A Voltera MOTS-c research vial" },
    html: `
<p>Lyophilization removes water from a peptide so it can be shipped and stored as a dry powder. In this state most sequences are far more stable than in solution, but stability still depends on how the vial is kept.</p>
<h2>Temperature</h2>
<p>For long-term storage, keep unopened vials in a freezer at −20 °C or colder. For short periods, refrigeration at 2–8 °C is generally acceptable. Avoid repeated warming and cooling: each cycle can introduce condensation.</p>
<h2>Moisture</h2>
<p>Lyophilized powder is hygroscopic: it absorbs water from the air. Let a cold vial reach room temperature before opening it, so moisture does not condense inside.</p>
<ul>
<li>Keep vials sealed until needed.</li>
<li>Store with a desiccant where possible.</li>
<li>Close the vial promptly after use.</li>
</ul>
<h2>Light</h2>
<p>Some residues are sensitive to light. Store vials in their box or in an opaque container, and keep them out of direct sunlight on the bench.</p>
<h2>Record keeping</h2>
<p>Label each vial with the date received and the date opened, and keep its lot number with your notes. This makes it simple to match material to its <a href="/coa">certificate of analysis</a> later.</p>
`,
  },
  {
    slug: "sample-what-hplc-purity-means",
    title: "What HPLC Purity Really Tells You (and What It Doesn't)",
    excerpt:
      "A purity figure like 99% is the headline of every COA. Understanding how it is measured helps research teams compare suppliers and interpret results with confidence.",
    date: "2026-12-11T15:00:00Z",
    modified: null,
    author: "Voltera Sciences",
    categories: [{ name: "Quality & Testing", slug: "quality-testing" }],
    tags: ["HPLC", "Purity"],
    cover: { src: "/pngs/vials/vls-3rt.png", alt: "A Voltera research vial" },
    html: `
<p>High-performance liquid chromatography (HPLC) separates the components of a sample so each one can be measured. It is the standard method for reporting peptide purity.</p>
<h2>How the number is calculated</h2>
<p>As the sample passes through the column, a detector records peaks over time. Purity is the area of the main peak divided by the total area of all peaks. A 99% result means the target compound accounts for 99% of what the detector measured.</p>
<h2>What it does not measure</h2>
<p>HPLC purity says nothing on its own about identity. A sample could be very pure and still be the wrong compound. That is why purity is paired with mass spectrometry, which confirms identity.</p>
<h2>Comparing reports</h2>
<ul>
<li>Check that the method and wavelength are stated.</li>
<li>Look at the chromatogram, not only the headline figure.</li>
<li>Confirm the report is from an independent laboratory.</li>
</ul>
<p>Every Voltera lot is tested independently. Browse the reports in our <a href="/coa">COA library</a>.</p>
`,
  },
  {
    slug: "sample-bacteriostatic-water-lab-notes",
    title: "Bacteriostatic Water in the Research Lab: Handling Notes",
    excerpt:
      "Bacteriostatic water is a common laboratory supply for preparing research solutions. These notes cover aseptic handling, labelling and storage.",
    date: "2026-12-06T15:00:00Z",
    modified: null,
    author: "Voltera Sciences",
    categories: [{ name: "Lab Handling", slug: "lab-handling" }],
    tags: ["BAC Water", "Supplies"],
    cover: { src: "/pngs/vials/reconstitution-water-10ml.png", alt: "A 10ml vial of bacteriostatic water" },
    html: `
<p>Bacteriostatic water is sterile water containing 0.9% benzyl alcohol, which inhibits bacterial growth after the vial has been opened. In the laboratory it is used to prepare research solutions.</p>
<h2>Aseptic handling</h2>
<ul>
<li>Wipe the rubber stopper with an alcohol swab before each use.</li>
<li>Use a new sterile needle and syringe each time.</li>
<li>Work on a clean surface and avoid touching the stopper.</li>
</ul>
<h2>Labelling and storage</h2>
<p>Write the date the vial was first opened on its label. Store it at controlled room temperature or as stated on the label, away from direct light.</p>
<h2>Where to find it</h2>
<p>Voltera supplies 3ml and 10ml vials of bacteriostatic water in the <a href="/shop">shop</a>.</p>
`,
  },
];
