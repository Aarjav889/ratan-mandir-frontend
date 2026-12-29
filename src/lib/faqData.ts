export interface FaqItem {
  question: string;
  answer: string;
}

export const DEFAULT_FAQS: FaqItem[] = [
  {
    question: "How do I know the Rudraksha or stone I receive is genuine?",
    answer:
      "Every single piece ships with its own individual certificate, not a batch certificate, confirming its origin, mukhi count (for Rudraksha) or gemological details (for stones). Each product page shows where that piece comes from.",
  },
  {
    question: "Can I choose which Rudraksha or stone is right for me?",
    answer:
      "Yes — each product page lists its traditional significance and recommended use, so you can choose based on the intention or benefit you're looking for.",
  },
  {
    question: "Do you offer energisation (Prana Pratishtha) for malas and beads?",
    answer:
      "Yes, on request we can have your Rudraksha or stone traditionally energised before dispatch — look for this option at checkout on eligible products.",
  },
  {
    question: "What is your return and exchange policy?",
    answer:
      "Full return and refund policy details are being finalised and will be published here before launch, in line with Razorpay's requirements for live payment activation.",
  },
  {
    question: "How long does shipping take?",
    answer:
      "Standard shipping timelines across India will be confirmed here closer to launch. Each order can be tracked from your account once dispatched.",
  },
];
