import { Link } from 'react-router-dom'
import { ArrowLeftIcon } from '../components/Icons'
import usePageTitle from '../utils/pageTitle'

export default function NotFoundPage() {
  usePageTitle('الصفحة غير موجودة')
  return (
    <div className="relative mx-auto max-w-lg overflow-hidden rounded-[2rem] bg-brand-800 px-6 py-14 text-center text-white">
      <div className="relative">
        <p className="num text-7xl font-bold tracking-tight text-brand-100">404</p>
        <h1 className="mt-3 text-2xl font-bold">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm text-white/75">الرابط الذي طلبته غير صحيح أو تم نقله.</p>
        <Link to="/" className="btn mt-7 bg-surface text-accent-800 hover:bg-brand-50">
          العودة إلى البحث <ArrowLeftIcon className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
