// The calligraphic font is only used on this page.
import '@fontsource/aref-ruqaa/700.css'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo-320.webp'
import Credits from '../components/Credits'
import Field, { controlClass } from '../components/Field'
import { IntroVideoButton } from '../components/IntroVideo'
import FormAlert from '../components/FormAlert'
import { ArrowLeftIcon, EyeIcon, EyeOffIcon, LockIcon, UserIcon } from '../components/Icons'
import LoadingState from '../components/LoadingState'
import { useAuth } from '../context/AuthContext'
import useFormSubmit from '../hooks/useFormSubmit'
import usePageTitle from '../utils/pageTitle'
import LiquidBlob from '../components/LiquidBlob'
import { useText } from '../context/ContentContext'

function Ornament() {
  return (
    <div className="flex items-center justify-center gap-3" aria-hidden="true">
      <span className="h-px w-12 bg-gradient-to-l from-brand-600/50 to-transparent sm:w-20" />
      <span className="h-2 w-2 rotate-45 bg-brand-500/50" />
      <span className="h-2.5 w-2.5 rotate-45 bg-brand-600" />
      <span className="h-2 w-2 rotate-45 bg-brand-500/50" />
      <span className="h-px w-12 bg-gradient-to-r from-brand-600/50 to-transparent sm:w-20" />
    </div>
  )
}

export default function LoginPage() {
  const { login, isAuthenticated, loading, publicSearch } = useAuth()
  usePageTitle('تسجيل الدخول')
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const { errors, formError, saving: submitting, submit } = useFormSubmit('تعذر تسجيل الدخول.')
  const [showPassword, setShowPassword] = useState(false)
  const quote1 = useText('login.quote1')
  const quote2 = useText('login.quote2')
  const welcome = useText('login.welcome')
  const subtitle = useText('login.subtitle')

  const from = location.state?.from?.pathname || '/'

  if (loading) return <LoadingState />
  if (isAuthenticated) return <Navigate to={from} replace />

  function handleSubmit(e) {
    e.preventDefault()
    const clientErrors = {}
    if (!username.trim()) clientErrors.username = 'يرجى إدخال اسم المستخدم.'
    if (!password) clientErrors.password = 'يرجى إدخال كلمة المرور.'
    submit(
      clientErrors,
      async () => {
        await login(username.trim(), password)
        navigate(from, { replace: true })
      },
      { onError: () => setPassword('') },
    )
  }

  return (
    <div className="light-scope relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas p-3 sm:p-6">
      <div className="login-bubble -top-24 -right-20 h-72 w-72" aria-hidden="true" />
      <div className="login-bubble -bottom-28 -left-24 h-80 w-80 [animation-delay:-4s]" aria-hidden="true" />

      <div className="login-card relative grid w-full max-w-5xl overflow-hidden rounded-[2.5rem] bg-brand-700 text-white shadow-[0_40px_90px_-40px_rgb(14_61_46/0.7)] lg:min-h-[35rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="login-bubble -top-16 -right-10 h-44 w-44 bg-white/5" aria-hidden="true" />

        {/* the form, on the dark green */}
        <main className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-12">
          <div className="mb-7">
            <h1 className="text-3xl font-semibold">{welcome}</h1>
            <p className="mt-2 text-sm text-white/70">{subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="login-form">
            <div className="space-y-5">
              <FormAlert message={formError} className="rounded-2xl px-4 py-3" />

              <Field id="username" label="اسم المستخدم" error={errors.username}>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-white/60">
                    <UserIcon className="h-5 w-5" />
                  </span>
                  <input
                    id="username"
                    type="text"
                    dir="ltr"
                    className={`${controlClass(errors.username, 'login-input')} pr-11 text-right`}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoFocus
                    aria-invalid={Boolean(errors.username)}
                  />
                </div>
              </Field>

              <Field id="password" label="كلمة المرور" error={errors.password}>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-white/60">
                    <LockIcon className="h-5 w-5" />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    className={`${controlClass(errors.password, 'login-input')} pr-11 pl-11 text-right`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 left-0 flex w-11 items-center justify-center rounded-l-2xl text-white/60 transition-colors hover:text-white"
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
              </Field>

              <button
                type="submit"
                className="group btn w-full bg-white py-3.5 text-base text-brand-800 hover:bg-brand-50"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-700/30 border-t-brand-700" />
                    جارٍ تسجيل الدخول…
                  </>
                ) : (
                  <>
                    تسجيل الدخول
                    <ArrowLeftIcon className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                  </>
                )}
              </button>
            </div>
          </form>

          {publicSearch && (
            <p className="mt-5 text-sm">
              <button type="button" className="font-medium text-white/85 hover:text-white hover:underline" onClick={() => navigate('/search')}>
                البحث بدون تسجيل دخول
              </button>
            </p>
          )}

          <div className="mt-6">
            <IntroVideoButton />
          </div>

          <Credits tone="dark" className="mt-8 lg:hidden" />
        </main>

        {/* the dedication "أثرٌ جميل ... قبل الرحيل" on the liquid light panel */}
        <aside className="relative order-first flex min-h-[19rem] flex-col items-center justify-center px-6 py-10 text-center lg:order-none lg:min-h-0 lg:pr-[15%] lg:pl-8 xl:pr-[22%] xl:pl-10">
          <LiquidBlob />
          <div className="relative flex flex-col items-center">
            <div className="login-float rounded-full bg-brand-50 p-5 ring-8 ring-brand-50/60 lg:p-6">
              <img src={logo} alt="شعار بلدية غزة" className="h-20 w-auto lg:h-28" width="87" height="160" decoding="async" />
            </div>
            <figure className="mt-6 lg:mt-8">
              <blockquote className="font-ruqaa leading-tight" lang="ar">
                <p className="quote-reveal text-4xl text-brand-800 sm:text-5xl lg:text-6xl">{quote1}</p>
                <div className="quote-reveal my-2 lg:my-4">
                  <Ornament />
                </div>
                <p className="quote-reveal-late text-3xl text-brand-600 sm:text-4xl lg:text-5xl">{quote2}</p>
              </blockquote>
            </figure>
            <Credits tone="light" className="mt-8 hidden w-full max-w-sm lg:flex" />
          </div>
        </aside>
      </div>
    </div>
  )
}
