/**
 * Variant options as the admin types them: "Colour: Red, Size: M".
 * Stored by the API as { colour: "Red", size: "M" }.
 */
export function parseAttributes(text: string): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const part of text.split(',')) {
    const [rawKey, ...rest] = part.split(':');
    const key = rawKey?.trim().toLowerCase();
    const value = rest.join(':').trim();
    if (key && value) out[key.slice(0, 40)] = value.slice(0, 100);
  }
  return Object.keys(out).length ? out : undefined;
}

export function formatAttributes(attrs: Record<string, string | number | boolean> | null | undefined): string {
  if (!attrs) return '';
  return Object.entries(attrs)
    .map(([k, v]) => `${k.charAt(0).toUpperCase()}${k.slice(1)}: ${v}`)
    .join(', ');
}
