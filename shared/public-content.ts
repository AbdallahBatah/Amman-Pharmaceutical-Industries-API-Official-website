// Public visibility policy only: never delete or rewrite the original admin records.
const hiddenNames = /clas[\s_-]*gen|classgen|huons|هيونز?|كلاس[\s_-]*(?:جين|جن)/i;

export function isHiddenPublicContent(value: unknown): boolean {
  if (typeof value === "string") {
    if (value.startsWith("data:")) return false;
    return hiddenNames.test(value.normalize("NFKC").replace(/[\u064b-\u065f\u0640]/g, ""));
  }
  if (Array.isArray(value)) return value.some(isHiddenPublicContent);
  if (value && typeof value === "object") {
    return Object.values(value).some(isHiddenPublicContent);
  }
  return false;
}

export function isPublicContent<T>(value: T): boolean {
  return !isHiddenPublicContent(value);
}
