import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAppSelector } from '../../store/hooks'
import {
  selectIsAuthenticated,
  selectNeedsPlan,
} from '../../store/slices/authSlice'
import { AuthModal } from '../../components/AuthModal'
import type { AuthIntent } from '../../components/AuthCardChrome'
import { PLANS } from '../../lib/plans'
import { trackEvent } from '../../lib/analytics'
import { campaignEventProperties } from '../../lib/campaign'
import { useTheme } from '../../hooks/useTheme'
import { localeForHostname } from '../../lib/domainLocale'

type OpenAuth = () => void
/** Which signup button was pressed, so Umami can tell them apart. */
type SignupPlace = 'nav' | 'hero' | 'pricing' | 'final'
type OpenSignup = (place: SignupPlace) => void

const isEnglishHost = () => localeForHostname() === 'en'
const landingText = (spanish: string, english: string) =>
  isEnglishHost() ? english : spanish

/* ── Inline icons (lucide-style) ──────────────────────────────── */
type IcoProps = { className?: string; size?: number }
const line = (
  size: number,
  className: string | undefined,
  children: React.ReactNode
) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
)
const Package = ({ className, size = 22 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
      <path d="m7.5 4.27 9 5.15" />
    </>
  )
const Link2 = ({ className, size = 22 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <path d="M9 17H7A5 5 0 0 1 7 7h2" />
      <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
      <line x1="8" x2="16" y1="12" y2="12" />
    </>
  )
const QrCode = ({ className, size = 22 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <rect width="5" height="5" x="3" y="3" rx="1" />
      <rect width="5" height="5" x="16" y="3" rx="1" />
      <rect width="5" height="5" x="3" y="16" rx="1" />
      <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
      <path d="M21 21v.01" />
      <path d="M12 7v3a2 2 0 0 1-2 2H7" />
      <path d="M3 12h.01" />
      <path d="M12 3h.01" />
      <path d="M12 16v.01" />
      <path d="M16 12h1" />
      <path d="M21 12v.01" />
      <path d="M12 21v-1" />
    </>
  )
const DollarSign = ({ className, size = 22 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </>
  )
const CircleCheck = ({ className, size = 20 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  )
const Check = ({ className, size = 18 }: IcoProps) =>
  line(size, className, <path d="M20 6 9 17l-5-5" />)
const Sparkles = ({ className, size = 14 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .962 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.962 0z" />
      <path d="M20 3v4" />
      <path d="M22 5h-4" />
      <path d="M4 17v2" />
      <path d="M5 18H3" />
    </>
  )
const ArrowRight = ({ className, size = 18 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  )
const Plus = ({ className, size = 20 }: IcoProps) =>
  line(
    size,
    className,
    <>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </>
  )

/* ── Data ─────────────────────────────────────────────────────── */
const features = () => [
  {
    Icon: Package,
    color: '#7C3AED',
    bg: '#EDE9FE',
    title: landingText('Catálogo de productos', 'Product catalog'),
    desc: landingText('Cargá productos, variantes, fotos y precios. Organizalos por categorías en minutos.', 'Add products, variants, photos, and prices. Organize everything by category in minutes.'),
  },
  {
    Icon: Link2,
    color: '#7C3AED',
    bg: '#EDE9FE',
    title: landingText('Lista de precios compartible', 'Shareable price list'),
    desc: landingText('Generá un link público o un QR para que tus clientes vean siempre la última versión.', 'Create a public link or QR code so customers always see the latest version.'),
  },
  {
    Icon: QrCode,
    color: '#0EA5E9',
    bg: '#BAE6FD',
    title: landingText('Códigos QR personalizados', 'Custom QR codes'),
    desc: landingText('Imprimí el QR para tu mostrador, catálogo impreso o redes sociales. Sin apps adicionales.', 'Print your QR code for your counter, printed catalog, or social media. No extra apps needed.'),
  },
  {
    Icon: DollarSign,
    color: '#F59E0B',
    bg: '#FEF3C7',
    title: landingText('Multimoneda y listas por cliente', 'Multiple currencies and customer lists'),
    desc: landingText('Mostrá precios en pesos, dólares o por canal de venta. Una lista distinta por cliente.', 'Show prices in different currencies or sales channels. Use a separate list for each customer.'),
  },
]

const steps = () => [
  [
    '1',
    landingText('Cargá tus productos', 'Add your products'),
    landingText('Importá tu lista o creala desde cero en pocos clics.', 'Import your list or create one from scratch in a few clicks.'),
  ],
  [
    '2',
    landingText('Generá tu link o QR', 'Create your link or QR code'),
    landingText('Activá el link público y descargá el QR para compartirlo.', 'Publish your link and download the QR code to share it.'),
  ],
  [
    '3',
    landingText('Compartí con tus clientes', 'Share with your customers'),
    landingText('Tus precios siempre actualizados, sin reimprimir nada.', 'Keep prices current without reprinting anything.'),
  ],
]

// Plan content is shared with the in-app billing cards (see lib/plans).
const planCta = () => landingText('Armá tu lista gratis', 'Start 14-day free trial')

const faqs = () => [
  [
    landingText('¿Necesito instalar algo en mi computadora?', 'Do I need to install anything?'),
    landingText('No. MiPrecio funciona 100% en el navegador y en el celular. Solo creás tu cuenta y empezás a cargar productos.', 'No. PricePanel runs entirely in your browser and on your phone. Create an account and start adding products.'),
  ],
  [
    landingText('¿Mis clientes necesitan registrarse para ver la lista?', 'Do my customers need to register?'),
    landingText('No. Tus clientes abren el link o escanean el QR y ven la lista pública sin crear cuenta.', 'No. They open the link or scan the QR code and see the public list without an account.'),
  ],
  [
    landingText('¿Puedo tener listas distintas por cliente o canal?', 'Can I create different lists for customers or channels?'),
    landingText('Sí. Podés manejar listas por cliente, mayorista, minorista o canal de venta, cada una con sus precios.', 'Yes. Create lists by customer, wholesale, retail, or sales channel, each with its own prices.'),
  ],
  [
    landingText('¿Cómo se actualizan los precios?', 'How do I update prices?'),
    landingText('Actualizás desde tu panel y el cambio se refleja inmediatamente en el link y el QR que ya compartiste.', 'Update them in your dashboard and the shared link and QR code reflect the changes immediately.'),
  ],
  [
    landingText('¿Hay límite de productos o usuarios?', 'Are there limits on products or users?'),
    landingText('Depende de tu plan. Micro incluye lo básico para empezar; Plus y Pro agregan más capacidad para operar con más listas, productos y equipo.', 'It depends on your plan. Micro has the essentials, while Plus and Pro add capacity for more lists, products, and teammates.'),
  ],
]

/* ── Page ─────────────────────────────────────────────────────── */
export function HomeScreen() {
  // Keep the public route on the same active theme token set as /admin.
  useTheme()
  const domainLocale = localeForHostname()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const needsPlan = useAppSelector(selectNeedsPlan)
  const navigate = useNavigate()
  const location = useLocation()
  const [authOpen, setAuthOpen] = useState(
    location.pathname === '/login' && !isAuthenticated
  )

  const [authIntent, setAuthIntent] = useState<AuthIntent>()

  const showAuth = (intent?: AuthIntent) => {
    if (isAuthenticated) {
      navigate(needsPlan ? '/plans' : '/admin')
      return
    }
    setAuthIntent(intent)
    setAuthOpen(true)
  }
  const openLogin: OpenAuth = () => showAuth('login')
  const openSignup: OpenSignup = (place) => {
    trackEvent('Clicked Signup CTA', { ...campaignEventProperties(), place })
    showAuth('signup')
  }

  // Smooth anchor scrolling while the landing is shown (scoped, restored on leave).
  useEffect(() => {
    const root = document.documentElement
    const prev = root.style.scrollBehavior
    const prevLanguage = root.lang
    root.style.scrollBehavior = 'smooth'
    root.lang = domainLocale
    return () => {
      root.style.scrollBehavior = prev
      root.lang = prevLanguage
    }
  }, [domainLocale])

  useSectionViews()

  // Already-logged-in users hitting /login (e.g. from the static landing's
  // "Iniciar sesión" link, which can't know the session) go straight to the panel.
  if (isAuthenticated && location.pathname === '/login') {
    return <Navigate to={needsPlan ? '/plans' : '/admin'} replace />
  }

  return (
    <main className="dash landing-page min-h-screen overflow-x-clip bg-white font-sans text-slate-900">
      <Navbar
        onAuth={openLogin}
        onSignup={() => openSignup('nav')}
        isAuthenticated={isAuthenticated}
      />
      <Hero onAuth={() => openSignup('hero')} />
      <Features />
      <HowItWorks />
      <ProductPreview />
      <Pricing onAuth={() => openSignup('pricing')} />
      <Faq />
      <FinalCta onAuth={() => openSignup('final')} />
      <Footer />
      <BackToTop />
      <AuthModal
        open={authOpen}
        intent={authIntent}
        onClose={() => {
          setAuthOpen(false)
          if (location.pathname === '/login') navigate('/', { replace: true })
        }}
      />
    </main>
  )
}

/** Sections whose arrival we count, to see how far visitors read. */
const TRACKED_SECTIONS = ['funciones', 'precios', 'faq'] as const

/** Sends «Viewed Landing Section» once per section the visitor scrolls to. */
function useSectionViews() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const seen = new Set<string>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const section = entry.target.id
          if (!entry.isIntersecting || seen.has(section)) continue
          seen.add(section)
          io.unobserve(entry.target)
          trackEvent('Viewed Landing Section', {
            ...campaignEventProperties(),
            section,
          })
        }
      },
      { threshold: 0.25 }
    )
    for (const id of TRACKED_SECTIONS) {
      const element = document.getElementById(id)
      if (element) io.observe(element)
    }
    return () => io.disconnect()
  }, [])
}

/** Floating button that scrolls back to the top once the user has scrolled down. */
function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 400)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <button
      type="button"
      aria-label={landingText('Volver arriba', 'Back to top')}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/80 bg-gradient-to-br from-[#2A1C66] to-[#6C43E8] text-white shadow-[0_18px_34px_-8px_rgba(16,9,34,0.95)] ring-4 ring-[#6C43E8]/30 transition-all duration-300 hover:-translate-y-1 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    </button>
  )
}

