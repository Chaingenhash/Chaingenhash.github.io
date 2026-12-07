export const CASE_HEADINGS = ['Problem', 'Calls I made', 'What the first build got wrong', "What I'd change"] as const;

export interface RenderedHeading {
  depth: number;
  text: string;
}

/**
 * Checks a case's headings as the Markdown renderer produced them (`render(entry).headings`), so
 * every heading form counts: ATX, setext, indented. The depth-2 headings must be exactly the four
 * labels in order, and there must be no depth-1 heading. Deeper headings are free.
 */
export function validateCaseHeadings(headings: RenderedHeading[]): string[] {
  const problems: string[] = [];
  const h1 = headings.filter((h) => h.depth === 1).map((h) => h.text);
  if (h1.length > 0) problems.push(`Case body must have no H1 heading (the page title is the H1). Found H1: ${h1.join(', ')}.`);
  const found = headings.filter((h) => h.depth === 2).map((h) => h.text);
  if (found.length !== CASE_HEADINGS.length || CASE_HEADINGS.some((h, i) => found[i] !== h)) {
    problems.push(
      `Case body must have exactly these H2 headings in order: ${CASE_HEADINGS.join(', ')}. Found: ${found.length ? found.join(', ') : 'none'}.`,
    );
  }
  return problems;
}
