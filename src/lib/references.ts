import cache from '../data/issue-cache.json'
import { type Catalog, type Issue, type Language, issueName } from '../types/agro'

export type Reference = {
  url: string
  en: string
  hi: string
  kn: string
  source: string
  author: string
  license: string
  terms: string
  crops: string[]
}
export function references(c: Catalog, issue: Issue, cropId: string) {
  const row = c.crop_issues.find(p => p.crop_id === cropId && p.issue_id === issue.id)?.guide
  if (!row || row.issueName !== issue.name || row.type !== issue.type ||
      !c.crops.some(crop => crop.crop_id === cropId && crop.name_en === row.cropName)) return []
  return row.photos.filter(p => p.crops.includes(cropId))
}
export function examplePictures(c: Catalog, issue: Issue, cropId: string) {
  if (!issue.image_url) return references(c, issue, cropId)
  const supplied: Reference = {
    url: issue.image_url,
    crops: [cropId],
    en: issueName(issue, 'en'),
    kn: issueName(issue, 'kn'),
    hi: issueName(issue, 'hi'),
    author: '',
    source: '',
    license: '',
    terms: '',
  }
  return [supplied]
}
const saved: Record<string, string> = cache
export function smallPhoto(src: string) {
  return saved[src] || thumbnail(src)
}
export function thumbnail(src: string) {
  if (!src.startsWith('https://upload.wikimedia.org/wikipedia/commons/')) return src
  const name = src.substring(src.lastIndexOf('/') + 1)
  return src.replace('/commons/', '/commons/thumb/') + '/500px-' + name
}
export const fieldGuides: Record<
  string,
  { url: string; label: string; name: string; crop: string } & Record<Language, string>
> = {
  'fungal-seedling-blight': {
    crop: 'jute',
    name: 'Seedling Blight',
    url: 'https://jute.dac.gov.in/pdf/CropProductionTechnology.pdf#page=7',
    label: 'Directorate of Jute Development',
    en: 'Look for dark patches on the first leaves and a stem that turns brown and dries out.',
    hi: 'पहली पत्तियों पर काले धब्बे और तने का भूरा होकर सूखना देखें।',
    kn: 'ಮೊದಲ ಎಲೆಗಳಲ್ಲಿ ಕಪ್ಪು ಕಲೆಗಳು ಮತ್ತು ಕಂದು ಬಣ್ಣಕ್ಕೆ ತಿರುಗಿ ಒಣಗುವ ಕಾಂಡವನ್ನು ಗಮನಿಸಿ.',
  },
  'fungal-root-rot-wilt': {
    crop: 'sugarcane',
    name: 'Root Rot & Wilt',
    url: 'https://iijls.com/currentissue/html_1985.htm',
    label: 'SSR-IIJLS · Fig. 1',
    en: 'Compare the affected stalks with the wilt photographs in the linked field study.',
    hi: 'दिए गए अध्ययन में उकठे की तस्वीरों से प्रभावित गन्नों की तुलना करें।',
    kn: 'ಸಂಶೋಧನಾ ಲೇಖನದಲ್ಲಿರುವ ಸೊರಗು ರೋಗದ ಚಿತ್ರಗಳೊಂದಿಗೆ ಬಾಧಿತ ಕಬ್ಬಿನ ಕಾಂಡಗಳನ್ನು ಹೋಲಿಸಿ.',
  },
}
