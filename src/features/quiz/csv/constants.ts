export const MAX_CSV_BYTES = 5 * 1024 * 1024;

export const REQUIRED_CSV_COLUMNS = [
  "id",
  "type",
  "topic",
  "static_or_news",
  "news_month",
  "question",
  "statements_or_pairs",
  "latitude",
  "longitude",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct_option",
  "explanation",
  "source_url",
] as const;
