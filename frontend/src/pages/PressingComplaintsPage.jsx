import { useMemo, useState } from 'react'
import { AddButton } from '../components/ActionButtons'
import AsyncContent from '../components/AsyncContent'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import Field, { controlClass } from '../components/Field'
import FormActions from '../components/FormActions'
import { CheckIcon, CopyIcon, RestoreIcon, SheetIcon, TrashIcon } from '../components/Icons'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import SearchInput from '../components/SearchInput'
import Segmented from '../components/Segmented'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import useConfirmAction from '../hooks/useConfirmAction'
import useDebouncedValue from '../hooks/useDebouncedValue'
import usePagedList from '../hooks/usePagedList'
import { pressingApi } from '../services/api'
import { copyText } from '../utils/clipboard'
import { parseApiError } from '../utils/errors'
import { formatDateTime } from '../utils/format'
import { Body } from './CircularsPage'

const PAGE_SIZE = 20
const TABS = [
  { value: 'pending', label: 'بانتظار التأكيد' },
  { value: 'confirmed', label: 'تم التأكيد' },
  { value: '', label: 'الكل' },
]

/** «إضافة شكوى»: a window to paste the call centre's message in; it is added as it is. */
function PasteForm({ onAdded, onCancel }) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function add(e) {
    e.preventDefault()
    if (!text.trim()) {
      setError('الصق نص الشكوى.')
      return
    }
    setSaving(true)
    try {
      await pressingApi.create({ text })
      setText('')
      setError('')
      toast.success('تمت إضافة الشكوى.')
      onAdded()
    } catch (err) {
      const parsed = parseApiError(err, 'تعذر إضافة الشكوى.')
      setError(parsed.fields.text || parsed.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={add} noValidate className="space-y-4">
      <Field id="pressing-text" label="نص الشكوى" error={error}>
        <textarea
          id="pressing-text"
          rows={10}
          autoFocus
          className={`${controlClass(error)} leading-relaxed`}
          value={text}
          placeholder={'الصق نص الشكوى هنا…\nشكوى رقم/…'}
          onChange={(e) => {
            setText(e.target.value)
            setError('')
          }}
        />
      </Field>
      <FormActions saving={saving} submitLabel="إضافة الشكوى" onCancel={onCancel} />
    </form>
  )
}

/** One complaint: its message as it came, «نسخ النص» and «تم التأكيد». */
function PressingCard({ item, terms, canEdit, onConfirm, onDelete }) {
  const [copied, setCopied] = useState(false)
  const confirmed = item.confirmed
  const { number, category } = item.parts || {}
  async function copy() {
    try {
      await copyText(item.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked: the text stays selectable
    }
  }
  return (
    <li className={`card relative overflow-hidden p-4 sm:p-5 ${confirmed ? '' : 'border-danger-600/30'}`}>
      <span className={`absolute inset-y-0 start-0 w-1 ${confirmed ? 'bg-brand-500' : 'bg-danger-600'}`} aria-hidden="true" />
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[1.05rem] font-bold text-ink">
              شكوى رقم <span className="num">{number}</span>
            </h3>
            {category && <span className="badge bg-canvas text-ink ring-1 ring-line">{category}</span>}
            <span
              className={`badge ${confirmed ? 'bg-brand-50 text-accent-700 ring-1 ring-brand-100' : 'bg-danger-50 text-accent-danger-700 ring-1 ring-danger-100'}`}
            >
              {confirmed ? 'تم التأكيد' : 'بانتظار التأكيد'}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">
            أُضيفت {formatDateTime(item.created_at)}
            {item.created_by_name && ` بواسطة ${item.created_by_name}`}
          </p>
        </div>
        {canEdit && (
          <button type="button" className="row-actions icon-action icon-action-danger -mt-1 -me-1" aria-label={`حذف الشكوى ${number}`} title="حذف" onClick={() => onDelete(item)}>
            <TrashIcon className="h-[1.1rem] w-[1.1rem]" />
          </button>
        )}
      </div>

      <div className="mt-3 rounded-xl bg-canvas px-4 py-3">
        <Body text={item.text} terms={terms} />
      </div>

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn btn-secondary py-2" onClick={copy}>
          {copied ? <CheckIcon className="h-4 w-4 text-accent-600" /> : <CopyIcon className="h-4 w-4" />}
          {copied ? 'تم النسخ' : 'نسخ النص'}
        </button>
        {canEdit && (
          <button
            type="button"
            className={`btn py-2 ${confirmed ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => onConfirm(item, !confirmed)}
          >
            {confirmed ? <RestoreIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
            {confirmed ? 'إلغاء التأكيد' : 'تم التأكيد'}
          </button>
        )}
      </div>
    </li>
  )
}

/** «الشكاوى المستعجلة»: messages pasted as they came, confirmed once dealt with. Rights: those of «الشكاوى العاجلة». */
export default function PressingComplaintsPage() {
  const toast = useToast()
  const { can } = useAuth()
  const canEdit = can('urgent.edit')
  const canExport = can('urgent.export')
  const [tab, setTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const debounced = useDebouncedValue(search)
  const terms = useMemo(() => debounced.trim().split(/\s+/).filter(Boolean), [debounced])

  const filters = useMemo(() => {
    const f = {}
    if (tab) f.status = tab
    if (debounced.trim()) f.search = debounced.trim()
    return f
  }, [tab, debounced])
  const params = useMemo(() => ({ ...filters, page, page_size: PAGE_SIZE }), [filters, page])
  const { data, loading, error, reload } = usePagedList(pressingApi.list, params)

  const deletion = useConfirmAction((item) => pressingApi.remove(item.id), {
    success: 'تم حذف الشكوى.',
    fallback: 'تعذر الحذف.',
    onDone: reload,
  })

  async function confirm(item, confirmed) {
    try {
      await pressingApi.confirm(item.id, confirmed)
      toast.success(confirmed ? 'تم تأكيد الشكوى.' : 'أُعيدت الشكوى إلى بانتظار التأكيد.')
      reload()
    } catch (err) {
      toast.error(parseApiError(err, 'تعذر تحديث الحالة.').message)
    }
  }

  const change = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  return (
    <div>
      <PageHeader title="الشكاوى المستعجلة" subtitle="أضف الشكوى بلصق نصها، ثم علّمها «تم التأكيد» بعد متابعتها.">
        {canExport && (
          <a className="btn btn-secondary" href={pressingApi.exportUrl(filters)}>
            <SheetIcon className="h-4 w-4" /> تصدير Excel
          </a>
        )}
        {canEdit && <AddButton onClick={() => setAdding(true)}>إضافة شكوى</AddButton>}
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented
          className="shrink-0 self-start"
          label="الحالة"
          value={tab}
          onChange={change(setTab)}
          options={TABS.map((t) => ({ ...t, badge: t.value === 'pending' ? data.pending_count : 0 }))}
        />
        <SearchInput
          className="flex-1"
          label="البحث في الشكاوى المستعجلة"
          placeholder="ابحث برقم الشكوى أو الاسم أو الجوال أو النوع…"
          value={search}
          onChange={(e) => change(setSearch)(e.target.value)}
        />
      </div>

      <AsyncContent
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={!data.results.length}
        empty={
          <EmptyState
            title={debounced.trim() ? 'لا توجد نتائج مطابقة' : tab === 'pending' ? 'لا توجد شكاوى بانتظار التأكيد' : 'لا توجد شكاوى'}
          />
        }
      >
        <ul className="stagger space-y-3">
          {data.results.map((item) => (
            <PressingCard key={item.id} item={item} terms={terms} canEdit={canEdit} onConfirm={confirm} onDelete={deletion.ask} />
          ))}
        </ul>
        <Pagination page={page} pageSize={PAGE_SIZE} count={data.count} onChange={setPage} />
      </AsyncContent>

      <Modal size="form" open={adding} title="إضافة شكوى مستعجلة" onClose={() => setAdding(false)}>
        {adding && (
          <PasteForm
            onCancel={() => setAdding(false)}
            onAdded={() => {
              setAdding(false)
              setTab('pending')
              setPage(1)
              reload()
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        message="هل أنت متأكد من حذف هذه الشكوى؟"
        details={deletion.target ? `شكوى رقم ${deletion.target.parts?.number || ''}` : ''}
        busy={deletion.busy}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
      />
    </div>
  )
}