/** Fades + slides its content up the first time it scrolls into view. */
function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={`transition-all duration-700 ease-out ${shown ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'} ${className}`}
    >
      {children}
    </div>
  )
}

function SectionHead({
  eyebrow,
  title,
  subtitle,
  eyebrowColor = 'text-[#7C3AED]',
  inverted = false,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  eyebrowColor?: string
  inverted?: boolean
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-3.5 text-center">
      <p
        className={`text-[13px] font-bold uppercase tracking-[0.15em] ${eyebrowColor}`}
      >
        {eyebrow}
      </p>
      <h2
        className={`text-3xl font-extrabold leading-tight tracking-tight md:text-[42px] ${inverted ? 'text-white' : 'text-[#0F172A]'}`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`text-base ${inverted ? 'text-indigo-100' : 'text-[#64748B]'}`}
        >
          {subtitle}
        </p>
      )}
    </div>
  )
}

const navLinks = () => [
  ['#funciones', landingText('Funciones', 'Features')],
  ['#precios', landingText('Precios', 'Pricing')],
  ['#faq', landingText('Recursos', 'Resources')],
  ['/l/cafecitos', 'Demo'],
]

function Navbar({
  onAuth,
  onSignup,
  isAuthenticated,
}: {
  onAuth: OpenAuth
  onSignup: OpenAuth
  isAuthenticated: boolean
}) {
  const [open, setOpen] = useState(false)
  const isEnglishLanding = localeForHostname() === 'en'

  // Close the mobile menu once the viewport grows to the desktop layout.
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)')
    const sync = () => mql.matches && setOpen(false)
    mql.addEventListener('change', sync)
    return () => mql.removeEventListener('change', sync)
  }, [])

  // Lock background scroll and close on Escape while the menu is open.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl">
      <div className="relative z-10 mx-auto flex max-w-[1200px] items-center justify-between px-5 py-4 md:px-8">
        <a
          href="#"
          className="flex items-center"
          onClick={() => setOpen(false)}
        >
          {isEnglishLanding ? (
            <img
              src="/pricepanel-logo.png"
              alt="PricePanel"
              className="h-11 w-auto"
            />
          ) : (
            <img
              src="/miprecio-logo-white-pencil.webp"
              alt="MiPrecio"
              className="h-11 w-auto"
            />
          )}
        </a>

        {/* Desktop nav */}
        <div className="hidden items-center gap-7 lg:flex">
          <nav className="flex items-center gap-6 text-sm font-medium text-[#475569]">
            {navLinks().map(([href, label]) => (
              <a key={href} href={href} className="hover:text-[#7C3AED]">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={onAuth}
              className="landing-secondary-action cursor-pointer whitespace-nowrap rounded-[10px] border-[1.5px] border-[#7C3AED] px-[18px] py-2.5 text-sm font-bold text-[#7C3AED] hover:bg-[#F5F3FF]"
            >
              {isAuthenticated ? landingText('Mi panel', 'My dashboard') : landingText('Iniciar sesión', 'Sign in')}
            </button>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onSignup}
                className="landing-primary-action cursor-pointer whitespace-nowrap rounded-[10px] bg-gradient-to-br from-[#7C3AED] to-[#A855F7] px-[18px] py-2.5 text-sm font-semibold text-white hover:brightness-105"
              >
                {planCta()}
              </button>
            )}
          </div>
        </div>

        {/* Hamburger (below lg) */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? landingText('Cerrar menú', 'Close menu') : landingText('Abrir menú', 'Open menu')}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-[10px] text-[#0F172A] hover:bg-[#F5F3FF] lg:hidden"
        >
          {open ? (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden">
          {/* Transparent click-catcher (no dim, no blur — keeps the logo crisp) */}
          <button
            type="button"
            aria-label={landingText('Cerrar menú', 'Close menu')}
            onClick={() => setOpen(false)}
            className="fixed inset-0 top-0 z-0 cursor-default"
          />
          {/* Full-width dropdown attached to the header */}
          <nav className="animate-fade-in-down absolute inset-x-0 top-full z-10 origin-top border-b border-[#E2E8F0] bg-white shadow-[0_18px_36px_-18px_rgba(15,23,42,0.25)]">
            <div className="mx-auto max-w-[1200px] px-5 py-4 md:px-8">
              <p className="px-1 pb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#94A3B8]">
                {landingText('Navegación', 'Navigation')}
              </p>
              <div className="flex flex-col gap-0.5">
                {navLinks().map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-1 py-3 text-[15px] font-semibold text-[#334155] hover:text-[#7C3AED]"
                  >
                    {label}
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-[#CBD5E1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#7C3AED]"
                      aria-hidden="true"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </a>
                ))}
              </div>
              <div className="my-3 h-px bg-[#F1F5F9]" />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onAuth()
                  }}
                  className={`${isAuthenticated ? 'w-full' : 'flex-1'} whitespace-nowrap rounded-xl border-[1.5px] border-[#7C3AED] px-3 py-3 text-sm font-bold text-[#7C3AED] hover:bg-[#F5F3FF]`}
                >
                  {isAuthenticated ? landingText('Mi panel', 'My dashboard') : landingText('Iniciar sesión', 'Sign in')}
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      onSignup()
                    }}
                    className="flex-1 whitespace-nowrap rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#A855F7] px-3 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(124,58,237,0.6)] hover:brightness-105"
                  >
                    {planCta()}
                  </button>
                )}
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

