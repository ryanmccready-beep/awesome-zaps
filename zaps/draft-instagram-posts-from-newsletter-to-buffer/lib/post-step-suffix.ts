// Buffer steps need a stable suffix; two posts rarely share the same opening line.
export function postStepSuffix(caption: string, index: number): string {
  const slug = caption
    .toLowerCase()
    .slice(0, 40)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug ? `${slug}-${index}` : `post-${index}`;
}
