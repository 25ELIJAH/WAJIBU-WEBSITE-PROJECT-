import type { PhotoName } from "@/components/site/photos";

/** Short explainers shown on the home page and under Insights. General information, checked against the source linked. */
export const ARTICLES: {
  slug: string;
  topic: string;
  title: string;
  summary: string;
  photo: PhotoName;
  sections: { heading: string; text: string }[];
  actions: string[];
  source: { label: string; href: string };
}[] = [
  {
    slug: "anti-greenwashing-rule",
    topic: "Sustainability claims",
    title: "Can you prove your green claims?",
    summary: "The FCA rule asks every authorised firm to back what it says about sustainability.",
    photo: "stPauls",
    sections: [
      { heading: "The rule", text: "Since 31 May 2024, FCA authorised firms that communicate with UK clients about sustainability must make sure those references are consistent with the product or service, and are fair, clear and not misleading." },
      { heading: "What the guidance expects", text: "Claims should be correct and capable of being substantiated, clear and understandable, complete, and fair in any comparison they draw. Images and colours count as well as words." },
      { heading: "Where firms slip", text: "Old marketing that no one reviewed, broad words such as green or sustainable with nothing behind them, and evidence that sits with one person rather than on file." },
    ],
    actions: ["List every sustainability claim you publish", "Hold the evidence for each one beside it", "Give someone senior the job of approving new claims"],
    source: { label: "FCA guidance FG24/3 on the anti-greenwashing rule", href: "https://www.fca.org.uk/publications/finalised-guidance/fg24-3-finalised-non-handbook-guidance-anti-greenwashing-rule" },
  },
  {
    slug: "modern-slavery-statement",
    topic: "Supply chains",
    title: "The modern slavery statement, done properly",
    summary: "Who must publish one, who signs it and what makes it more than a form.",
    photo: "skyline",
    sections: [
      { heading: "Who it applies to", text: "Commercial organisations carrying on business in the UK with a turnover of £36 million or more must publish a slavery and human trafficking statement for each financial year." },
      { heading: "Approval", text: "The statement needs board approval and a director’s signature, and it must be linked from a prominent place on the organisation’s website." },
      { heading: "Substance", text: "Readers look for your supply chain, your risk assessment, the checks you carried out, what you found and what changed as a result." },
    ],
    actions: ["Map your higher risk suppliers", "Record the checks you actually ran", "Put the statement on the board calendar"],
    source: { label: "Modern Slavery Act 2015, section 54", href: "https://www.legislation.gov.uk/ukpga/2015/30/section/54" },
  },
  {
    slug: "failure-to-prevent-fraud",
    topic: "Governance",
    title: "Failure to prevent fraud is now an offence",
    summary: "Large organisations need reasonable procedures, including around what they claim.",
    photo: "westminster",
    sections: [
      { heading: "The offence", text: "From 1 September 2025 a large organisation can be criminally liable where an employee, agent or other associated person commits fraud intending to benefit it." },
      { heading: "Who counts as large", text: "Broadly, organisations meeting two of these: more than 250 employees, more than £36 million turnover, more than £18 million in total assets." },
      { heading: "The defence", text: "Having reasonable fraud prevention procedures in place. Misleading environmental claims are one of the risks a fraud assessment should consider." },
    ],
    actions: ["Run a fraud risk assessment", "Name the board member who owns it", "Train the people who make claims and sell"],
    source: { label: "Home Office guidance on the offence", href: "https://www.gov.uk/government/publications/offence-of-failure-to-prevent-fraud-introduced-by-eccta" },
  },
  {
    slug: "consumer-duty-board-report",
    topic: "Consumer Duty",
    title: "What your board signs every year",
    summary: "The annual Consumer Duty assessment is only as strong as the evidence behind it.",
    photo: "towerBridge",
    sections: [
      { heading: "The duty", text: "The Consumer Duty has applied to open products since 31 July 2023 and to closed products since 31 July 2024." },
      { heading: "The annual assessment", text: "A firm’s board, or equivalent, reviews and approves an assessment of whether customers are receiving good outcomes at least once a year." },
      { heading: "Evidence", text: "Strong reports show the data used, the outcomes found for different groups of customers, the problems identified and the action taken, with owners and dates." },
    ],
    actions: ["Agree the outcome measures early", "Show what changed, not only what was reviewed", "Keep the board challenge in the minutes"],
    source: { label: "FCA Consumer Duty", href: "https://www.fca.org.uk/firms/consumer-duty" },
  },
  {
    slug: "energy-and-carbon-reporting",
    topic: "Climate reporting",
    title: "Energy and carbon in your annual report",
    summary: "Streamlined Energy and Carbon Reporting, and how to make the numbers hold.",
    photo: "buckingham",
    sections: [
      { heading: "The framework", text: "Since April 2019, quoted companies, large unquoted companies and large limited liability partnerships have reported energy use and carbon emissions in their annual reports." },
      { heading: "What goes in", text: "Energy use, the related emissions, at least one intensity ratio, the method used and the action taken on energy efficiency. The detail depends on the type of organisation." },
      { heading: "Making it hold", text: "Decide the boundary once, keep the source data, and apply the same method each year so that changes mean something." },
    ],
    actions: ["Confirm whether you are in scope this year", "Gather meter, fuel and travel data", "Write down the method before the numbers"],
    source: { label: "Government environmental reporting guidelines", href: "https://www.gov.uk/government/publications/environmental-reporting-guidelines-including-mandatory-greenhouse-gas-emissions-reporting-guidance" },
  },
];
