import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ptBR from './ptBR'
import enIE from './enIE'
import { landingEn, landingPt } from './landing'

i18n.use(initReactI18next).init({
  resources: {
    'pt-BR': { translation: { ...ptBR, landing: landingPt } },
    'en-IE': { translation: { ...enIE, landing: landingEn } },
  },
  lng: 'pt-BR',
  fallbackLng: 'pt-BR',
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
