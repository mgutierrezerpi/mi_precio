import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  campaignEventProperties,
  campaignFromSearch,
  captureCampaign,
  influencerLandingUrl,
  storedCampaign,
} from './campaign'

// vitest.setup.ts replaces localStorage with no-op mocks; these tests need
// one that actually keeps what is saved.
function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: (key) => void data.delete(key),
    clear: () => data.clear(),
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size
    },
  }
}

describe('campaign tracking', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    vi.useRealTimers()
  })

  it('reads the utm tags of a link, lowercased', () => {
    expect(
      campaignFromSearch(
        '?utm_source=Instagram&utm_medium=influencer&utm_campaign=sofi&x=1'
      )
    ).toEqual({ source: 'instagram', medium: 'influencer', campaign: 'sofi' })
    expect(campaignFromSearch('?alta=1')).toBeNull()
  })

  it('keeps the first campaign even if another link comes later', () => {
    captureCampaign('?utm_source=instagram&utm_campaign=sofi')
    captureCampaign('?utm_source=tiktok&utm_campaign=otra')
    expect(storedCampaign()).toEqual({ source: 'instagram', campaign: 'sofi' })
    expect(campaignEventProperties()).toEqual({
      utm_source: 'instagram',
      utm_campaign: 'sofi',
    })
  })

  it('forgets the campaign after 30 days', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'))
    captureCampaign('?utm_campaign=sofi')
    vi.setSystemTime(new Date('2027-01-02T12:00:00Z'))
    expect(storedCampaign()).toBeUndefined()
  })

  it('turns a short link into the home with its tags', () => {
    expect(influencerLandingUrl('Sofi')).toBe(
      '/?utm_source=instagram&utm_medium=influencer&utm_campaign=sofi'
    )
  })
})
