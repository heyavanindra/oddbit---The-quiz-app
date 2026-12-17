import type {
  PreviewQuiz,
  PublicPracticeSetSummary,
} from "@/schema/quiz/types";

// Public example from examples/biosphere-reserve.csv.
export const previewQuiz: PreviewQuiz = {
  id: "biosphere-reserve",
  revision: "preview:1",
  title: "Biosphere Reserve",
  cover_image: "/illustrations/wetlands.webp",
  time_limit_minutes: 14,
  questions: [
    {
      id: "BR-01",
      type: "statements",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "Consider the following statements. Which of them is/are correct?",
      statements_or_pairs: [
        "All notified Biosphere Reserves of India are in UNESCO's World Network.",
        "Cold Desert was added to the World Network in 2025.",
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "1 only",
        },
        {
          id: "B",
          label: "2 only",
        },
        {
          id: "C",
          label: "Both 1 and 2",
        },
        {
          id: "D",
          label: "Neither 1 nor 2",
        },
      ],
      correct_option: "B",
      explanation:
        "India has 18 notified reserves, of which 13 are in the World Network. Cold Desert joined in September 2025.",
      source_url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2331747",
    },
    {
      id: "BR-02",
      type: "statements",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "Which of the following are in UNESCO's World Network of Biosphere Reserves?",
      statements_or_pairs: ["Manas", "Nokrek", "Similipal", "Dibru-Saikhowa"],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "1 and 2 only",
        },
        {
          id: "B",
          label: "2 and 3 only",
        },
        {
          id: "C",
          label: "3 and 4 only",
        },
        {
          id: "D",
          label: "1, 2 and 3",
        },
      ],
      correct_option: "B",
      explanation:
        "Nokrek and Similipal are in the World Network. Manas and Dibru-Saikhowa are not.",
      source_url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2331747",
    },
    {
      id: "BR-03",
      type: "pairs",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "How many of the following pairs (Biosphere Reserve : State) are correctly matched?",
      statements_or_pairs: [
        {
          left: "Nokrek",
          right: "Meghalaya",
        },
        {
          left: "Pachmarhi",
          right: "Madhya Pradesh",
        },
        {
          left: "Dibru-Saikhowa",
          right: "Arunachal Pradesh",
        },
        {
          left: "Seshachalam",
          right: "Andhra Pradesh",
        },
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "Only one",
        },
        {
          id: "B",
          label: "Only two",
        },
        {
          id: "C",
          label: "Only three",
        },
        {
          id: "D",
          label: "All four",
        },
      ],
      correct_option: "C",
      explanation:
        "Dibru-Saikhowa is in Assam. The other three pairs are correct.",
      source_url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2331747",
    },
    {
      id: "BR-04",
      type: "statements",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "Consider the following statements about the zones of a Biosphere Reserve. Which of them are correct?",
      statements_or_pairs: [
        "The core area is strictly protected.",
        "The transition area allows human settlements and sustainable economic activity.",
        "The buffer zone surrounds the transition area.",
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "1 and 2 only",
        },
        {
          id: "B",
          label: "2 and 3 only",
        },
        {
          id: "C",
          label: "1 and 3 only",
        },
        {
          id: "D",
          label: "1, 2 and 3",
        },
      ],
      correct_option: "A",
      explanation:
        "The order from the centre outwards is core, buffer, transition.",
      source_url: null,
    },
    {
      id: "BR-05",
      type: "pairs",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "How many of the following pairs (Biosphere Reserve : Protected area within it) are correctly matched?",
      statements_or_pairs: [
        {
          left: "Nilgiri",
          right: "Silent Valley",
        },
        {
          left: "Nanda Devi",
          right: "Valley of Flowers",
        },
        {
          left: "Great Nicobar",
          right: "Campbell Bay",
        },
        {
          left: "Agasthyamalai",
          right: "Periyar",
        },
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "Only one",
        },
        {
          id: "B",
          label: "Only three",
        },
        {
          id: "C",
          label: "Only two",
        },
        {
          id: "D",
          label: "All four",
        },
      ],
      correct_option: "B",
      explanation:
        "Periyar is not part of the Agasthyamalai reserve. The other three pairs are correct.",
      source_url: null,
    },
    {
      id: "BR-06",
      type: "statements",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "Consider the following statements. Which of them is/are correct?",
      statements_or_pairs: [
        "Great Rann of Kutch is the largest Biosphere Reserve in India by area.",
        "Panna Biosphere Reserve is in Rajasthan.",
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "1 only",
        },
        {
          id: "B",
          label: "2 only",
        },
        {
          id: "C",
          label: "Both 1 and 2",
        },
        {
          id: "D",
          label: "Neither 1 nor 2",
        },
      ],
      correct_option: "A",
      explanation: "Panna is in Madhya Pradesh.",
      source_url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2331747",
    },
    {
      id: "BR-07",
      type: "statements",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "Consider the following statements. Which of them is/are correct?",
      statements_or_pairs: [
        "Achanakmar-Amarkantak Biosphere Reserve spreads over Madhya Pradesh and Chhattisgarh.",
        "Khangchendzonga National Park is a UNESCO World Heritage Site.",
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "1 only",
        },
        {
          id: "B",
          label: "2 only",
        },
        {
          id: "C",
          label: "Both 1 and 2",
        },
        {
          id: "D",
          label: "Neither 1 nor 2",
        },
      ],
      correct_option: "C",
      explanation:
        "Both are correct. Khangchendzonga was inscribed as a mixed World Heritage Site in 2016.",
      source_url: null,
    },
    {
      id: "BR-08",
      type: "statements",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question:
        "Which of the following Biosphere Reserves lie in the Western Ghats?",
      statements_or_pairs: [
        "Nilgiri",
        "Agasthyamalai",
        "Seshachalam",
        "Pachmarhi",
      ],
      latitude: null,
      longitude: null,
      options: [
        {
          id: "A",
          label: "3 and 4 only",
        },
        {
          id: "B",
          label: "1 and 4 only",
        },
        {
          id: "C",
          label: "2 and 3 only",
        },
        {
          id: "D",
          label: "1 and 2 only",
        },
      ],
      correct_option: "D",
      explanation:
        "Seshachalam is in the Eastern Ghats and Pachmarhi is in the Satpura range.",
      source_url: null,
    },
    {
      id: "BR-09",
      type: "map",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question: "Which Biosphere Reserve is marked on the map?",
      statements_or_pairs: null,
      latitude: 21.85,
      longitude: 86.35,
      options: [
        {
          id: "A",
          label: "Similipal",
        },
        {
          id: "B",
          label: "Achanakmar-Amarkantak",
        },
        {
          id: "C",
          label: "Pachmarhi",
        },
        {
          id: "D",
          label: "Sundarbans",
        },
      ],
      correct_option: "A",
      explanation: "Similipal is in Mayurbhanj district of Odisha.",
      source_url: null,
    },
    {
      id: "BR-10",
      type: "map",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question: "Which Biosphere Reserve is marked on the map?",
      statements_or_pairs: null,
      latitude: 25.47,
      longitude: 90.32,
      options: [
        {
          id: "A",
          label: "Manas",
        },
        {
          id: "B",
          label: "Nokrek",
        },
        {
          id: "C",
          label: "Dibru-Saikhowa",
        },
        {
          id: "D",
          label: "Dihang-Dibang",
        },
      ],
      correct_option: "B",
      explanation: "Nokrek is in the Garo Hills of Meghalaya.",
      source_url: null,
    },
    {
      id: "BR-11",
      type: "map",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question: "Which Biosphere Reserve is marked on the map?",
      statements_or_pairs: null,
      latitude: 30.38,
      longitude: 79.97,
      options: [
        {
          id: "A",
          label: "Cold Desert",
        },
        {
          id: "B",
          label: "Khangchendzonga",
        },
        {
          id: "C",
          label: "Nanda Devi",
        },
        {
          id: "D",
          label: "Panna",
        },
      ],
      correct_option: "C",
      explanation: "Nanda Devi is in Uttarakhand.",
      source_url: null,
    },
    {
      id: "BR-12",
      type: "map",
      topic: "Biosphere Reserves",
      static_or_news: "static",
      news_month: null,
      question: "Which Biosphere Reserve is marked on the map?",
      statements_or_pairs: null,
      latitude: 9.1,
      longitude: 79,
      options: [
        {
          id: "A",
          label: "Great Nicobar",
        },
        {
          id: "B",
          label: "Agasthyamalai",
        },
        {
          id: "C",
          label: "Sundarbans",
        },
        {
          id: "D",
          label: "Gulf of Mannar",
        },
      ],
      correct_option: "D",
      explanation:
        "The Gulf of Mannar reserve lies off the coast of Tamil Nadu.",
      source_url: null,
    },
  ],
};

export const previewQuizSummary: PublicPracticeSetSummary = {
  slug: previewQuiz.id,
  name: previewQuiz.title,
  cover_image: previewQuiz.cover_image,
  questionCount: previewQuiz.questions.length,
  time_limit_minutes: previewQuiz.time_limit_minutes,
};