function Hero({ onAuth }: { onAuth: OpenAuth }) {
  return (
    <section
      id="producto"
      className="scroll-mt-24 bg-[linear-gradient(135deg,#2E1065_0%,#5B21B6_45%,#7C3AED_85%,#A855F7_100%)] px-5 py-20 md:px-8 md:py-28"
    >
      <div className="mx-auto grid max-w-[1200px] items-center gap-16 lg:grid-cols-[560px_1fr]">
        <div className="flex flex-col gap-6">
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-white md:text-[58px]">
            {landingText('Tu lista de precios en un link.', 'Your price list in one link.')}
          </h1>
          <p className="max-w-xl text-pretty text-lg leading-relaxed text-[#DDD6FE]">
            {landingText('Cambiás un precio y lo ven todos al instante. Tus clientes abren el link o el QR, eligen y te mandan el pedido por WhatsApp con el total.', 'Change a price and everyone sees it instantly. Customers open the link or QR code, pick what they want, and send you the order on WhatsApp with the total.')}
          </p>
          <div className="flex flex-col items-start gap-3">
            <button
              type="button"
              onClick={onAuth}
              className="landing-primary-action flex items-center gap-2 rounded-xl bg-white px-[22px] py-3.5 text-[15px] font-semibold text-slate-950 shadow-[0_10px_24px_-6px_rgba(124,58,237,0.4)] hover:bg-violet-50"
            >
              {planCta()} <ArrowRight size={18} />
            </button>
            {/* The trial asks for no card: signup starts a 14-day Pro trial. */}
            <p className="text-sm font-medium text-[#DDD6FE]">
              {landingText('14 días gratis · Sin tarjeta · Hecho en Uruguay', '14 days free · No credit card')}
            </p>
            {!isEnglishHost() && (
              <p className="text-sm text-[#DDD6FE]/80">
                Después, desde {PLANS[0].price} por mes.
              </p>
            )}
          </div>
        </div>
        <HeroMockup />
      </div>
    </section>
  )
}

