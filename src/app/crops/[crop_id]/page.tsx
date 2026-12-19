import { CropDetail } from '@/components/Crops'
import { catalog } from '@/lib/catalog'
import { notFound } from 'next/navigation'
import { live } from '@/lib/db'
type Props = { params: Promise<{ crop_id: string }> }
async function entry({ params }: Props) {
  const { crop_id: key } = await params
  return (await catalog()).crops.find((x) => x.crop_id === key.replaceAll('-', '_'))
}
export async function generateMetadata(props: Props) {
  const item = await entry(props)
  if (!item) return { title: live ? 'Unavailable' : 'Crop preview', robots: { index: false } }
  const title = item.name_en
  return {
    title,
    description:
      item.description?.slice(0, 160) ||
      title + ' · Crop diseases, pests, weeds and protection options.',
  }
}
export default async function Page(props: Props) {
  const item = await entry(props)
  if (!item && live) notFound()
  const { crop_id: key } = await props.params
  return <CropDetail id={item?.crop_id || key.replaceAll('-', '_')} />
}
