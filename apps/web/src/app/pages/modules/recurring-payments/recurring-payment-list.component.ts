import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { TranslocoPipe } from '@ngneat/transloco';
import {
  RecurringOccurrenceEntity,
  RecurringPaymentsFilter,
  RecurringPaymentsStore,
  RecurringTransactionEntity,
} from './recurring-payments.store';
import { logError } from '../../../core/logger';
import { injectMinuteClock } from './minute-clock';
import { RecurringPaymentCardComponent } from './recurring-payment-card.component';
import { LocalizedDatePipe } from '../../../shared/localized-format/localized-format.pipes';
import { LogoComponent } from '../../../shared/logo/logo.component';

@Component({
  standalone: true,
  selector: 'app-recurring-payment-list',
  imports: [
    LocalizedDatePipe,
    TranslocoPipe,
    LogoComponent,
    RecurringPaymentCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recurring-payment-list.component.html',
})
export class RecurringPaymentListComponent {
  readonly store = inject(RecurringPaymentsStore);
  protected readonly now = injectMinuteClock();
  readonly editRequested = output<void>();
  readonly createRequested = output<void>();
  readonly pendingAmounts = signal<Partial<Record<string, string>>>({});
  readonly filterOptions: readonly RecurringPaymentsFilter[] = [
    'active',
    'stopped',
    'all',
  ];

  readonly transactions = computed(() =>
    this.store
      .filteredRecurringTransactions()
      .toSorted((a, b) => a.name.localeCompare(b.name))
  );

  filterLabel(filter: RecurringPaymentsFilter): string {
    return `modules.recurringPayments.list.filters.${filter}`;
  }

  selectFilter(filter: RecurringPaymentsFilter): void {
    this.store.setRecurringPaymentsFilter(filter);
  }

  isEditing(transaction: RecurringTransactionEntity): boolean {
    const editing = this.store.editingRecurring();

    return !!editing && editing.id === transaction.id;
  }

  beginEdit(transaction: RecurringTransactionEntity): void {
    this.store.startEditing(transaction.id);
    this.editRequested.emit();
  }

  async deletePayment(transaction: RecurringTransactionEntity): Promise<void> {
    try {
      await this.store.deleteRecurringTransaction(transaction.id);
    } catch (error) {
      logError('RecurringPaymentList', 'delete failed', error);
    }
  }

  updatePendingAmount(occurrenceId: string, event: Event): void {
    const target =
      event.target instanceof HTMLInputElement ? event.target : null;

    this.pendingAmounts.update((amounts) => ({
      ...amounts,
      [occurrenceId]: target?.value ?? '',
    }));
  }

  async completeOccurrence(
    occurrence: RecurringOccurrenceEntity
  ): Promise<void> {
    const amount = Number(this.pendingAmounts()[occurrence.id]);

    if (!Number.isFinite(amount) || amount <= 0) {
      return;
    }

    try {
      await this.store.completePendingOccurrence(occurrence.id, amount);
      this.pendingAmounts.update((amounts) => {
        const next = { ...amounts };
        delete next[occurrence.id];

        return next;
      });
    } catch (error) {
      logError('RecurringPaymentList', 'complete occurrence failed', error);
    }
  }
}