function HeroMockup() {
  // Spanish: Café Aurora on a phone, the page a shop's customer gets.
  if (!isEnglishHost())
    return (
      <div className="flex flex-col items-center gap-4">
        <PhoneMockup
          src="/template-preview/cafe-aurora"
          title="Lista de precios de ejemplo de Café Aurora"
          statusBar="#FFFFFF"
        />
        <p className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-white">
          <QrCode size={16} /> miprecio.app/p/cafe-aurora · café de ejemplo
        </p>
      </div>
    )
  return (
    <div className="relative mx-auto w-full max-w-[580px]">
      <MiniListPreview
        variant="wild-stem-verano"
        className="shadow-[0_28px_65px_-30px_rgba(0,0,0,0.8)]"
      />
      <div className="absolute -left-4 -top-4 flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] shadow-[0_8px_24px_-4px_rgba(15,23,42,0.15)]">
        <QrCode size={16} className="text-[#0F172A]" /> miprecio.app/p/acme
      </div>
    </div>
  )
}

type Feature = ReturnType<typeof features>[number]

function FeatureCard({ Icon, color, bg, title, desc }: Feature) {
  return (
    <article className="flex h-full flex-col gap-3.5 rounded-[20px] border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.08)]">
      <div
        className="flex h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: bg, color }}
      >
        <Icon size={22} />
      </div>
      <h3 className="text-lg font-bold text-[#0F172A]">{title}</h3>
      <p className="text-sm leading-relaxed text-[#475569]">{desc}</p>
    </article>
  )
}

