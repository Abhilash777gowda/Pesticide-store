import labels from '../locales/admin-kn.json'
import type { Language } from '../types/agro'

// Translate display text only. Form values and database identifiers stay unchanged.
export function adminCopy(lang: Language) {
  const kn: Record<string, string> = labels
  return (label: string) => (lang === 'kn' && Object.hasOwn(kn, label) ? kn[label] : label)
}
