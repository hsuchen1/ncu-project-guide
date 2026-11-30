/** Other students appear as surname + 〇〇 until both sides agree to exchange contact details. */
export const maskName = (name: string) => name.includes('〇') ? name : `${Array.from(name.trim())[0] ?? ''}〇〇`;

export const shownName = (name: string, exchanged: boolean) => exchanged ? name : maskName(name);