function Features() {
  return (
    <section
      id="funciones"
      className="scroll-mt-24 bg-[#F5F3FF] px-5 py-24 md:px-8"
    >
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
        <SectionHead
          eyebrow={landingText('Funciones', 'Features')}
          title={landingText('Todo lo que tu negocio necesita para vender mejor.', 'Everything your business needs to sell better.')}
        />

        {/* Desktop: 2-column grid */}
        <Reveal className="hidden gap-6 md:grid md:grid-cols-2">
          {features().map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </Reveal>

        {/* Mobile: auto-advancing carousel */}
        <MobileCarousel>
          {features().map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </MobileCarousel>
      </div>
    </section>
  )
}

// Auto-advancing carousel shown only on mobile; siblings render a grid on md+.
function MobileCarousel({ children }: { children: React.ReactNode[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const count = children.length

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    // Only auto-advance while the carousel layout is visible (below md).
    const mql = window.matchMedia('(min-width: 768px)')
    let timer: ReturnType<typeof setInterval> | undefined

    const start = () => {
      if (timer || mql.matches) return
      timer = setInterval(() => {
        setActive((prev) => {
          const next = (prev + 1) % count
          const card = track.children[next] as HTMLElement | undefined
          // Scroll only the horizontal track, never the page.
          if (card)
            track.scrollTo({ left: card.offsetLeft, behavior: 'smooth' })
          return next
        })
      }, 3500)
    }
    const stop = () => {
      if (timer) clearInterval(timer)
      timer = undefined
    }
    const sync = () => (mql.matches ? stop() : start())

    sync()
    mql.addEventListener('change', sync)
    return () => {
      stop()
      mql.removeEventListener('change', sync)
    }
  }, [count])

  // Keep the dots in sync when the user swipes manually.
  const onScroll = () => {
    const track = trackRef.current
    if (!track) return
    const idx = Math.round(track.scrollLeft / track.clientWidth)
    setActive(Math.max(0, Math.min(count - 1, idx)))
  }

  const goTo = (i: number) => {
    const track = trackRef.current
    const card = track?.children[i] as HTMLElement | undefined
    if (track && card)
      track.scrollTo({ left: card.offsetLeft, behavior: 'smooth' })
    setActive(i)
  }

  return (
    <div className="md:hidden">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, i) => (
          <div key={i} className="w-full shrink-0 snap-center">
            {child}
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-center gap-2">
        {children.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={landingText(`Ir a la tarjeta ${i + 1}`, `Go to card ${i + 1}`)}
            onClick={() => goTo(i)}
            className={`h-2 rounded-full transition-all ${active === i ? 'w-6 bg-[#7C3AED]' : 'w-2 bg-[#C4B5FD]'}`}
          />
        ))}
      </div>
    </div>
  )
}

