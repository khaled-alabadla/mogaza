import { useMemo, useState } from 'react'
import { AddButton } from '../components/ActionButtons'
import AsyncContent from '../components/AsyncContent'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import Field, { controlClass } from '../components/Field'
import FormActions from '../components/FormActions'
import { AlertIcon, CheckIcon, EditIcon, RestoreIcon, SheetIcon, TrashIcon } from '../components/Icons'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import RecordForm from '../components/RecordForm'
import RowTitle from '../components/RowTitle'
import SearchInput from '../components/SearchInput'
import Segmented from '../components/Segmented'
import { useAuth } from '../context/AuthContext'
import { useText } from '../context/ContentContext'
import { useToast } from '../context/ToastContext'
import useConfirmAction from '../hooks/useConfirmAction'
import useDebouncedValue from '../hooks/useDebouncedValue'
import usePagedList from '../hooks/usePagedList'
import { urgentApi } from '../services/api'
import { parseApiError } from '../utils/errors'
import { parseUrgentMessage } from '../utils/urgentMessage'

const PAGE_SIZE = 25

const STATUS_TABS = [
  { value: 'unresolved', label: 'لم يتم الحل' },
  { value: 'resolved', label: 'تم الحل' },
  { value: '', label: 'الكل' },
]

/**
 * The main types (the part of «نوع الشكوى» before the dash) as chips with their counts. The chosen one stays
 * listed even when nothing of it is left, so it can always be left again.
 */
