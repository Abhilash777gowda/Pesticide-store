import type { Catalog } from '../types/agro'
export const silkSource =
  'https://silks.csb.gov.in/pune/wp-content/themes/Common_District/dpm-frame.html'
export const feedNote = {
  en: 'Silkworm feed safety',
  kn: 'ರೇಷ್ಮೆ ಹುಳು ಆಹಾರ ಸುರಕ್ಷತೆ',
  hi: 'रेशमकीट आहार सुरक्षा',
}
export const feedWarning = {
  en: 'Keep diseased or spray-exposed leaves separate. Do not feed them to silkworms. A crop PHI does not establish feeding safety. Ask your sericulture officer to confirm the treatment and safe feeding interval.',
  kn: 'ರೋಗಪೀಡಿತ ಅಥವಾ ಸಿಂಪಡಣೆ ತಗುಲಿದ ಎಲೆಗಳನ್ನು ಪ್ರತ್ಯೇಕಿಸಿ. ರೇಷ್ಮೆ ಹುಳುಗಳಿಗೆ ಕೊಡಬೇಡಿ. ಕೊಯ್ಲಿನ PHI ಆಹಾರದ ಸುರಕ್ಷತೆ ಖಚಿತಪಡಿಸುವುದಿಲ್ಲ. ಚಿಕಿತ್ಸೆ ಮತ್ತು ಸುರಕ್ಷಿತ ಅವಧಿಯನ್ನು ರೇಷ್ಮೆ ಅಧಿಕಾರಿಯಿಂದ ದೃಢಪಡಿಸಿ.',
  hi: 'रोगग्रस्त या छिड़काव के संपर्क में आई पत्तियाँ अलग रखें। इन्हें रेशमकीट को न खिलाएँ। फसल का PHI आहार की सुरक्षा तय नहीं करता। उपचार और सुरक्षित अंतराल की पुष्टि रेशम अधिकारी से करें।',
}
const leaves = [
  [
    'spot',
    'Leaf spot (Cercospora)',
    'ಎಲೆ ಚುಕ್ಕೆ ರೋಗ',
    'पत्ती धब्बा',
    'Brown patches merge and may leave holes. Leaves may yellow and fall.',
    'ಕಂದು ಚುಕ್ಕೆಗಳು ಸೇರಿ ರಂಧ್ರಗಳಾಗಬಹುದು. ಎಲೆ ಹಳದಿಯಾಗಿ ಉದುರಬಹುದು.',
    'भूरे धब्बे मिलकर छेद बना सकते हैं। पत्तियाँ पीली होकर गिर सकती हैं।',
  ],
  [
    'mildew',
    'Mulberry powdery mildew',
    'ಹಿಪ್ಪುನೇರಳೆ ಬೂದಿ ರೋಗ',
    'शहतूत का चूर्णिल आसिता',
    'Look underneath for spreading patches of white powder.',
    'ಎಲೆಯ ಕೆಳಗೆ ಹರಡುವ ಬಿಳಿ ಪುಡಿಯ ಗುರುತು ನೋಡಿ.',
    'पत्ती के नीचे फैलती सफेद चूर्ण जैसी परत देखें।',
  ],
  [
    'rust',
    'Leaf rust',
    'ಎಲೆ ತುಕ್ಕು ರೋಗ',
    'पत्ती का रतुआ',
    'Small brown bumps underneath mature leaves may align with rusty spots above.',
    'ಹಳೆಯ ಎಲೆಗಳ ಕೆಳಗೆ ಸಣ್ಣ ಕಂದು ಉಬ್ಬು, ಮೇಲೆ ತುಕ್ಕಿನ ಬಣ್ಣದ ಚುಕ್ಕೆ ಕಾಣಬಹುದು.',
    'बड़ी पत्तियों के नीचे भूरे उभार और ऊपर जंग जैसे निशान दिख सकते हैं।',
  ],
  [
    'tukra',
    'Tukra (pink mealybug)',
    'ತುಕುರಾ (ಗುಲಾಬಿ ಹಿಟ್ಟಿನ ತಿಗಣೆ)',
    'टुकड़ा (गुलाबी मिलीबग)',
    'Young shoots bunch up. New leaves curl and wrinkle. Check for mealybugs.',
    'ಎಳೆ ಚಿಗುರು ಗುಂಪಾಗುತ್ತದೆ. ಹೊಸ ಎಲೆ ಮುದುಡುತ್ತದೆ. ಹಿಟ್ಟಿನ ತಿಗಣೆ ಪರಿಶೀಲಿಸಿ.',
    'नई टहनियाँ गुच्छों में सिमटती हैं। मुड़ी पत्तियों पर मिलीबग देखें।',
  ],
]
export const signs: Record<string, { en: string; hi: string; kn: string }> = Object.fromEntries(
  leaves.map(([key, , , , en, kn, hi]) => ['mulberry-' + key, { en, kn, hi }]),
)
export function withSericulture(c: Catalog) {
  const crop_id = 'mulberry'
  if (c.crops.some((x) => x.crop_id === crop_id)) return c
  c.crops.push({
    id: crop_id,
    crop_id,
    name_en: 'Mulberry Leaves',
    name_kn: 'ಹಿಪ್ಪುನೇರಳೆ ಎಲೆ',
    name_hi: 'शहतूत की पत्तियाँ',
    category: 'Sericulture',
    image_url: '/crops/mulberry.webp',
    description: '',
    sort_order: 7,
  })
  for (const [key, name, name_kn, name_hi, symptoms] of leaves) {
    const id = 'mulberry-' + key
    c.issues.push({
      id,
      name,
      name_kn,
      name_hi,
      symptoms,
      image_url: '',
      type: key === 'tukra' ? 'Insect/Pest' : 'Fungal',
    })
    c.crop_issues.push({ crop_id, issue_id: id, severity: 'Unspecified' })
  }
  c.crops.sort((a, b) => a.sort_order - b.sort_order)
  return c
}
