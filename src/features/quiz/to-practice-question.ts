import type { PublicPracticeQuestion } from "@/schema/quiz/types";

export function toPracticeQuestion({
  staticOrNews,
  newsMonth,
  statementsOrPairs,
  ...question
}: Omit<
  PublicPracticeQuestion,
  "static_or_news" | "news_month" | "statements_or_pairs"
> & {
  staticOrNews: PublicPracticeQuestion["static_or_news"];
  newsMonth: PublicPracticeQuestion["news_month"];
  statementsOrPairs: PublicPracticeQuestion["statements_or_pairs"];
}): PublicPracticeQuestion {
  return {
    ...question,
    static_or_news: staticOrNews,
    news_month: newsMonth,
    statements_or_pairs: statementsOrPairs,
  };
}
