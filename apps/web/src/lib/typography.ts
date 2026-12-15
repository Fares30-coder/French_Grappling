/** Big titles: "Garde fermée" -> two lines, "Demi-garde" -> "Demi-" and "garde". */
export const twoLines = (name: string): string[] => name.split(/\s+|(?<=-)/).slice(0, 2);

/** French quotes never wrap away from their word. */
export const keepQuotes = (text: string): string =>
  text.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
