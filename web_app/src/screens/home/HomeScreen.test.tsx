import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { store } from '../../store'
import * as analytics from '../../lib/analytics'
import { HomeScreen } from './HomeScreen'

let observed: Element[] = []
// The page's own observer is created last: parent effects run after the
// children's (the cards' fade-in), so `fire` ends up pointing at it.
let fire: (targets: Element[]) => void = () => {}

beforeEach(() => {
  observed = []
  // The test DOM has no IntersectionObserver: this one lets the test decide what
  // scrolled into view.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        fire = (targets) =>
          callback(
            targets.map(
              (target) =>
                ({ target, isIntersecting: true }) as IntersectionObserverEntry
            ),
            this as unknown as IntersectionObserver
          )
      }
      observe(element: Element) {
        observed.push(element)
      }
      unobserve() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function open() {
  render(
    <Provider store={store}>
      <MemoryRouter>
        <HomeScreen />
      </MemoryRouter>
    </Provider>
  )
}

describe('HomeScreen', () => {
  it('says which signup button was pressed', () => {
    const track = vi.spyOn(analytics, 'trackEvent')
    open()

    // Hero first, then the closing banner: the last one on the page.
    const buttons = screen.getAllByRole('button', {
      name: /Armá tu lista gratis/,
    })
    fireEvent.click(buttons[1])
    fireEvent.click(buttons[buttons.length - 1])

    expect(track).toHaveBeenCalledWith(
      'Clicked Signup CTA',
      expect.objectContaining({ place: 'hero' })
    )
    expect(track).toHaveBeenCalledWith(
      'Clicked Signup CTA',
      expect.objectContaining({ place: 'final' })
    )
  })

  it('counts each section once as the visitor scrolls to it', () => {
    const track = vi.spyOn(analytics, 'trackEvent')
    open()

    const pricing = observed.find((element) => element.id === 'precios')!
    fire([pricing])
    fire([pricing])

    const views = track.mock.calls.filter(
      ([name]) => name === 'Viewed Landing Section'
    )
    expect(views).toEqual([
      [
        'Viewed Landing Section',
        expect.objectContaining({ section: 'precios' }),
      ],
    ])
    // The cards' fade-in observes too; those have no id.
    expect(observed.map((element) => element.id).filter(Boolean)).toEqual([
      'funciones',
      'precios',
      'faq',
    ])
  })
})