function StepCard({
  number,
  title,
  desc,
}: {
  number: string
  title: string
  desc: string
}) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-3xl border border-[#E2E8F0] bg-white p-8 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.08)]">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-2xl font-extrabold text-white shadow-[0_8px_18px_-4px_rgba(124,58,237,0.4)]">
        {number}
      </div>
      <h3 className="text-xl font-bold text-[#0F172A]">{title}</h3>
      <p className="leading-relaxed text-[#475569]">{desc}</p>
    </article>
  )
}

function HowItWorks() {
  return (
    <section className="bg-[#EDE9FE] px-5 py-24 md:px-8">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
        <SectionHead
          eyebrow={landingText('Cómo funciona', 'How it works')}
          title={landingText('Empezá en 3 pasos.', 'Get started in 3 steps.')}
          eyebrowColor="text-[#6D28D9]"
        />

        {/* Desktop: 3-column grid */}
        <Reveal className="hidden gap-6 md:grid md:grid-cols-3">
          {steps().map(([number, title, desc]) => (
            <StepCard key={number} number={number} title={title} desc={desc} />
          ))}
        </Reveal>

        {/* Mobile: auto-advancing carousel */}
        <MobileCarousel>
          {steps().map(([number, title, desc]) => (
            <StepCard key={number} number={number} title={title} desc={desc} />
          ))}
        </MobileCarousel>
      </div>
    </section>
  )
}

