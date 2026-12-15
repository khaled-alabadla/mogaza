import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const auth = { perms: new Set(['urgent.view', 'urgent.edit', 'urgent.export']) }
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ can: (k) => auth.perms.has(k) }) }))
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('../services/api', () => ({
  pressingApi: {
    list: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
    confirm: vi.fn(),
    exportUrl: (params) => `/api/pressing-complaints/export/?${new URLSearchParams(params)}`,
  },
}))

const { pressingApi } = await import('../services/api')
const { default: PressingComplaintsPage } = await import('../pages/PressingComplaintsPage')

const TEXT = 'شكوى رقم/64453\nصرف صحي - مصافي مياه امطار\nالمواطن/ أحمد محمد سالم\nرقم الجوال: 0599000101\n*أفاد المواطن بانسداد المصافي*'
const ITEM = {
  id: 3,
  text: TEXT,
  parts: { number: '64453', category: 'صرف صحي - مصافي مياه امطار' },
  confirmed: false,
  created_at: '2026-12-15T10:00:00+02:00',
  created_by_name: 'محرر',
}
const page = (results) => ({ count: results.length, results, next: null, previous: null, pending_count: 1 })
const renderPage = () =>
  render(
    <MemoryRouter>
      <PressingComplaintsPage />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  auth.perms = new Set(['urgent.view', 'urgent.edit', 'urgent.export'])
  pressingApi.list.mockResolvedValue(page([ITEM]))
})

describe('PressingComplaintsPage («الشكاوى المستعجلة»)', () => {
  it('shows the message as it came, waiting for confirmation, with the Excel export', async () => {
    renderPage()
    const card = (await screen.findByRole('heading', { name: 'شكوى رقم 64453' })).closest('li')
    expect(within(card).getByText('بانتظار التأكيد')).toBeInTheDocument()
    expect(within(card).getByText('أفاد المواطن بانسداد المصافي')).toBeInTheDocument() // *…* in bold
    expect(within(card).getByRole('link', { name: '0599000101' })).toBeInTheDocument()
    expect(pressingApi.list.mock.calls[0][0]).toMatchObject({ status: 'pending', page: 1 })
    expect(screen.getByRole('link', { name: /تصدير Excel/ })).toHaveAttribute('href', '/api/pressing-complaints/export/?status=pending')
  })

  it('pasting the text adds it; a refused text says why', async () => {
    pressingApi.create.mockRejectedValueOnce({ response: { status: 400, data: { text: ['لم نتعرف على هذا النص.'] } } })
    pressingApi.create.mockResolvedValueOnce(ITEM)
    renderPage()
    await screen.findByRole('heading', { name: 'شكوى رقم 64453' })
    expect(screen.queryByLabelText('نص الشكوى')).not.toBeInTheDocument() // only in the window
    await userEvent.click(screen.getByRole('button', { name: 'إضافة شكوى' }))
    const dialog = screen.getByRole('dialog', { name: 'إضافة شكوى مستعجلة' })
    const box = within(dialog).getByLabelText('نص الشكوى')
    expect(box).toHaveAttribute('placeholder', 'الصق نص الشكوى هنا…\nشكوى رقم/…')
    await userEvent.click(box)
    await userEvent.paste(TEXT)
    await userEvent.click(within(dialog).getByRole('button', { name: 'إضافة الشكوى' }))
    expect(await within(dialog).findByText('لم نتعرف على هذا النص.')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'إضافة الشكوى' }))
    expect(pressingApi.create).toHaveBeenLastCalledWith({ text: TEXT })
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('«نسخ النص» copies the whole message, «تم التأكيد» confirms it', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    pressingApi.confirm.mockResolvedValue({ ...ITEM, confirmed: true })
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'نسخ النص' }))
    expect(writeText).toHaveBeenCalledWith(TEXT)
    await user.click(screen.getByRole('button', { name: 'تم التأكيد' }))
    expect(pressingApi.confirm).toHaveBeenCalledWith(3, true)
  })

  it('without edit rights: read and copy only', async () => {
    auth.perms = new Set(['urgent.view'])
    renderPage()
    await screen.findByRole('heading', { name: 'شكوى رقم 64453' })
    expect(screen.getByRole('button', { name: 'نسخ النص' })).toBeInTheDocument()
    for (const name of ['تم التأكيد', 'إضافة شكوى', /حذف/]) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('نص الشكوى')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /تصدير Excel/ })).not.toBeInTheDocument()
  })
})
