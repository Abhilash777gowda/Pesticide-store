import type { Metadata } from 'next'
import '@fontsource-variable/inter'
import '@fontsource-variable/noto-sans-kannada'
import './globals.css'
import './catalog.css'
import './karnataka.css'
import { catalog } from '@/lib/catalog'
import { live } from '@/lib/db'
import { Store } from '@/components/Store'
export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const shop = (await catalog()).shop_settings[0].shop_name
  return {
    title: { default: 'ಬೆಳೆ ವೈದ್ಯ · Crop Doctor | ' + shop, template: '%s | ' + shop },
    description:
      'ಕರ್ನಾಟಕದ ರೈತರಿಗೆ ಬೆಳೆ, ಕೀಟ ಮತ್ತು ರೋಗಗಳ ಚಿತ್ರ ಮಾರ್ಗದರ್ಶಿ. Explore crops, calculate tank quantities and request pickup in K.R. Pet, Mandya, Karnataka.',
    icons: { icon: { url: '/hf-icon.png', type: 'image/png', sizes: '64x64' } },
    robots: live ? undefined : { index: false, follow: false },
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL
      ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
      : undefined,
  }
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kn">
      <body>
        <Store initial={await catalog()} local={!live}>
          {children}
        </Store>
      </body>
    </html>
  )
}