function ProductPreview() {
  const checks = [
    landingText('Sin necesidad de descargar apps.', 'No app downloads required.'),
    landingText('Compatible con móvil y escritorio.', 'Works on mobile and desktop.'),
    landingText('Personalizá colores y logo de tu marca.', 'Customize your brand colors and logo.'),
  ]
  return (
    <section className="bg-[linear-gradient(135deg,#FAF5FF_0%,#EDE9FE_100%)] px-5 py-24 md:px-8">
      <Reveal className="mx-auto grid max-w-[1200px] items-center gap-20 lg:grid-cols-[0.8fr_1fr]">
        <PhoneMockup />
        <div className="flex flex-col gap-5">
          <span className="w-fit rounded-full bg-[#EDE9FE] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#7C3AED]">
            {landingText('Para tus clientes', 'For your customers')}
          </span>
          <h2 className="text-3xl font-extrabold leading-tight text-[#0F172A] md:text-4xl">
            {landingText('Tus clientes ven una lista profesional, siempre actualizada.', 'Your customers see a professional list that is always current.')}
          </h2>
          <p className="text-base leading-relaxed text-[#475569]">
            {landingText('Compartí tu catálogo con un link o un QR y olvidate de mandar PDFs desactualizados por WhatsApp. Tus precios siempre al día, vean de donde te vean.', 'Share your catalog with a link or QR code and stop sending outdated PDFs over WhatsApp. Your prices stay current everywhere.')}
          </p>
          <div className="mt-2 flex flex-col gap-3">
            {checks.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 text-[15px] font-medium text-[#0F172A]"
              >
                <CircleCheck size={20} className="text-[#10B981]" /> {item}
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function PhoneMockup({
  src = '/template-preview/obsidian',
  title = landingText('Vista móvil de una lista de precios', 'Mobile price-list preview'),
  statusBar,
}: {
  src?: string
  title?: string
  /** Colour of a strip that keeps the page clear of the camera notch. */
  statusBar?: string
}) {
  return (
    <div className="relative mx-auto w-[min(100%,340px)]">
      <div className="absolute -inset-5 -z-10 rounded-full bg-[#6C43E8]/20 blur-3xl" />
      <div className="overflow-hidden rounded-[38px] border-[7px] border-[#100922] bg-[#100922] p-1.5 shadow-[0_32px_70px_-24px_rgba(0,0,0,0.8)] ring-1 ring-[#6C43E8]/60">
        <div className="relative h-[560px] overflow-hidden rounded-[28px] bg-[#f8f7ff]">
          <iframe
            title={title}
            src={src}
            // With a status bar the page is laid out 25% wider and scaled back,
            // so it wraps like a real 390px phone and not like a 314px one.
            className={`pointer-events-none border-0 ${statusBar ? 'absolute left-0 top-9 h-[calc((100%-2.25rem)*1.25)] w-[125%] max-w-none origin-top-left scale-[0.8]' : 'h-full w-full'}`}
          />
          {statusBar && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-9"
              style={{ background: statusBar }}
            />
          )}
          <div className="pointer-events-none absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-[#100922]" />
        </div>
      </div>
    </div>
  )
}

/** A live list renderer, deliberately shared with the design-picker thumbnails.
 * This keeps landing examples representative as templates evolve—no stale
 * screenshots or separately maintained mockups. */
function MiniListPreview({
  className = '',
  variant,
}: {
  className?: string
  variant: 'wild-stem-verano' | 'obsidian'
}) {
  return (
    <div
      className={`landing-list-preview relative h-[430px] overflow-hidden rounded-[28px] border border-[var(--dash-soft-border)] bg-[var(--dash-surface)] sm:h-[500px] ${className}`}
    >
      <iframe
        title={`Vista previa de plantilla ${variant}`}
        src={`/template-preview/${variant}`}
        className="pointer-events-none h-full w-full border-0"
      />
    </div>
  )
}

function Pricing({ onAuth }: { onAuth: OpenAuth }) {
  return (
    <section
      id="precios"
      className="scroll-mt-24 bg-[#EDE9FE] px-5 py-24 md:px-8"
    >
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
        <SectionHead
          eyebrow={landingText('Precios', 'Pricing')}
          title={landingText('Planes simples para vender mejor.', 'Simple plans to help you sell better.')}
          subtitle={landingText('Probá MiPrecio 14 días gratis, sin tarjeta, antes de elegir un plan.', 'Try PricePanel free for 14 days, no credit card, before you pick a plan.')}
        />
        <Reveal className="grid items-stretch gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const dark = plan.popular
            const englishPlan = localeForHostname() === 'en'
              ? ({
                  micro: { description: 'Start with a simple list and share it with a link or QR code.', cadence: 'per month', features: ['14 days free', 'Up to 25 products', '3 public lists', 'Custom QR code'] },
                  plus: { description: 'More products, more lists, and tools to run your business better.', cadence: 'per month', features: ['14 days free', 'Up to 300 products', '15 public lists', 'Team of up to 5 users'] },
                  pro: { description: 'High limits, a complete team, and advanced features.', cadence: 'per month', features: ['14 days free', 'Unlimited products', 'Unlimited public lists', 'Unlimited users'] },
                } as Partial<Record<typeof plan.id, { description: string; cadence: string; features: string[] }>>)[plan.id]
              : undefined
            const planCopy = englishPlan ?? plan
            return (
              <article
                key={plan.name}
                className={`relative flex flex-col gap-[14px] rounded-[24px] px-7 py-8 ${dark ? 'landing-plan-featured text-white' : 'landing-plan-card border border-[#E2E8F0] bg-white shadow-[0_12px_32px_-14px_rgba(15,23,42,0.18)]'}`}
              >
                {dark && (
                  <em className="landing-plan-popular absolute right-6 top-6 rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] px-3 py-1.5 text-[0.64rem] font-bold not-italic uppercase tracking-[0.05em] text-white">
                    {landingText('Más popular', 'Most popular')}
                  </em>
                )}
                <h3
                  className={`text-[1.4rem] font-extrabold ${dark ? 'text-white' : 'text-[#0F172A]'}`}
                >
                  {plan.name}
                </h3>
                <p
                  className={`text-[0.84rem] ${dark ? 'text-[#94A3B8]' : 'text-[#64748B]'}`}
                >
                  {planCopy.description}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <strong
                    className={`text-[2.75rem] font-black leading-none ${dark ? 'text-white' : 'text-[#0F172A]'}`}
                  >
                    {plan.price}
                  </strong>
                  <small
                    className={`text-[0.82rem] font-medium ${dark ? 'text-[#94A3B8]' : 'text-[#64748B]'}`}
                  >
                    {planCopy.cadence}
                  </small>
                </div>
                <span
                  className={`flex w-fit items-center gap-1.5 rounded-full px-[11px] py-[5px] text-[0.74rem] font-semibold ${dark ? 'bg-white/[0.12] text-[#C4B5FD]' : 'bg-[#EDE9FE] text-[#7C3AED]'}`}
                >
                  {/* True here: whoever signs up from the landing starts with the trial. */}
                  <Sparkles size={14} /> {landingText('14 días de prueba gratis', '14-day free trial')}
                </span>
                <div
                  className={`h-px ${dark ? 'bg-white/10' : 'bg-[#F1F5F9]'}`}
                />
                <ul className="flex flex-col gap-3">
                  {planCopy.features.map((f) => (
                    <li
                      key={f}
                      className={`flex items-center gap-2.5 text-[0.88rem] font-medium ${dark ? 'text-[#E2E8F0]' : 'text-[#334155]'}`}
                    >
                      <Check
                        size={18}
                        className={`flex-none ${dark ? 'text-[#C4B5FD]' : 'text-[#7C3AED]'}`}
                      />{' '}
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onAuth}
                  className={`mt-auto flex h-12 items-center justify-center rounded-xl text-[0.88rem] font-bold ${dark ? 'landing-primary-action text-white' : 'border border-[#0F172A] bg-white text-[#0F172A] hover:bg-[#0F172A] hover:text-white'}`}
                >
                  {planCta()}
                </button>
              </article>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="scroll-mt-24 bg-[#F5F3FF] px-5 py-24 md:px-8">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10">
        <SectionHead
          eyebrow={landingText('Preguntas frecuentes', 'Frequently asked questions')}
          title={landingText('Todo lo que necesitás saber.', 'Everything you need to know.')}
        />
        <Reveal className="mx-auto flex w-full max-w-[800px] flex-col gap-3.5">
          {faqs().map(([q, a], i) => {
            const isOpen = open === i
            return (
              <div
                key={q}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-6 py-5"
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 text-left text-base font-bold text-[#0F172A]"
                >
                  {q}
                  <Plus
                    size={20}
                    className={`shrink-0 text-[#7C3AED] transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ease-out ${isOpen ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden">
                    <p className="leading-relaxed text-[#475569]">{a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}

function FinalCta({ onAuth }: { onAuth: OpenAuth }) {
  return (
    <section className="bg-[#EDE9FE] px-5 py-20 md:px-8">
      <Reveal className="landing-final-cta mx-auto flex max-w-[1100px] flex-col items-center gap-5 rounded-[32px] bg-gradient-to-br from-[#7C3AED] to-[#A855F7] px-8 py-16 text-center shadow-[0_32px_80px_-20px_rgba(124,58,237,0.5)] md:px-20">
        <h2 className="text-4xl font-black leading-tight tracking-tight text-white md:text-[46px]">
          {landingText('Tu lista de precios, lista en minutos.', 'Your price list, ready in minutes.')}
        </h2>
        <p className="max-w-2xl text-balance text-[17px] font-medium text-[#E0E7FF]">
          {landingText('14 días gratis, sin tarjeta. Cargá tus productos y compartí tu lista con un link o un QR.', '14 days free, no credit card. Add your products and share your list with a link or QR code.')}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-3.5">
          <button
            type="button"
            onClick={onAuth}
            className="landing-final-primary flex h-[52px] items-center gap-2 rounded-[14px] bg-white px-7 text-[15px] font-bold text-[#7C3AED] hover:bg-violet-50"
          >
            {planCta()} <ArrowRight size={18} />
          </button>
        </div>
      </Reveal>
    </section>
  )
}

// Footer brand/nav/socials are intentionally omitted for now — those pages don't
// exist yet. The full markup lives in the static landing (landing/index.html) and
// git history; restore from there when the links are ready.
function Footer() {
  return (
    <footer className="bg-[#2E1065] px-5 py-8 text-white md:px-[120px]">
      <div className="mx-auto max-w-[1200px]">
        <p className="text-center text-xs font-medium text-[#64748B]">
          {landingText('© 2026 MiPrecio. Todos los derechos reservados.', '© 2026 PricePanel. All rights reserved.')}
        </p>
      </div>
    </footer>
  )
}

export default HomeScreen
