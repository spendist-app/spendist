import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  Router,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { TranslocoService } from '@ngneat/transloco';
import { createClient } from '@supabase/supabase-js';
import { firstValueFrom, of } from 'rxjs';
import { requiredValue } from '../../../../testing/dom';
import { AuthService } from '../../../core/auth.service';
import { SUPABASE_CLIENT } from '../../../core/supabase';
import { provideAppTransloco } from '../../../i18n/transloco.providers';
import { RecurringPaymentPageComponent } from './recurring-payment.page';

const OWNER_ID = '50000000-0000-0000-0000-000000000001';

const PAYMENT_ID = '51000000-0000-0000-0000-000000000001';

const payment = {
  id: PAYMENT_ID,
  owner_id: OWNER_ID,
  name: 'Allegro Smart',
  category_id: 'category-1',
  start_date: '2025-12-01',
  end_date: null,
  schedule: '0 11 7 12 *',
  amount: 59.9,
  amount_mode: 'fixed',
  currency: 'PLN',
  exchange_rate: null,
  direction: 'expense',
  wallet_id: 'wallet-1',
  is_paused: false,
  paused_at: null,
  source_module: 'standard',
  allowance_connection_id: null,
  logo: null,
};

function transactionRow(id: string, occurredAt: string, amount: number) {
  return {
    id,
    owner_id: OWNER_ID,
    category_id: 'category-1',
    occurred_at: occurredAt,
    description: 'Allegro Smart',
    amount,
    amount_in_default: amount,
    currency: 'PLN',
    direction: 'expense',
    is_automatic: true,
    recurring_transaction_id: PAYMENT_ID,
    recurring_scheduled_for: occurredAt,
    recurring_transactions: { name: 'Allegro Smart', logo: null },
    creation_date: occurredAt,
    updated_at: occurredAt,
    exchange_rate: null,
    wallet_id: 'wallet-1',
    place_id: null,
    source_module: 'standard',
    allowance_pair_id: null,
    allowance_role: null,
    allowance_connection_id: null,
  };
}

/** A real client whose requests are recorded and answered from `tables`. */
function createSupabaseFake(tables: Map<string, readonly object[]>) {
  const requests: string[] = [];

  const client = createClient('http://supabase.test', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input);
        const rows = tables.get(url.pathname.split('/').at(-1) ?? '') ?? [];
        requests.push(
          `${init?.method} ${decodeURIComponent(url.pathname + url.search)}`
        );

        return new Response(JSON.stringify(rows), {
          headers: { 'content-range': `0-${rows.length}/${rows.length}` },
        });
      },
    },
  });

  return { client, requests };
}

async function render(recurringId: string) {
  const tables = new Map<string, readonly object[]>([
    ['recurring_transactions', [payment]],
    [
      'transactions',
      [
        transactionRow('transaction-2', '2026-12-07T11:00:00Z', 59.9),
        transactionRow('transaction-1', '2025-12-07T11:00:00Z', 49.9),
      ],
    ],
  ]);

  const supabase = createSupabaseFake(tables);

  await TestBed.configureTestingModule({
    imports: [RecurringPaymentPageComponent],
    providers: [
      provideAppTransloco(),
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { paramMap: of(convertToParamMap({ recurringId })) },
      },
      {
        provide: AuthService,
        useValue: {
          loading: signal(false),
          session: signal({ user: { id: OWNER_ID } }),
          authState: signal({ profile: null }),
        },
      },
      { provide: SUPABASE_CLIENT, useValue: supabase.client },
    ],
  }).compileComponents();

  await firstValueFrom(TestBed.inject(TranslocoService).load('en'));

  const fixture = TestBed.createComponent(RecurringPaymentPageComponent);

  const element: HTMLElement = fixture.nativeElement;

  // Both stores load in the background after the first render.
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(element.querySelector('.loading, .skeleton')).toBeNull();
  });

  const transactionRequests = () =>
    supabase.requests.filter((request) => request.includes('/transactions?'));

  return { fixture, element, supabase, tables, transactionRequests };
}

describe('RecurringPaymentPageComponent', () => {
  // jsdom has no modal dialog support.
  beforeEach(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: vi.fn(function (this: HTMLDialogElement) {
        this.setAttribute('open', '');
      }),
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    vi.restoreAllMocks();
  });

  it('shows the payment and only the transactions it created', async () => {
    const { element, transactionRequests } = await render(PAYMENT_ID);

    expect(element.querySelector('h1')?.textContent).toContain('Allegro Smart');

    const rows = element.querySelectorAll(
      '[data-testid="recurring-history"] li'
    );

    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('December 7, 2026');
    expect(rows[0].textContent).toContain('59.90');
    expect(
      element.querySelector('[data-testid="recurring-history-count"]')
        ?.textContent
    ).toBe('2');

    const history = transactionRequests().filter((request) =>
      request.includes(`recurring_transaction_id=eq.${PAYMENT_ID}`)
    );

    expect(history).toHaveLength(1);
    expect(history[0]).not.toContain('occurred_at=');
  });

  it('does not query transactions for an unknown payment', async () => {
    const { element, transactionRequests } = await render('not-a-payment');

    expect(element.textContent).toContain('does not exist or was deleted');
    expect(transactionRequests()).toEqual([]);
  });

  it('opens the transaction form and the payment form', async () => {
    const { fixture, element } = await render(PAYMENT_ID);

    requiredValue(
      element.querySelector<HTMLButtonElement>(
        '[data-testid="recurring-history"] button[aria-label="Edit"]'
      )
    ).click();
    await fixture.whenStable();

    expect(
      element.querySelector('app-transaction-create-form dialog[open]')
    ).not.toBeNull();

    requiredValue(
      element.querySelector<HTMLButtonElement>(
        'app-recurring-payment-card button[aria-label="Edit"]'
      )
    ).click();
    await fixture.whenStable();

    expect(
      element.querySelector('app-recurring-payment-form dialog[open]')
    ).not.toBeNull();
  });

  it('returns to the list after the payment is deleted', async () => {
    const { fixture, element, supabase, tables } = await render(PAYMENT_ID);

    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    tables.set('recurring_transactions', []);

    requiredValue(
      element.querySelector<HTMLButtonElement>(
        'app-recurring-payment-card button[aria-label="Delete"]'
      )
    ).click();

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith('/modules/recurring-payments')
    );
    await fixture.whenStable();

    expect(supabase.requests).toContainEqual(
      expect.stringMatching(
        `^DELETE /rest/v1/recurring_transactions\\?id=eq.${PAYMENT_ID}`
      )
    );
  });
});
