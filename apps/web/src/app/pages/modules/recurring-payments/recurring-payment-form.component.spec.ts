import {
  requiredValue,
  fixtureElement,
  changeEvent,
} from '../../../../testing/dom';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppTransloco } from '../../../i18n/transloco.providers';
import { LogoService } from '../../../shared/logo/logo.service';
import { RecurringPaymentFormComponent } from './recurring-payment-form.component';
import {
  RecurringPaymentsStore,
  type CreateRecurringTransactionPayload,
  type RecurringTransactionEntity,
} from './recurring-payments.store';

class RecurringPaymentsStoreStub {
  readonly categories = signal([
    {
      id: 'food',
      name: 'Food',
      color: null,
      icon: null,
      groupId: 'expenses',
      parentId: null,
    },
    {
      id: 'groceries',
      name: 'Groceries',
      color: null,
      icon: null,
      groupId: 'expenses',
      parentId: 'food',
    },
    {
      id: 'biedronka',
      name: 'Biedronka',
      color: null,
      icon: null,
      groupId: 'expenses',
      parentId: 'groceries',
    },
    {
      id: 'salary',
      name: 'Salary',
      color: null,
      icon: null,
      groupId: 'income',
      parentId: null,
    },
    {
      id: 'misc',
      name: 'Misc',
      color: null,
      icon: null,
      groupId: null,
      parentId: null,
    },
  ]);
  readonly groupedCategories = signal([
    {
      id: 'expenses',
      name: 'Expenses',
      color: null,
      icon: null,
      categories: this.categories().filter(
        (category) => category.groupId === 'expenses'
      ),
    },
    {
      id: 'income',
      name: 'Income',
      color: null,
      icon: null,
      categories: this.categories().filter(
        (category) => category.groupId === 'income'
      ),
    },
  ]);
  readonly ungroupedCategories = signal(
    this.categories().filter((category) => !category.groupId)
  );
  readonly tags = signal<
    Array<{
      id: string;
      name: string;
      color: string | null;
      icon: string | null;
    }>
  >([]);
  readonly recurringTransactions = signal<
    Array<{
      startDate: Date;
      tags: Array<{
        id: string;
        name: string;
        color: string | null;
        icon: string | null;
      }>;
    }>
  >([]);
  readonly wallets = signal([
    {
      id: 'wallet-1',
      ownerId: 'owner-1',
      name: 'Main',
      isDefault: true,
      currencyId: 1,
      currency: 'PLN',
    },
  ]);
  readonly currencies = signal([
    { id: 1, symbol: 'PLN' },
    { id: 2, symbol: 'EUR' },
    { id: 3, symbol: 'USD' },
  ]);
  readonly editingRecurring = signal<RecurringTransactionEntity | null>(null);
  readonly isEditing = signal(false);
  readonly mutationPending = signal(false);
  readonly mutationError = signal(null);
  readonly defaultCurrency = signal('PLN');
  readonly defaultWalletId = signal('wallet-1');
  lastCreatePayload: CreateRecurringTransactionPayload | null = null;
  lastUpdatePayload: CreateRecurringTransactionPayload | null = null;

  async createRecurringTransaction(
    payload: CreateRecurringTransactionPayload
  ): Promise<void> {
    this.lastCreatePayload = payload;
  }

  async updateRecurringTransaction(
    _id: string,
    payload: CreateRecurringTransactionPayload
  ): Promise<void> {
    this.lastUpdatePayload = payload;
  }

  async ensureTags(names: readonly string[]) {
    const created = names.map((name, index) => ({
      id: `created-${index}`,
      name,
      color: null,
      icon: null,
    }));

    this.tags.update((tags) => [...tags, ...created]);

    return created;
  }
}

