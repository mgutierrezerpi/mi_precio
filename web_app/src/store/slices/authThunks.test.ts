import { describe, expect, it, vi } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import { verifyCode } from './authThunks'

const mocks = vi.hoisted(() => ({
  verifyCode: vi.fn(),
  trackEvent: vi.fn(),
  markBusinessNamePending: vi.fn(),
}))

vi.mock('../../services/api', () => ({
  default: { verifyCode: mocks.verifyCode, setToken: vi.fn() },
}))
vi.mock('../../lib/analytics', () => ({ trackEvent: mocks.trackEvent }))
vi.mock('../../lib/onboardingTour', () => ({
  markBusinessNamePending: mocks.markBusinessNamePending,
}))

const signIn = async (data: Record<string, unknown>) => {
  mocks.verifyCode.mockResolvedValue({ data })
  const store = configureStore({ reducer: { auth: authReducer } })
  await store.dispatch(verifyCode({ email: 'a@b.c', code: '123456' }))
}

describe('verifyCode', () => {
  it('counts a signup with the flag as the client receives it', async () => {
    // The API sends `new_tenant`, but every key arrives camelCased; checking
    // the snake_case name meant «Completed Signup» never reached Umami.
    await signIn({
      token: 't',
      user: { id: 'u1' },
      tenant: { id: 't1' },
      newTenant: true,
    })

    expect(mocks.trackEvent).toHaveBeenCalledWith(
      'Completed Signup',
      expect.anything()
    )
    expect(mocks.markBusinessNamePending).toHaveBeenCalledWith('t1')
  })

  it('treats a plain login as a login', async () => {
    mocks.trackEvent.mockClear()
    mocks.markBusinessNamePending.mockClear()
    await signIn({ token: 't', user: { id: 'u1' }, tenant: { id: 't1' } })

    expect(mocks.trackEvent).not.toHaveBeenCalled()
    expect(mocks.markBusinessNamePending).not.toHaveBeenCalled()
  })
})
