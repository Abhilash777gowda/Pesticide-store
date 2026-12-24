import type { Crop } from '../types/agro'

// Keep the rest of the catalogue in the shop's configured order.
const mandyaCrops = ['paddy_rice', 'sugarcane', 'mulberry', 'coconut', 'maize', 'banana', 'groundnut']
export function localOrder(a: Crop, b: Crop) {
  const rank = (id: string) => {
    const pos = mandyaCrops.indexOf(id)
    return pos < 0 ? mandyaCrops.length : pos
  }
  return rank(a.crop_id) - rank(b.crop_id)
}

const aliases: Record<string, string> = {
  paddy_rice: 'batta bhatta bhatha batha bhattha ಬತ್ತ ಅಕ್ಕಿ',
  sugarcane: 'kabbu kabu kabbina ಕಬ್ಬಿನ',
  mulberry: 'hippunerale hippu nerale reshme reshime reshme soppu reshme ele ರೇಷ್ಮೆ ಸೊಪ್ಪು ಹಿಪ್ಪು ನೇರಳೆ silk silkworm morus sericulture rearing',
  coconut: 'tengu thengu tengina kayi tenginakayi ತೆಂಗಿನಕಾಯಿ ತೆಂಗಿನ ಮರ',
  maize: 'mekke jola mekkejola mekke jowla musukina jola ಮುಸುಕಿನ ಜೋಳ ಮೆಕ್ಕೆ ಜೋಳ',
  banana: 'baale bale baalehannu ಬಾಳೆಹಣ್ಣು',
  groundnut: 'shenga kadalekayi nelagadale ಶೇಂಗಾ ನೆಲಗಡಲೆ',
  wheat: 'godhi godi',
  barley: 'barli',
  red_gram: 'togari thogari togare ತೊಗರಿ ಬೇಳೆ',
  bengal_gram_black_green_gram: 'kadale uddina hesaru hesarukalu ಉದ್ದಿನಕಾಳು ಹೆಸರುಕಾಳು',
  soybean: 'soyabean soya avare ಸೋಯಾ ಅವರೆ',
  castor: 'haralu audala ಔಡಲ',
  cotton: 'hatti hathi',
  jute: 'senabu',
  tomato: 'tomato tomatu tomate ಟೊಮಾಟೊ ಟೊಮೇಟೋ',
  chilli: 'menasinakayi menasu hasimenasu ಮೆಣಸು ಹಸಿ ಮೆಣಸಿನಕಾಯಿ',
  potato: 'alugadde aalugadde alu ಆಲುಗಡ್ಡೆ',
  brinjal: 'badane badanekayi',
  okra_bhindi: 'bende bendekayi',
  cabbage: 'elekosu ele kosu',
  cauliflower: 'hookosu hoo kosu',
  onion: 'eerulli erulli ullagadde ಈರುಳ್ಳಿ ಉಳ್ಳಾಗಡ್ಡೆ',
  cucumber: 'soutekayi southekayi',
  tea: 'chaha',
  coffee: 'kaafi kafi',
  grape: 'drakshi draakshi',
  mango: 'maavu mavu mavina ಮಾವಿನಹಣ್ಣು',
  pomegranate: 'dalimbe daalimbe',
  apple: 'sebu',
  rose: 'gulabi gulaabi',
  stored_grains: 'dhaanya dhanya sangraha ದಾಸ್ತಾನು',
}

export function cropSearchText(crop: Crop) {
  return [crop.name_en, crop.name_kn, crop.name_hi, crop.crop_id, aliases[crop.crop_id]]
    .join(' ')
    .normalize('NFC')
    .toLowerCase()
}

export function searchTerm(raw: string) {
  return raw.trim().normalize('NFC').toLowerCase().replace(/\s+/g, ' ')
}
