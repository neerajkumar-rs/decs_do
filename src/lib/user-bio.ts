export const MAX_BIO_WORDS = 600;

export function countBioWords(value: string): number {
  return value.match(/\S+/g)?.length ?? 0;
}

export function limitBioWords(value: string): string {
  let wordCount = 0;
  for (const match of value.matchAll(/\S+/g)) {
    if (++wordCount > MAX_BIO_WORDS) {
      return value.slice(0, match.index ?? value.length).trimEnd();
    }
  }
  return value;
}
