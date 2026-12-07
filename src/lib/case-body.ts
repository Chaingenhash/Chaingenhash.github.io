export const CASE_HEADINGS = ['Problem', 'Calls I made', 'What the first build got wrong', "What I'd change"] as const;

export function validateCaseBody(markdown: string): string[] {
  const found: string[] = [];
  let fence: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker[0];
      else if (marker[0] === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const heading = /^## (.+?)\s*#*\s*$/.exec(line);
    if (heading) found.push(heading[1]);
  }
  const problems: string[] = [];
  if (found.length !== CASE_HEADINGS.length || CASE_HEADINGS.some((h, i) => found[i] !== h)) {
    problems.push(
      `Case body must have exactly these H2 headings in order: ${CASE_HEADINGS.join(', ')}. Found: ${found.length ? found.join(', ') : 'none'}.`,
    );
  }
  return problems;
}
