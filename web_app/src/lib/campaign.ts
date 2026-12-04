/**
 * Remembers which campaign link (utm_* tags) brought a visitor, so the signup
 * it leads to can be credited to it — even if they sign up days later or after
 * moving around the site, where the tags are no longer in the URL.
 *
 * First touch wins: a later visit with other tags does not replace the stored
 * one until it expires.
 */

export type Campaign = {
  source?: string
  medium?: string
  campaign?: string
  content?: string
}

const STORAGE_KEY = 'miprecio.campaign'
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000
const TAGS = ['source', 'medium', 'campaign', 'content'] as const

type Stored = Campaign & { savedAt: number }

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as Stored
    if (typeof stored.savedAt !== 'number') return null
    if (Date.now() - stored.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return stored
  } catch {
    return null
  }
}

/** Tags in a query string, or null when it carries none. */
export function campaignFromSearch(search: string): Campaign | null {
  const params = new URLSearchParams(search)
  const campaign: Campaign = {}
  for (const tag of TAGS) {
    const value = params.get(`utm_${tag}`)?.trim().toLowerCase().slice(0, 100)
    if (value) campaign[tag] = value
  }
  return Object.keys(campaign).length ? campaign : null
}

/** Call once on page load: stores the URL's tags if none are stored yet. */
export function captureCampaign(search = window.location.search): void {
  const campaign = campaignFromSearch(search)
  if (!campaign || read()) return
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...campaign, savedAt: Date.now() })
    )
  } catch {
    // Private mode or full storage: the visit is still counted by Umami.
  }
}

/** The campaign this browser arrived with, if any (still within 30 days). */
export function storedCampaign(): Campaign | undefined {
  const stored = read()
  if (!stored) return undefined
  const campaign: Campaign = {}
  for (const tag of TAGS) if (stored[tag]) campaign[tag] = stored[tag]
  return campaign
}

/** The same tags, flattened for analytics events (utm_source, …). */
export function campaignEventProperties(): Record<string, string> {
  const campaign = storedCampaign()
  if (!campaign) return {}
  return Object.fromEntries(
    TAGS.filter((tag) => campaign[tag]).map((tag) => [
      `utm_${tag}`,
      campaign[tag]!,
    ])
  )
}

/**
 * Influencers with their own link off the root (miprecio.app/dani). Keep in
 * sync with the `location ~* ^/dani/?$` block in .fly/nginx.conf.
 */
export const INFLUENCER_SLUGS = ['dani'] as const

/** Where an influencer link (/dani, /i/<slug>) lands: the home with its tags. */
export function influencerLandingUrl(slug: string): string {
  const params = new URLSearchParams({
    utm_source: 'instagram',
    utm_medium: 'influencer',
    utm_campaign: slug.toLowerCase(),
  })
  return `/?${params.toString()}`
}
