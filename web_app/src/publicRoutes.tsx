import type { RouteObject } from 'react-router-dom'
import { Navigate, useParams } from 'react-router-dom'
import {
  captureCampaign,
  INFLUENCER_SLUGS,
  influencerLandingUrl,
} from './lib/campaign'
import { LinkTreeScreen } from './screens/home/LinkTreeScreen'
import { HomeScreen } from './screens/home/HomeScreen'
import { OldLandingScreen } from './screens/home/OldLandingScreen'
import { TemplatePreviewScreen } from './screens/home/TemplatePreviewScreen'
import { MarketplaceScreen } from './screens/marketplace/MarketplaceScreen'
import { LinkTreePublicScreen } from './screens/menu/LinkTreePublicScreen'
import { MagazineScreen } from './screens/menu/MagazineScreen'
import { MenuScreen } from './screens/menu/MenuScreen'
import { ChoosePlanScreen } from './screens/onboarding/ChoosePlanScreen'

export const publicRoutes: RouteObject[] = [
  { path: '/', element: <HomeScreen /> },
  { path: '/old_landing', element: <OldLandingScreen /> },
  { path: '/marketplace', element: <MarketplaceScreen /> },
  { path: '/linktree', element: <LinkTreeScreen /> },
  { path: '/l/:subdomain', element: <LinkTreePublicScreen /> },
  { path: '/p/:subdomain', element: <MenuScreen /> },
  { path: '/p/:subdomain/:listId', element: <MenuScreen /> },
  { path: '/m/:subdomain/:magazineId', element: <MagazineScreen /> },
  { path: '/login', element: <HomeScreen /> },
  // Short influencer links. In production nginx redirects these before the
  // app loads; this covers dev and any request that reaches the app anyway.
  { path: '/i/:slug', element: <InfluencerRedirect /> },
  ...INFLUENCER_SLUGS.map((slug) => ({
    path: `/${slug}`,
    element: <InfluencerRedirect slug={slug} />,
  })),
  { path: '/template-preview/:variant', element: <TemplatePreviewScreen /> },
  { path: '/plans', element: <ChoosePlanScreen /> },
  { path: '/planes', element: <Navigate to="/plans" replace /> },
  { path: '/reports', element: <Navigate to="/admin/reports" replace /> },
  { path: '*', element: <Navigate to="/" replace /> },
]

function InfluencerRedirect({ slug }: { slug?: string }) {
  const param = useParams().slug
  const url = influencerLandingUrl(slug ?? param ?? '')
  captureCampaign(url.slice(1))
  return <Navigate to={url} replace />
}
