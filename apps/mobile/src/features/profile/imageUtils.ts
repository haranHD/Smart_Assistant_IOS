export function initials(name?: string | null) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const first = (word: string) => word.match(/^.\p{M}*/u)?.[0] ?? '';
  return (words.length > 1 ? [words[0]!, words[words.length - 1]!] : words)
    .map(first)
    .join('')
    .toUpperCase();
}
export function photoType(bytes: Uint8Array) {
  if (bytes.length > 5 * 1024 * 1024 || bytes.length < 12) return null;
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpg';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => v === bytes[i])) return 'png';
  return null;
}