describe('RecurringPaymentFormComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecurringPaymentFormComponent],
      providers: [
        RecurringPaymentsStoreStub,
        {
          provide: RecurringPaymentsStore,
          useExisting: RecurringPaymentsStoreStub,
        },
        { provide: LogoService, useValue: { releasePending: vi.fn() } },
        ...provideAppTransloco(),
      ],
    }).compileComponents();
  });

  it('uses the standard icon-only close action', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const closeButton = requiredValue(
      fixtureElement(fixture).querySelector<HTMLButtonElement>(
        '[data-testid="recurring-payment-form-close"]'
      )
    );

    expect(closeButton).not.toBeNull();
    expect(closeButton.querySelector('ng-icon')).not.toBeNull();
    expect(closeButton.textContent?.trim()).toBe('');
  });

  it('uses the shared searchable category dropdown', async () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const compiled = fixtureElement(fixture);

    const dropdown = compiled.querySelector<HTMLButtonElement>(
      'app-category-select button[aria-haspopup="listbox"]'
    );

    dropdown?.click();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const searchInput = compiled.querySelector<HTMLInputElement>(
      'app-category-select input[type="search"]'
    );

    if (!searchInput) {
      throw new Error('Category search input was not rendered.');
    }

    expect(document.activeElement).toBe(searchInput);

    searchInput.value = 'biedronka';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const listbox = requiredValue(
      compiled.querySelector<HTMLElement>(
        'app-category-select [role="listbox"]'
      )
    );

    expect(listbox.textContent).toContain('Food / Groceries / Biedronka');
    expect(listbox.textContent).not.toContain('Salary');

    const option = listbox.querySelector<HTMLButtonElement>(
      'button[role="option"]'
    );

    option?.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.controls.categoryId.value).toBe(
      'biedronka'
    );
  });

  it('uses the shared compact tag picker with seven recent tags', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);

    const store = TestBed.inject(RecurringPaymentsStoreStub);

    const tags = Array.from({ length: 8 }, (_, index) => ({
      id: `tag-${index + 1}`,
      name: `Tag ${index + 1}`,
      color: null,
      icon: null,
    }));

    store.tags.set(tags);
    store.recurringTransactions.set([
      {
        startDate: new Date(Date.UTC(2026, 6, 15)),
        tags,
      },
    ]);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    expect(
      fixtureElement(fixture).querySelector('app-tag-picker')
    ).not.toBeNull();
    expect(
      fixtureElement(fixture).querySelectorAll('[data-testid="recent-tag"]')
    ).toHaveLength(7);
    expect(
      fixtureElement(fixture).querySelectorAll(
        'app-tag-picker input[type="checkbox"]'
      )
    ).toHaveLength(0);
  });

  it('builds cron from user-friendly schedule controls', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component['form'].controls.schedule.value).toBe(
      monthlyCronForLocalTime(1, '12:00')
    );

    component['updateScheduleFrequency'](changeEvent('weekly', 'select'));
    component['updateScheduleTime'](changeEvent('09:30', 'input'));
    component['updateScheduleDayOfWeek'](changeEvent('5', 'select'));

    expect(component['form'].controls.schedule.value).toBe(
      weeklyCronForLocalTime(5, '09:30')
    );
  });

  it('builds a yearly cron from the month, day and time', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component['updateScheduleFrequency'](changeEvent('yearly', 'select'));
    component['updateScheduleTime'](changeEvent('09:30', 'input'));
    component['form'].controls.scheduleMonth.setValue(3);
    component['updateScheduleDayOfMonth'](changeEvent('15', 'input'));

    expect(component['form'].controls.schedule.value).toBe(
      yearlyCronForLocalTime(3, 15, '09:30')
    );
  });

  it('caps the yearly day at the length of the chosen month', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component['updateScheduleFrequency'](changeEvent('yearly', 'select'));
    component['updateScheduleDayOfMonth'](changeEvent('31', 'input'));
    component['form'].controls.scheduleMonth.setValue(2);

    expect(component['form'].controls.scheduleDayOfMonth.value).toBe(28);
    expect(component['form'].controls.schedule.value).toBe(
      yearlyCronForLocalTime(2, 28, '12:00')
    );
  });

  it('shows a month select for a yearly schedule', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const compiled = fixtureElement(fixture);

    expect(compiled.querySelector('#recurring-schedule-month')).toBeNull();

    fixture.componentInstance['updateScheduleFrequency'](
      changeEvent('yearly', 'select')
    );
    fixture.detectChanges();

    const month = requiredValue(
      compiled.querySelector<HTMLSelectElement>('#recurring-schedule-month')
    );

    expect(month.options).toHaveLength(12);
  });

  it('keeps schedule state in sync when the frequency select changes in the DOM', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const compiled = fixtureElement(fixture);

    const frequency = requiredValue(
      compiled.querySelector<HTMLSelectElement>('#recurring-schedule-frequency')
    );

    frequency.value = 'daily';
    frequency.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(component['form'].controls.scheduleFrequency.value).toBe('daily');
    expect(component['form'].controls.schedule.value).toBe(
      dailyCronForLocalTime('12:00')
    );
    expect(compiled.textContent).not.toContain('Day 1');
  });

  it('shows all application currencies in the amount selector', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const compiled = fixtureElement(fixture);

    const currencySelect = requiredValue(
      compiled.querySelector<HTMLSelectElement>(
        'select[formControlName="currency"]'
      )
    );

    const options = Array.from(currencySelect?.options ?? []).map(
      (option) => option.value
    );

    expect(options).toEqual(['PLN', 'EUR', 'USD']);
  });

  it('submits historical fixed recurring payments', async () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;

    const store = TestBed.inject(RecurringPaymentsStoreStub);

    component['form'].patchValue({
      name: 'Old rent',
      categoryId: 'food',
      amount: 1200,
      currency: 'EUR',
      amountMode: 'fixed',
      walletId: 'wallet-1',
      startDate: '2023-01-01',
      endDate: '2024-12-31',
    });

    await component['onSubmit']();

    expect(store.lastCreatePayload).toEqual(
      expect.objectContaining({
        amount: 1200,
        currency: 'EUR',
        amountMode: 'fixed',
        startDate: '2023-01-01',
        endDate: '2024-12-31',
      })
    );
  });

  it('submits variable recurring payments without a fixed amount', async () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;

    const store = TestBed.inject(RecurringPaymentsStoreStub);

    component['form'].patchValue({
      name: 'Electricity',
      categoryId: 'food',
      amountMode: 'variable',
      walletId: 'wallet-1',
      startDate: '2023-01-01',
      endDate: '2024-12-31',
    });

    await component['onSubmit']();

    expect(store.lastCreatePayload).toEqual(
      expect.objectContaining({
        amount: 0,
        amountMode: 'variable',
      })
    );
  });

  it('updates edited recurring payments after schedule and date changes', async () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);

    const store = TestBed.inject(RecurringPaymentsStoreStub);

    store.isEditing.set(true);
    store.editingRecurring.set({
      id: 'recurring-1',
      ownerId: 'owner-1',
      name: 'Chatgpt',
      categoryId: 'food',
      amount: 123,
      amountMode: 'fixed',
      walletId: 'wallet-1',
      direction: 'expense',
      startDate: new Date('2026-06-10T00:00:00.000Z'),
      endDate: null,
      schedule: monthlyCronForLocalTime(1, '12:00'),
      tags: [],
      currency: 'USD',
      exchangeRate: null,
      category: null,
      walletName: 'Main',
      isPaused: false,
      pausedAt: null,
      sourceModule: 'standard',
      allowanceConnectionId: null,
      logo: 'simple-icons:openai:412991',
    });
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component['updateScheduleFrequency'](changeEvent('daily', 'select'));
    component['updateScheduleTime'](changeEvent('12:30', 'input'));
    component['form'].controls.startDate.setValue('2026-06-10');

    await component['onSubmit']();

    expect(store.lastUpdatePayload).toEqual(
      expect.objectContaining({
        name: 'Chatgpt',
        currency: 'USD',
        startDate: '2026-06-10',
        schedule: dailyCronForLocalTime('12:30'),
        logo: { value: 'simple-icons:openai:412991', pending: null },
      })
    );
  });

  it('restores a yearly schedule when editing', () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    const store = TestBed.inject(RecurringPaymentsStoreStub);
    const schedule = yearlyCronForLocalTime(11, 20, '08:15');

    store.isEditing.set(true);
    store.editingRecurring.set({
      id: 'recurring-1',
      ownerId: 'owner-1',
      name: 'Car insurance',
      categoryId: 'food',
      amount: 1200,
      amountMode: 'fixed',
      walletId: 'wallet-1',
      direction: 'expense',
      startDate: new Date('2026-06-10T00:00:00.000Z'),
      endDate: null,
      schedule,
      tags: [],
      currency: 'USD',
      exchangeRate: null,
      category: null,
      walletName: 'Main',
      isPaused: false,
      pausedAt: null,
      sourceModule: 'standard',
      allowanceConnectionId: null,
      logo: null,
    });
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const { controls } = fixture.componentInstance['form'];

    expect(controls.scheduleFrequency.value).toBe('yearly');
    expect(controls.scheduleMonth.value).toBe(11);
    expect(controls.scheduleDayOfMonth.value).toBe(20);
    expect(controls.scheduleTime.value).toBe('08:15');
    expect(controls.schedule.value).toBe(schedule);
  });

  it('shows validation feedback instead of making save inert', async () => {
    const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;

    const store = TestBed.inject(RecurringPaymentsStoreStub);

    component['form'].controls.name.setValue('');
    await component['onSubmit']();

    expect(store.lastCreatePayload).toBeNull();
    expect(component['submissionError']()).toBe(
      'modules.recurringPayments.form.notifications.invalid'
    );
  });

  describe('native dialog', () => {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });

    const close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });

    beforeEach(() => {
      showModal.mockClear();
      close.mockClear();

      // jsdom does not implement the modal dialog API.
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
        configurable: true,
        value: showModal,
      });

      Object.defineProperty(HTMLDialogElement.prototype, 'close', {
        configurable: true,
        value: close,
      });
    });

    afterEach(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    });

    async function renderOpenDialog() {
      const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
      fixture.componentRef.setInput('open', true);
      fixture.detectChanges();
      await fixture.whenStable();

      const dialog = requiredValue(
        fixtureElement(fixture).querySelector<HTMLDialogElement>('dialog')
      );

      let dismissCount = 0;
      fixture.componentInstance.dismiss.subscribe(() => {
        dismissCount += 1;
      });

      return { fixture, dialog, dismissCount: () => dismissCount };
    }

    it('renders nothing while closed', () => {
      const fixture = TestBed.createComponent(RecurringPaymentFormComponent);
      fixture.detectChanges();

      expect(fixtureElement(fixture).querySelector('dialog')).toBeNull();
      expect(showModal).not.toHaveBeenCalled();
    });

    it('opens as a native modal named by the form title', async () => {
      const { dialog } = await renderOpenDialog();

      expect(showModal).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(true);
      expect(dialog.getAttribute('aria-labelledby')).toBe(
        'recurring-payment-form-title'
      );
      expect(dialog.querySelector('[role="dialog"]')).toBeNull();
      expect(dialog.querySelector('[aria-modal]')).toBeNull();
      expect(
        dialog.querySelector('#recurring-name')?.hasAttribute('autofocus')
      ).toBe(true);
    });

    it('dismisses through the dialog close event exactly once', async () => {
      const { fixture, dialog, dismissCount } = await renderOpenDialog();

      requiredValue(
        dialog.querySelector<HTMLButtonElement>(
          '[data-testid="recurring-payment-form-close"]'
        )
      ).click();
      fixture.detectChanges();

      expect(close).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(false);
      expect(dismissCount()).toBe(1);
    });

    it('emits dismiss when the browser closes the dialog after Esc', async () => {
      const { dialog, dismissCount } = await renderOpenDialog();

      const cancel = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(cancel);
      dialog.dispatchEvent(new Event('close'));

      expect(cancel.defaultPrevented).toBe(false);
      expect(dismissCount()).toBe(1);
    });

    it('closes the dialog once after a successful save', async () => {
      const { fixture, dialog, dismissCount } = await renderOpenDialog();

      fixture.componentInstance['form'].patchValue({
        name: 'Rent',
        categoryId: 'food',
        amount: 1200,
        currency: 'EUR',
        amountMode: 'fixed',
        walletId: 'wallet-1',
        startDate: '2023-01-01',
      });

      await fixture.componentInstance['onSubmit']();

      expect(
        TestBed.inject(RecurringPaymentsStoreStub).lastCreatePayload
      ).not.toBeNull();
      expect(close).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(false);
      expect(dismissCount()).toBe(1);
    });
  });
});

