import { ProductDetail } from '@/components/Products'
import { catalog } from '@/lib/catalog'
import { notFound } from 'next/navigation'
import { live } from '@/lib/db'
type Props = { params: Promise<{ id: string }> }
async function entry({ params }: Props) {
  const { id: key } = await params
  return (await catalog()).products.find((x) => x.id === key)
}
export async function generateMetadata(props: Props) {
  const item = await entry(props)
  if (!item) return { title: live ? 'Unavailable' : 'Product preview', robots: { index: false } }
  const title = item.brand_name || item.active_ingredient
  return {
    title,
    description:
      item.description?.slice(0, 160) ||
      title + ' · Crop compatibility, registered uses and safety guidance.',
  }
}
export default async function Page(props: Props) {
  const item = await entry(props)
  if (!item && live) notFound()
  const { id: key } = await props.params
  return <ProductDetail id={item?.id || key} />
}
