import { CropList } from '@/components/Crops'
export const metadata = { title: 'All crops' }
export default function Page() {
  return (
    <div className="wrap page">
      <CropList />
    </div>
  )
}