function dailyCronForLocalTime(time: string): string {
  const { hour, minute } = utcPartsForLocalTime(time);

  return `${minute} ${hour} * * *`;
}

function weeklyCronForLocalTime(dayOfWeek: number, time: string): string {
  const { hour, minute, utcDayOfWeek } = utcPartsForLocalTime(time, dayOfWeek);

  return `${minute} ${hour} * * ${utcDayOfWeek}`;
}

function monthlyCronForLocalTime(dayOfMonth: number, time: string): string {
  const { hour, minute, utcDayOfMonth } = utcPartsForLocalTime(
    time,
    undefined,
    dayOfMonth
  );

  return `${minute} ${hour} ${utcDayOfMonth} * *`;
}

function yearlyCronForLocalTime(
  month: number,
  dayOfMonth: number,
  time: string
): string {
  const [hour, minute] = time.split(':').map(Number);
  const now = new Date();
  let date = new Date(now.getFullYear(), month - 1, dayOfMonth, hour, minute);

  if (date.getTime() < now.getTime()) {
    date = new Date(now.getFullYear() + 1, month - 1, dayOfMonth, hour, minute);
  }

  return `${date.getUTCMinutes()} ${date.getUTCHours()} ${date.getUTCDate()} ${
    date.getUTCMonth() + 1
  } *`;
}

function utcPartsForLocalTime(
  time: string,
  dayOfWeek?: number,
  dayOfMonth?: number
): UtcPartsForLocalTimeResult {
  const [hour, minute] = time.split(':').map(Number);
  const now = new Date();
  let date: Date;

  if (dayOfWeek !== undefined) {
    const daysUntilTarget = (dayOfWeek - now.getDay() + 7) % 7;
    date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysUntilTarget,
      hour,
      minute,
      0,
      0
    );
  } else if (dayOfMonth !== undefined) {
    date = new Date(
      now.getFullYear(),
      now.getMonth(),
      dayOfMonth,
      hour,
      minute,
      0,
      0
    );
  } else {
    date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      minute,
      0,
      0
    );
  }

  return {
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    utcDayOfWeek: date.getUTCDay(),
    utcDayOfMonth: date.getUTCDate(),
  };
}

interface UtcPartsForLocalTimeResult {
  readonly hour: number;
  readonly minute: number;
  readonly utcDayOfWeek: number;
  readonly utcDayOfMonth: number;
}
