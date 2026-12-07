import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { I18nProvider } from '@/i18n'
import { en } from '@/i18n/en'
import { $profiles } from '@/store/profile'
import { $shellChoice } from '@/store/shell-variant'

import { SettingsView } from '../index'

import { billingDevFixtures } from './fixtures.test-util'

const apiMocks = vi.hoisted(() => ({
  fetchBillingState: vi.fn(),
  fetchSubscriptionState: vi.fn()
}))

vi.mock('./api', () => ({
  BillingApiProvider: ({ children }: { children: ReactNode }) => children,
  useBillingApi: () => ({
    charge: vi.fn(),
    chargeStatus: vi.fn(),
    fetchBillingState: apiMocks.fetchBillingState,
    fetchSubscriptionState: apiMocks.fetchSubscriptionState,
    previewSubscriptionChange: vi.fn(),
    resumeSubscription: vi.fn(),
    scheduleSubscriptionChange: vi.fn(),
    stepUp: vi.fn(),
    updateAutoReload: vi.fn(),
    updateKeepGoingOnCredits: vi.fn()
  })
}))

const originalDesktop = window.hermesDesktop

function LocationHarness() {
  const { search } = useLocation()
  const navigate = useNavigate()

  return (
    <>
      <output data-testid="settings-search">{search}</output>
      <button onClick={() => void navigate('/settings?tab=billing&bview=plans')} type="button">
        Direct open plans
      </button>
    </>
  )
}

function renderSettings(initialEntry: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <I18nProvider configClient={null} initialLocale="en">
        <QueryClientProvider client={client}>
          <RootTooltipProvider>
            <SettingsView onClose={vi.fn()} />
            <LocationHarness />
          </RootTooltipProvider>
        </QueryClientProvider>
      </I18nProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  $profiles.set([])
  const fixture = billingDevFixtures['free-personal']
  apiMocks.fetchBillingState.mockResolvedValue(fixture.billing)
  apiMocks.fetchSubscriptionState.mockResolvedValue(fixture.subscription)
  window.hermesDesktop = {
    ...originalDesktop,
    api: vi.fn(async () => ({ ok: false, status: 503, error: 'offline' }))
  } as typeof window.hermesDesktop
})

afterEach(() => {
  cleanup()
  $shellChoice.set(null)
  $profiles.set([])
  vi.clearAllMocks()
  window.hermesDesktop = originalDesktop
})

/* LAURI-PATCH(BILLING-REMOVAL): this fork strips the Account & Plan section, so the Plans
   page HADESK-424 tuned is unreachable — deep links fall back to the default Settings view.
   The upstream back-arrow tests are replaced with the fork's contract: never render Plans. */
describe('Settings Plans in this fork (BILLING-REMOVAL)', () => {
  for (const shell of [true, false]) {
    it(`never renders the Plans page in the ${shell ? 'Portal' : 'Classic'} shell`, async () => {
      $shellChoice.set(shell)
      renderSettings('/settings?tab=billing&bview=plans')

      expect(await screen.findByTestId('settings-search')).toBeTruthy()
      expect(screen.queryByText('Current plan')).toBeNull()
      expect(screen.queryByRole('heading', { level: 1, name: en.settings.subpages.billingPlans })).toBeNull()
    })
  }
})
