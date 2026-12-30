import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import {
  heroArrowLeft,
  heroPencilSquare,
  heroTrash,
} from '@ng-icons/heroicons/outline';
import { TranslocoPipe, TranslocoService } from '@ngneat/transloco';
import { map } from 'rxjs';
import { LanguageService } from '../../../core/language.service';
import { logError } from '../../../core/logger';
import {
  LocalizedDatePipe,
  localeOf,
} from '../../../shared/localized-format/localized-format.pipes';
import { TransactionCreateFormComponent } from '../../transactions/transaction-create-form.component';
import {
  type TransactionsFilters,
  TransactionsStore,
  type TransactionViewModel,
} from '../../transactions/transactions.store';
import { injectMinuteClock } from './minute-clock';
import { RecurringPaymentCardComponent } from './recurring-payment-card.component';
import { RecurringPaymentFormComponent } from './recurring-payment-form.component';
import { RecurringPaymentsStore } from './recurring-payments.store';

const LIST_URL = '/modules/recurring-payments';

/** Every transaction a recurring payment has created, newest first. */
function historyFilters(recurringTransactionId: string): TransactionsFilters {
  return {
    recurringTransactionId,
    selectedCategoryIds: [],
    selectedTagIds: [],
    selectedPlaceId: null,
    minimumAmount: null,
    maximumAmount: null,
    searchTerm: '',
    from: null,
    to: null,
    preset: 'allTime',
    sort: 'dateDesc',
  };
}

/** One recurring payment: its details and the transactions it created. */
@Component({
  standalone: true,
  selector: 'app-recurring-payment-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TranslocoPipe,
    NgIcon,
    LocalizedDatePipe,
    RecurringPaymentCardComponent,
    RecurringPaymentFormComponent,
    TransactionCreateFormComponent,
  ],
  providers: [RecurringPaymentsStore, TransactionsStore],
  templateUrl: './recurring-payment.page.html',
})
export class RecurringPaymentPageComponent {
  protected readonly store = inject(RecurringPaymentsStore);
  protected readonly history = inject(TransactionsStore);
  private readonly language = inject(LanguageService);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  protected readonly listUrl = LIST_URL;
  protected readonly backIcon = heroArrowLeft;
  protected readonly editIcon = heroPencilSquare;
  protected readonly deleteIcon = heroTrash;
  protected readonly now = injectMinuteClock();

  private readonly recurringId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      map((params) => params.get('recurringId'))
    ),
    { requireSync: true }
  );

  protected readonly payment = computed(
    () =>
      this.store
        .recurringTransactions()
        .find((payment) => payment.id === this.recurringId()) ?? null
  );
  private readonly paymentId = computed(() => this.payment()?.id ?? null);

  protected readonly formOpen = signal(false);
  protected readonly deleting = signal(false);
  protected readonly editedTransaction = signal<TransactionViewModel | null>(
    null
  );

  constructor() {
    // The history loads only for a payment the user owns, so an unknown or
    // malformed id in the address never reaches the transactions query.
    effect(() => {
      const paymentId = this.paymentId();

      if (!paymentId) return;

      untracked(() => {
        const filters = historyFilters(paymentId);

        if (!this.history.initializeFilters(filters)) {
          this.history.applyFilters(filters);
        }
      });
    });
  }

  protected formatAmount(transaction: TransactionViewModel): string {
    return new Intl.NumberFormat(localeOf(this.language.currentLanguage()), {
      style: 'currency',
      currency: transaction.currency,
      signDisplay: 'always',
    }).format(
      transaction.direction === 'expense'
        ? -transaction.amount
        : transaction.amount
    );
  }

  protected editPayment(paymentId: string): void {
    this.store.startEditing(paymentId);
    this.formOpen.set(true);
  }

  protected closePaymentForm(): void {
    this.formOpen.set(false);
    this.store.cancelEditing();
  }

  protected async deletePayment(paymentId: string): Promise<void> {
    this.deleting.set(true);

    try {
      await this.store.deleteRecurringTransaction(paymentId);
      await this.router.navigateByUrl(LIST_URL);
    } catch (error) {
      logError('RecurringPaymentPage', 'delete failed', error);
    } finally {
      this.deleting.set(false);
    }
  }

  protected editTransaction(transaction: TransactionViewModel): void {
    this.history.dismissMutationError();
    this.editedTransaction.set(transaction);
  }

  protected closeTransactionForm(): void {
    this.editedTransaction.set(null);
    this.history.dismissMutationError();
  }

  protected async deleteTransaction(
    transaction: TransactionViewModel
  ): Promise<void> {
    const confirmed = window.confirm(
      this.transloco.translate('transactions.list.actions.deleteConfirm')
    );

    if (confirmed) {
      await this.history.deleteTransaction(transaction.id);
    }
  }
}