function TypeChips({ types, value, onChange }) {
  const listed = value && !types.some((t) => t.name === value) ? [...types, { name: value, count: 0 }] : types
  if (!listed.length) return null
  return (
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="تصفية حسب النوع">
      {[{ name: '' }, ...listed].map(({ name, count }) => {
        const active = name === value
        return (
          <button
            key={name || 'all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(name)}
            className={`tap flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              active ? 'bg-brand-700 text-white shadow-sm' : 'bg-surface text-muted ring-1 ring-line hover:text-ink'
            }`}
          >
            {name || 'كل الأنواع'}
            {count !== undefined && (
              <span className={`num min-w-5 rounded-full px-1.5 text-center text-xs leading-5 ${active ? 'bg-white/20' : 'bg-canvas'}`}>{count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** The form (three to a row on wide screens). «مقدمة منذ» is typed in days; the server keeps the date. */
const FIELDS = [
  { name: 'number', label: 'رقم الشكوى', maxLength: 50, numeric: true, inputMode: 'numeric', third: true },
  { name: 'name', label: 'اسم مقدم الشكوى', maxLength: 150, third: true },
  { name: 'category', label: 'نوع الشكوى', maxLength: 150, third: true },
  { name: 'phone', label: 'رقم الجوال', maxLength: 16, numeric: true, inputMode: 'tel', third: true, placeholder: '0599123456' },
  { name: 'submitted_days_ago', label: 'مقدمة منذ (يوم)', maxLength: 4, numeric: true, inputMode: 'numeric', third: true, placeholder: '3' },
  { name: 'notes', label: 'العنوان', maxLength: 3000, multiline: true, rows: 3 },
]

/** Adding, first step: the message of مركز خدمات الجمهور is pasted, and fills the form shown next. */
function PasteMessage({ onParsed, onManual, onCancel }) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!message.trim()) {
      setError('الصق نص الشكوى أولاً.')
      return
    }
    const fields = parseUrgentMessage(message)
    if (!fields) {
      setError('لم نتعرف على هذا النص. تأكد أنه نص الشكوى كاملاً، أو أدخل البيانات يدوياً.')
      return
    }
    onParsed(fields)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field id="urgent-message" label="نص الشكوى" error={error}>
        <textarea
          id="urgent-message"
          rows={9}
          autoFocus
          className={`${controlClass(error)} leading-relaxed`}
          value={message}
          placeholder={'شكوى رقم/…\nنوع الشكوى\nالعنوان\nالمواطن/ …\nرقم الجوال: …\n\nمقدمة منذ: … يوم'}
          onChange={(e) => {
            setMessage(e.target.value)
            setError('')
          }}
        />
      </Field>
      <button type="button" className="text-sm font-semibold text-accent-700 hover:underline" onClick={onManual}>
        إدخال البيانات يدوياً
      </button>
      <FormActions submitLabel="تعبئة الحقول" onCancel={onCancel} />
    </form>
  )
}

/** «منذ 3 أيام» with Arabic number agreement. */
export function ageText(days) {
  if (days === null || days === undefined) return '—'
  if (days <= 0) return 'اليوم'
  if (days === 1) return 'منذ يوم'
  if (days === 2) return 'منذ يومين'
  if (days <= 10) return `منذ ${days} أيام`
  return `منذ ${days} يوماً`
}

/** The older the complaint, the warmer its colour (a week or more is red). */
function ageTone(days) {
  if (days === null || days === undefined) return 'bg-gray-100 text-muted'
  if (days >= 7) return 'bg-danger-50 text-accent-danger-700 ring-1 ring-danger-100'
  if (days >= 3) return 'bg-gold-100 text-accent-gold ring-1 ring-gold-400/40'
  return 'bg-brand-50 text-accent-700 ring-1 ring-brand-100'
}

const toDays = (value) => {
  const digits = String(value ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim()
  return digits === '' ? null : Number(digits)
}

function Detail({ label, children, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold break-words text-ink">{children || <span className="font-normal text-gray-300">—</span>}</dd>
    </div>
  )
}

const isResolved = (item) => item.status === 'resolved'

function AgeBadge({ item }) {
  if (item.age_days === null || item.age_days === undefined) return null
  return <span className={`badge ${isResolved(item) ? 'bg-gray-100 text-muted' : ageTone(item.age_days)}`}>{ageText(item.age_days)}</span>
}

function Phone({ number, className = '' }) {
  return (
    <a href={`tel:${number}`} className={`hit num hover:text-accent-700 hover:underline ${className}`}>
      {number}
    </a>
  )
}

function ResolvedButton({ item, onToggle, className = '' }) {
  const resolved = isResolved(item)
  return (
    <button
      type="button"
      className={`btn py-2 ${resolved ? 'btn-secondary' : 'border-brand-100 bg-brand-50 text-accent-700 hover:bg-brand-100'} ${className}`}
      onClick={() => onToggle(item, !resolved)}
    >
      {resolved ? <RestoreIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
      {resolved ? 'إرجاع إلى «لم يتم الحل»' : 'تم الحل'}
    </button>
  )
}

/** One urgent complaint, in short: its number and type, how old it is, who and where. */
function UrgentRow({ item, canEdit, onOpen, onToggle, onEdit, onDelete }) {
  const resolved = isResolved(item)
  return (
    <li className="card card-lift relative overflow-hidden p-4 sm:flex sm:items-center sm:gap-5 sm:p-5">
      <span className={`absolute inset-y-0 start-0 w-1 ${resolved ? 'bg-brand-500' : 'bg-danger-600'}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <RowTitle onOpen={() => onOpen(item)}>
              {item.category || 'شكوى عاجلة'}
            </RowTitle>
            {item.number && <span className="num text-sm font-semibold text-muted">{item.number}</span>}
            <AgeBadge item={item} />
            {resolved && <span className="badge bg-brand-50 text-accent-700 ring-1 ring-brand-100">تم الحل</span>}
          </div>
          {canEdit && (
            <div className="row-actions relative z-10 -mt-1 -me-1 flex shrink-0 gap-0.5">
              <button type="button" className="icon-action" aria-label="تعديل" title="تعديل" onClick={() => onEdit(item)}>
                <EditIcon className="h-[1.1rem] w-[1.1rem]" />
              </button>
              <button type="button" className="icon-action icon-action-danger" aria-label="حذف" title="حذف" onClick={() => onDelete(item)}>
                <TrashIcon className="h-[1.1rem] w-[1.1rem]" />
              </button>
            </div>
          )}
        </div>
        <div className="mt-2">
          <div className="min-w-0 text-sm text-muted">
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              {item.name && <span className="font-semibold text-ink">{item.name}</span>}
              {item.phone && <Phone number={item.phone} className="relative z-10" />}
            </p>
            {item.notes && <p className="mt-1.5 line-clamp-2 leading-6">{item.notes}</p>}
          </div>
        </div>
      </div>
      {canEdit && <ResolvedButton item={item} onToggle={onToggle} className="relative z-10 mt-3 sm:mt-0 sm:shrink-0" />}
    </li>
  )
}

/** Every field of one urgent complaint, beside the list. */
function UrgentDetails({ item }) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-5">
      <Detail label="رقم الشكوى">{item.number && <span className="num">{item.number}</span>}</Detail>
      <Detail label="مقدمة منذ">{item.age_days !== null && item.age_days !== undefined && <AgeBadge item={item} />}</Detail>
      <Detail label="اسم مقدم الشكوى">{item.name}</Detail>
      <Detail label="رقم الجوال">{item.phone && <Phone number={item.phone} className="text-accent-700" />}</Detail>
      <Detail label="نوع الشكوى" className="col-span-full">
        {item.category}
      </Detail>
      {item.notes && (
        <div className="col-span-full">
          <dt className="text-xs text-muted">العنوان</dt>
          <dd className="mt-1.5 rounded-2xl bg-canvas px-4 py-3 leading-8 whitespace-pre-line text-ink">{item.notes}</dd>
        </div>
      )}
    </dl>
  )
}

/** «الشكاوى العاجلة»: complaints followed up until they are resolved (oldest first). */
export default function UrgentComplaintsPage() {
  const toast = useToast()
  const { can } = useAuth()
  const canEdit = can('urgent.edit')
  const canExport = can('urgent.export')
  const title = useText('urgent.title') || 'الشكاوى العاجلة'
  const subtitle = useText('urgent.subtitle')
  const [tab, setTab] = useState('unresolved')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('') // the main type, '' = all of them
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null) // { item | null, pasting, fields (read from the message) }
  const [openId, setOpenId] = useState(null) // the complaint whose details are shown beside the list
  const debounced = useDebouncedValue(search)

  const filters = useMemo(() => {
    const f = {}
    if (tab) f.status = tab
    if (debounced.trim()) f.search = debounced.trim()
    if (type) f.type = type
    return f
  }, [tab, debounced, type])
  const params = useMemo(() => ({ ...filters, page, page_size: PAGE_SIZE }), [filters, page])
  const { data, loading, error, reload } = usePagedList(urgentApi.list, params)

  const changeFilter = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const deletion = useConfirmAction((item) => urgentApi.remove(item.id), {
    success: 'تم حذف الشكوى.',
    fallback: 'تعذر الحذف.',
    onDone: reload,
  })

  async function save(payload) {
    const body = { ...payload, submitted_days_ago: toDays(payload.submitted_days_ago) }
    if (editing.item) {
      await urgentApi.update(editing.item.id, body)
      toast.success('تم حفظ التعديلات.')
    } else {
      await urgentApi.create(body)
      toast.success('تمت إضافة الشكوى العاجلة.')
    }
    setEditing(null)
    reload()
  }

  async function toggleResolved(item, resolved) {
    try {
      await urgentApi.markResolved([item.id], resolved)
      toast.success(resolved ? 'تم تعليم الشكوى «تم الحل».' : 'أُعيدت الشكوى إلى «لم يتم الحل».')
      reload()
    } catch (err) {
      toast.error(parseApiError(err, 'تعذر تحديث الحالة.').message)
    }
  }

  const openAdd = () => setEditing({ item: null, pasting: true })
  const addButton = canEdit ? <AddButton onClick={openAdd}>إضافة شكوى عاجلة</AddButton> : null
  const searching = Boolean(debounced.trim())
  const opened = data.results.find((i) => i.id === openId) // closes by itself when the complaint leaves the list
  const initial = editing?.item
    ? { ...editing.item, submitted_days_ago: String(editing.item.age_days ?? '') }
    : editing?.fields || {}

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle}>
        {canExport && (
          <a className="btn btn-secondary" href={urgentApi.exportUrl(filters)}>
            <SheetIcon className="h-4 w-4" /> تصدير Excel
          </a>
        )}
        {addButton}
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented
          className="shrink-0 self-start"
          label="حالة الشكوى"
          value={tab}
          onChange={(value) => changeFilter(setTab)(value)}
          options={STATUS_TABS.map((t) => ({ ...t, badge: t.value === 'unresolved' ? data.unresolved_count : 0 }))}
        />
        <SearchInput
          className="flex-1"
          label="البحث في الشكاوى العاجلة"
          placeholder="ابحث برقم الشكوى أو الاسم أو الجوال أو النوع…"
          value={search}
          onChange={(e) => changeFilter(setSearch)(e.target.value)}
        />
      </div>

      <TypeChips types={data.types || []} value={type} onChange={changeFilter(setType)} />

      <AsyncContent
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={!data.results.length}
        empty={
          <EmptyState
            icon={AlertIcon}
            title={searching || type ? 'لا توجد نتائج مطابقة' : tab === 'unresolved' ? 'لا توجد شكاوى عاجلة بانتظار الحل' : 'لا توجد شكاوى'}
            action={addButton}
          />
        }
      >
        <ul className="stagger space-y-3">
          {data.results.map((item) => (
            <UrgentRow
              key={item.id}
              item={item}
              canEdit={canEdit}
              onOpen={(i) => setOpenId(i.id)}
              onToggle={toggleResolved}
              onEdit={(i) => setEditing({ item: i })}
              onDelete={deletion.ask}
            />
          ))}
        </ul>
        <Pagination page={page} pageSize={PAGE_SIZE} count={data.count} onChange={setPage} />
      </AsyncContent>

      <Modal
        size="side"
        open={Boolean(opened)}
        title={opened?.number ? `شكوى رقم ${opened.number}` : 'شكوى عاجلة'}
        onClose={() => setOpenId(null)}
        footer={
          opened && canEdit ? (
            <>
              <ResolvedButton item={opened} onToggle={toggleResolved} />
              <button type="button" className="btn btn-secondary py-2" onClick={() => (setOpenId(null), setEditing({ item: opened }))}>
                <EditIcon className="h-4 w-4" /> تعديل
              </button>
              <button type="button" className="btn btn-ghost-danger ms-auto py-2" onClick={() => (setOpenId(null), deletion.ask(opened))}>
                <TrashIcon className="h-4 w-4" /> حذف
              </button>
            </>
          ) : null
        }
      >
        {opened && <UrgentDetails item={opened} />}
      </Modal>

      <Modal size="form" open={Boolean(editing)} title={editing?.item ? 'تعديل الشكوى العاجلة' : 'إضافة شكوى عاجلة'} onClose={() => setEditing(null)}>
        {editing?.pasting && (
          <PasteMessage
            onParsed={(fields) => setEditing({ item: null, fields })}
            onManual={() => setEditing({ item: null })}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing && !editing.pasting && (
          <RecordForm
            key={editing.item?.id ?? 'new'}
            fields={FIELDS}
            initial={initial}
            submitLabel={editing.item ? 'حفظ التعديلات' : 'إضافة الشكوى'}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        message="هل أنت متأكد من حذف هذه الشكوى العاجلة؟"
        details={deletion.target ? [deletion.target.number, deletion.target.name].filter(Boolean).join('، ') : ''}
        busy={deletion.busy}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
      />
    </div>
  )
}
