/** Milliseconds since `date`. Formatting dates for people is in `I18n` (`dateTime`, `shortDate`, `timeAgo`). */
export const ageMs = (date: Date) => Date.now() - date.getTime();
