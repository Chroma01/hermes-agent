import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'

import { redesignNavigationCopy } from '@/app/settings/redesign-navigation-copy'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import { $globalSettingsMenuOpen } from '@/store/global-nav'
import { $activeGatewayProfile } from '@/store/profile'

import { PortalSettingsMenu } from './portal-settings-menu'

const labels = redesignNavigationCopy('en')

function LocationProbe() {
  const location = useLocation()

  return <span data-testid="location">{`${location.pathname}${location.search}`}</span>
}

function mount(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <RootTooltipProvider>
        <PortalSettingsMenu active={false} />
        <LocationProbe />
      </RootTooltipProvider>
    </MemoryRouter>
  )
}

function openMenu() {
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))

  return screen.getByRole('menu', { name: 'Settings' })
}

function destination() {
  const [pathname, query = ''] = (screen.getByTestId('location').textContent ?? '').split('?')

  return { pathname, params: new URLSearchParams(query) }
}

afterEach(() => {
  cleanup()
  $globalSettingsMenuOpen.set(false)
  $activeGatewayProfile.set('default')
})

describe('the global Settings menu after the sidebar removal (HADESK-371)', () => {
  // LAURI-PATCH(BILLING-REMOVAL): the commercial Account & Plan entry is stripped from this
  // fork; Providers & Keys — local API-key plumbing — is re-anchored under Appearance.
  it('lists Providers & Keys directly under Appearance, with no Account & Plan', () => {
    mount()
    const menu = openMenu()
    const items = within(menu).getAllByRole('menuitem')

    expect(items[0]?.textContent).toBe('Appearance')
    expect(items[1]?.textContent).toBe('Providers & Keys')
    expect(within(menu).queryByRole('menuitem', { name: labels.accountPlan })).toBeNull()
  })

  it('opens the active agent page on its Providers & Keys section', () => {
    $activeGatewayProfile.set('research')
    mount()
    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Providers & Keys' }))

    const { pathname, params } = destination()

    expect(pathname).toBe('/settings')
    expect(params.get('agentProfile')).toBe('research')
    expect(params.get('panel')).toBe('settings')
    expect(params.get('tab')).toBe('agent:providers')
  })

  it('marks Providers & Keys as the current destination on its page', () => {
    mount('/settings?agentProfile=research&panel=settings&tab=agent:providers')
    const menu = openMenu()

    expect(within(menu).getByRole('menuitem', { name: 'Providers & Keys' }).getAttribute('aria-current')).toBe('page')
    // LAURI-PATCH(BILLING-REMOVAL): no commercial Account & Plan entry exists in this fork.
    expect(within(menu).queryByRole('menuitem', { name: labels.accountPlan })).toBeNull()
  })
})
