/** French quotes never wrap away from their word. */
export const keepQuotes = (text: string): string =>
  text.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
