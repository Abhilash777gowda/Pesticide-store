import type { Metadata } from 'next'
import '@fontsource-variable/inter'
import './globals.css'
import './catalog.css'
import { catalog } from '@/lib/catalog'
import { live } from '@/lib/db'
import { Store } from '@/components/Store'
export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const shop = (await catalog()).shop_settings[0].shop_name
  return {
    title: { default: 'Crop Doctor | ' + shop, template: '%s | ' + shop },
    description:
      'Find crop issues, review registered plant protection products, calculate spray tank quantities and request shop pickup in India.',
    icons: { icon: '/mark.svg' },
    robots: live ? undefined : { index: false, follow: false },
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL
      ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
      : undefined,
  }
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Store initial={await catalog()} local={!live}>
          {children}
        </Store>
      </body>
    </html>
  )
}
