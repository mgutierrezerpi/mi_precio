import { useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { createDesignPreviewProps } from '../../components/appearance/ListAppearanceFields'
import { localeForHostname } from '../../lib/domainLocale'
import { Storefront } from '../menu/MenuScreen'
import { PencilList } from '../menu/pencil'
import type { PencilVariant } from '../menu/pencil/variants'
import type { Item } from '../../types'

const variants: Record<string, PencilVariant> = {
  'wild-stem-verano': 'pencil-flower-summer',
  obsidian: 'pencil-obsidian-quarterly',
}

/** A real public-list template in its own narrow viewport for landing previews. */
export function TemplatePreviewScreen() {
  const { variant = 'wild-stem-verano' } = useParams<{ variant?: string }>()
  useEffect(() => {
    document.documentElement.classList.add('template-preview-document')
    return () =>
      document.documentElement.classList.remove('template-preview-document')
  }, [])
  if (variant === 'cafe-aurora') return <CafeAuroraPreview />
  const template = variants[variant] ?? variants['wild-stem-verano']
  const english = localeForHostname() === 'en'
  const baseProps = createDesignPreviewProps(
    template === 'pencil-obsidian-quarterly' ? '#D5B8FF' : '#A855F7',
    english ? 'en' : 'es'
  )
  const props =
    template === 'pencil-obsidian-quarterly'
      ? obsidianPreview(baseProps, english)
      : {
          ...baseProps,
          content: {
            schemaVersion: 1 as const,
            blocks: [],
            hero: {
              eyebrow: english ? 'WILD STEM · SUMMER' : 'WILD STEM · VERANO',
              title: english
                ? 'Flowers for your summer table.'
                : 'Flores para la mesa de verano.',
              body: english
                ? 'Fresh bouquets and warm colors for every corner.'
                : 'Ramos frescos y colores cálidos para cada rincón.',
            },
          },
        }

  return (
    <div className="template-preview">
      <PencilList variant={template} {...props} />
    </div>
  )
}

// Café Aurora, our example café (demo/seed.py), on the default «Tienda»
// design: what a shop's customer gets on their phone. Shown in the landing's
// hero, where the copy says it is an example.
const AURORA: [string, number, string, string, string][] = [
  [
    'Espresso',
    90,
    'Cafés',
    'Doble shot de nuestro blend de la casa.',
    'photo-1510591509098-f4fdc6d0ff04',
  ],
  [
    'Flat White',
    140,
    'Cafés',
    'Espresso con leche texturizada.',
    'photo-1517701550927-30cf4ba1dba5',
  ],
  [
    'Cappuccino',
    130,
    'Cafés',
    'Espresso, leche y espuma cremosa.',
    'photo-1572442388796-11668a67e53d',
  ],
  [
    'Cold Brew',
    160,
    'Cafés',
    'Café de extracción en frío, 18 horas.',
    'photo-1461023058943-07fcbe16d735',
  ],
  [
    'Medialuna',
    45,
    'Pastelería',
    'De manteca, recién horneada.',
    'photo-1555507036-ab1f4038808a',
  ],
  [
    'Cheesecake',
    210,
    'Pastelería',
    'Porción con frutos rojos.',
    'photo-1533134242443-d4fd215305ad',
  ],
  [
    'Brownie',
    150,
    'Pastelería',
    'Chocolate 70% con nueces.',
    'photo-1606313564200-e75d5e30476c',
  ],
  [
    'Alfajor de Maicena',
    120,
    'Pastelería',
    'Relleno de dulce de leche y coco.',
    'photo-1558961363-fa8fdf82db35',
  ],
]

function CafeAuroraPreview() {
  const props = createDesignPreviewProps('#7C3AED', 'es')
  const items = AURORA.map(
    ([name, price, category, description, photo], index) =>
      ({
        id: `aurora-${index}`,
        name,
        price: String(price),
        category,
        description,
        imageUrl: `https://images.unsplash.com/${photo}?w=600&h=600&fit=crop&q=80`,
      }) as Item
  )
  const sections = ['Cafés', 'Pastelería'].map((name) => {
    const prices = items
      .filter((item) => item.category === name)
      .map((item) => Number(item.price))
    return {
      key: name.toLowerCase(),
      name,
      items: items.filter((item) => item.category === name),
      min: Math.min(...prices),
      max: Math.max(...prices),
    }
  })
  return (
    // Same wrapper and font as the real public list (MenuScreen).
    <div
      className="template-preview miprecio-public-list min-h-[100dvh] font-sans"
      style={{
        background: props.C.bg,
        color: props.C.ink,
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      <Storefront
        {...props}
        tenant={{
          ...props.tenant,
          name: 'Café Aurora',
          subdomain: 'cafe-aurora',
          description: 'Café de especialidad y pastelería artesanal',
        }}
        money={(value) => `UYU\u00a0${value}`}
        sections={sections}
        base={items}
        allItems={items}
        content={null}
        shareLink={() => {}}
        copied={false}
        list={null}
        norm={(value) => (value?.trim() || 'Otros').toLowerCase()}
      />
    </div>
  )
}

function obsidianPreview(
  props: ReturnType<typeof createDesignPreviewProps>,
  english: boolean
) {
  const items = [
    {
      ...props.allItems[0],
      id: 'premium-wash',
      name: english ? 'Premium wash' : 'Lavado premium',
      price: '1200',
      description: english
        ? 'Exterior and interior cleaning with a detailed finish.'
        : 'Limpieza exterior e interior con terminación detallada.',
    },
    {
      ...props.allItems[0],
      id: 'polish-protection',
      name: english ? 'Polish and protection' : 'Pulido y protección',
      price: '1850',
      description: english
        ? 'Deep shine and paint protection.'
        : 'Brillo profundo y protección para la pintura.',
    },
    {
      ...props.allItems[0],
      id: 'full-interior',
      name: english ? 'Full interior' : 'Interior completo',
      price: '980',
      description: english
        ? 'Renewed upholstery, panels, and details.'
        : 'Tapizados, paneles y detalles renovados.',
    },
  ]

  return {
    ...props,
    tenant: {
      ...props.tenant,
      name: english ? 'Obsidian Detailing' : 'Obsidiana Detailing',
      description: english
        ? 'Premium care for your vehicle.'
        : 'Cuidado premium para tu vehículo.',
    },
    listName: english ? 'Detailing services' : 'Servicios de detailing',
    sections: [
      {
        ...props.sections[0],
        name: english ? 'Services' : 'Servicios',
        items,
        min: 980,
        max: 1850,
      },
    ],
    base: items,
    allItems: items,
    content: {
      schemaVersion: 1 as const,
      blocks: [],
      hero: {
        eyebrow: english ? 'OBSIDIAN · DETAILING' : 'OBSEDIANA · DETAILING',
        title: english ? 'We care for every detail.' : 'Cuidamos cada detalle.',
        body: english
          ? 'Premium services to keep your car looking immaculate every day.'
          : 'Servicios premium para que tu auto se vea impecable todos los días.',
      },
    },
  }
}
