import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { store } from '../../../store'
import { setTenant, setUser } from '../../../store/slices/authSlice'
import { setTourOpen } from '../../../store/slices/uiSlice'
import {
  isBusinessNamePending,
  markBusinessNamePending,
} from '../../../lib/onboardingTourStorage'
import type { Tenant, User } from '../../../types'
import { OnboardingTour } from './OnboardingTour'

const mocks = vi.hoisted(() => ({
  nameBusiness: vi.fn(),
  getTenants: vi.fn(async () => ({ data: [{ id: 't1' }] })),
}))

vi.mock('../../../services/api', () => ({
  default: { nameBusiness: mocks.nameBusiness, getTenants: mocks.getTenants },
}))

const renderTour = (onNavNeeded?: (show: boolean) => void) =>
  render(
    <Provider store={store}>
      <OnboardingTour onNavNeeded={onNavNeeded} />
    </Provider>
  )

describe('OnboardingTour', () => {
  beforeEach(() => {
    // vitest.setup mocks storage as no-ops; these flags need it to remember.
    const saved = new Map<string, string>()
    vi.mocked(localStorage.getItem).mockImplementation(
      (key) => saved.get(key) ?? null
    )
    vi.mocked(localStorage.setItem).mockImplementation((key, value) => {
      saved.set(key, value)
    })
    vi.mocked(localStorage.removeItem).mockImplementation((key) => {
      saved.delete(key)
    })
    store.dispatch(setTourOpen(false))
    store.dispatch(setUser({ id: 'u1', email: 'a@b.c' } as User))
    store.dispatch(
      setTenant({
        id: 't1',
        name: 'Yegavi8885',
        subdomain: 'yegavi8885',
      } as Tenant)
    )
  })
  afterEach(() => {
    window.innerWidth = 1024
  })

  it('asks a fresh signup for the business name before the tour', async () => {
    // Signup named the business after the email and the public page greeted
    // visitors with «Yegavi8885».
    markBusinessNamePending('t1')
    mocks.nameBusiness.mockResolvedValue({
      data: { id: 't1', name: 'Café Aurora', subdomain: 'cafe-aurora' },
    })
    renderTour()

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '  Café Aurora ' },
    })
    fireEvent.click(screen.getByRole('button'))

    await waitFor(() =>
      expect(mocks.nameBusiness).toHaveBeenCalledWith('t1', 'Café Aurora')
    )
    await waitFor(() =>
      expect(store.getState().auth.tenant?.name).toBe('Café Aurora')
    )
    expect(isBusinessNamePending('t1')).toBe(false)
    await waitFor(() => expect(store.getState().ui.tourOpen).toBe(true))
  })

  it('opens the drawer on a narrow screen while a step points at the sidebar', async () => {
    // Below 1024px the sidebar is off-canvas and the steps said «acá» with
    // nothing lit.
    window.innerWidth = 850
    const onNavNeeded = vi.fn()
    store.dispatch(setTourOpen(true))
    renderTour(onNavNeeded)
    expect(onNavNeeded).not.toHaveBeenCalled() // welcome step: no anchor

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    await waitFor(() => expect(onNavNeeded).toHaveBeenLastCalledWith(true))

    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(onNavNeeded).toHaveBeenLastCalledWith(false))
  })
})
