import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@ngneat/transloco';
import { NgIcon } from '@ng-icons/core';
import {
  heroChevronRight,
  heroPencilSquare,
  heroTrash,
} from '@ng-icons/heroicons/outline';
import {
  RecurringPaymentsStore,
  RecurringTransactionEntity,
} from './recurring-payments.store';
import { logError } from '../../../core/logger';
import { nextScheduledOccurrence } from './recurring-schedule';
import {
  LocalizedDatePipe,
  LocalizedNumberPipe,
} from '../../../shared/localized-format/localized-format.pipes';
import { LogoComponent } from '../../../shared/logo/logo.component';

/**
 * Details and actions of one recurring payment, shown in the module's list and
 * at the top of the payment's own page.
 */
@Component({
  standalone: true,
  selector: 'app-recurring-payment-card',
  host: { class: 'block' },
  imports: [
    LocalizedDatePipe,
    LocalizedNumberPipe,
    RouterLink,
    TranslocoPipe,
    NgIcon,
    LogoComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recurring-payment-card.component.html',
})
export class RecurringPaymentCardComponent {
  readonly transaction = input.required<RecurringTransactionEntity>();
  /** Current time the next run is counted from. */
  readonly now = input.required<Date>();
  /** In a list, the name links to the payment's page; there, it is the title. */
  readonly linked = input(false);
  readonly editing = input(false);
  readonly editRequested = output<void>();
  /** The user confirmed the deletion. */
  readonly deleteRequested = output<void>();

  protected readonly store = inject(RecurringPaymentsStore);
  private readonly transloco = inject(TranslocoService);
  protected readonly openIcon = heroChevronRight;
  protected readonly editIcon = heroPencilSquare;
  protected readonly deleteIcon = heroTrash;

  linkDirectionLabel(
    direction: RecurringTransactionEntity['direction']
  ): string {
    return direction === 'income'
      ? 'modules.recurringPayments.list.direction.income'
      : 'modules.recurringPayments.list.direction.expense';
  }

  amountModeLabel(transaction: RecurringTransactionEntity): string {
    return transaction.amountMode === 'variable'
      ? 'modules.recurringPayments.list.amountMode.variable'
      : 'modules.recurringPayments.list.amountMode.fixed';
  }

  scheduleLabel(transaction: RecurringTransactionEntity): string {
    const fields = transaction.schedule.trim().split(/\s+/);

    if (fields.length !== 5) {
      return transaction.schedule;
    }

    const [minute, hour, dayOfMonth, month, dayOfWeek] = fields;
    const hourNumber = this.clampCronNumber(hour, 0, 23, 12);
    const minuteNumber = this.clampCronNumber(minute, 0, 59, 0);

    if (month !== '*') {
      if (!/^\d+$/.test(month) || !/^\d+$/.test(dayOfMonth)) {
        return transaction.schedule;
      }

      return this.yearlyScheduleLabel(
        hourNumber,
        minuteNumber,
        this.clampCronNumber(dayOfMonth, 1, 31, 1),
        this.clampCronNumber(month, 1, 12, 1)
      );
    }

    if (dayOfMonth === '*' && dayOfWeek === '*') {
      const local = this.utcDailyScheduleToLocal(hourNumber, minuteNumber);

      return this.transloco.translate(
        'modules.recurringPayments.list.schedule.daily',
        {
          time: local.time,
        }
      );
    }

    if (dayOfMonth === '*' && dayOfWeek !== '*') {
      const local = this.utcWeeklyScheduleToLocal(
        hourNumber,
        minuteNumber,
        dayOfWeek
      );

      return this.transloco.translate(
        'modules.recurringPayments.list.schedule.weekly',
        {
          day: this.weekdayLabel(local.dayOfWeek),
          time: local.time,
        }
      );
    }

    if (dayOfMonth !== '*' && dayOfWeek === '*') {
      const local = this.utcMonthlyScheduleToLocal(
        hourNumber,
        minuteNumber,
        dayOfMonth
      );

      return this.transloco.translate(
        'modules.recurringPayments.list.schedule.monthly',
        {
          day: local.dayOfMonth,
          time: local.time,
        }
      );
    }

    return transaction.schedule;
  }

  nextRunAt(transaction: RecurringTransactionEntity): Date | null {
    if (transaction.isPaused) {
      return null;
    }

    const now = this.now();
    const searchUntil = new Date(now.getTime() + 370 * 24 * 60 * 60 * 1000);

    return nextScheduledOccurrence(transaction, now, searchUntil);
  }

  nextRunLabel(nextRunAt: Date | null): string {
    if (!nextRunAt) {
      return this.transloco.translate(
        'modules.recurringPayments.list.nextRun.none'
      );
    }

    const diffMs = nextRunAt.getTime() - this.now().getTime();

    if (diffMs <= 0) {
      return this.transloco.translate(
        'modules.recurringPayments.list.nextRun.dueNow'
      );
    }

    const totalMinutes = Math.ceil(diffMs / 60_000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) {
      return this.transloco.translate(
        'modules.recurringPayments.list.nextRun.inDaysHours',
        {
          days,
          hours,
        }
      );
    }

    if (hours > 0) {
      return this.transloco.translate(
        'modules.recurringPayments.list.nextRun.inHoursMinutes',
        {
          hours,
          minutes,
        }
      );
    }

    return this.transloco.translate(
      'modules.recurringPayments.list.nextRun.inMinutes',
      {
        minutes,
      }
    );
  }

  canStop(transaction: RecurringTransactionEntity): boolean {
    return !transaction.isPaused && !this.isNaturallyEnded(transaction);
  }

  async confirmStop(transaction: RecurringTransactionEntity): Promise<void> {
    const message = this.transloco.translate(
      'modules.recurringPayments.list.confirmStop',
      {
        name: transaction.name,
      }
    );

    const shouldStop = window.confirm(message);

    if (!shouldStop) {
      return;
    }

    try {
      await this.store.stopRecurringTransaction(transaction.id);
    } catch (error) {
      logError('RecurringPaymentCard', 'stop failed', error);
    }
  }

  async confirmResume(transaction: RecurringTransactionEntity): Promise<void> {
    const message = this.transloco.translate(
      'modules.recurringPayments.list.confirmResume',
      {
        name: transaction.name,
      }
    );

    const shouldResume = window.confirm(message);

    if (!shouldResume) {
      return;
    }

    try {
      await this.store.resumeRecurringTransaction(transaction.id);
    } catch (error) {
      logError('RecurringPaymentCard', 'resume failed', error);
    }
  }

  confirmDelete(transaction: RecurringTransactionEntity): void {
    const message = this.transloco.translate(
      'modules.recurringPayments.list.confirmDelete',
      {
        name: transaction.name,
      }
    );

    const shouldDelete = window.confirm(message);

    if (!shouldDelete) {
      return;
    }

    this.deleteRequested.emit();
  }

  private isNaturallyEnded(transaction: RecurringTransactionEntity): boolean {
    if (!transaction.endDate) {
      return false;
    }

    const end = new Date(transaction.endDate);
    end.setHours(23, 59, 59, 999);

    return this.now().getTime() > end.getTime();
  }

  private yearlyScheduleLabel(
    hour: number,
    minute: number,
    day: number,
    month: number
  ): string {
    const now = new Date();

    let date = new Date(
      Date.UTC(now.getUTCFullYear(), month - 1, day, hour, minute)
    );

    if (date.getTime() < now.getTime()) {
      date = new Date(
        Date.UTC(now.getUTCFullYear() + 1, month - 1, day, hour, minute)
      );
    }

    const locale = this.transloco.getActiveLang() === 'pl' ? 'pl-PL' : 'en';

    return this.transloco.translate(
      'modules.recurringPayments.list.schedule.yearly',
      {
        date: new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'long',
        }).format(date),
        time: this.formatTime(date),
      }
    );
  }

  private utcDailyScheduleToLocal(
    hour: number,
    minute: number
  ): UtcDailyScheduleToLocalResult {
    const now = new Date();

    const localDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        hour,
        minute,
        0,
        0
      )
    );

    return { time: this.formatTime(localDate) };
  }

  private utcWeeklyScheduleToLocal(
    hour: number,
    minute: number,
    dayOfWeek: string
  ): UtcWeeklyScheduleToLocalResult {
    const now = new Date();
    const targetDay = this.clampCronNumber(dayOfWeek, 0, 7, 1) % 7;
    const daysUntilTarget = (targetDay - now.getUTCDay() + 7) % 7;

    const localDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + daysUntilTarget,
        hour,
        minute,
        0,
        0
      )
    );

    return {
      time: this.formatTime(localDate),
      dayOfWeek: `${localDate.getDay()}`,
    };
  }

  private utcMonthlyScheduleToLocal(
    hour: number,
    minute: number,
    dayOfMonth: string
  ): UtcMonthlyScheduleToLocalResult {
    const now = new Date();
    const targetDay = this.clampCronNumber(dayOfMonth, 1, 31, 1);

    for (let offset = 0; offset < 12; offset += 1) {
      const candidate = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() + offset,
          targetDay,
          hour,
          minute,
          0,
          0
        )
      );

      if (candidate.getUTCDate() === targetDay) {
        return {
          time: this.formatTime(candidate),
          dayOfMonth: candidate.getDate(),
        };
      }
    }

    const fallback = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, hour, minute, 0, 0)
    );

    return {
      time: this.formatTime(fallback),
      dayOfMonth: fallback.getDate(),
    };
  }

  private clampCronNumber(
    value: string | number | undefined,
    min: number,
    max: number,
    fallback: number
  ): number {
    const parsed = Number(value);

    if (!Number.isFinite(parsed)) {
      return fallback;
    }

    return Math.min(Math.max(Math.trunc(parsed), min), max);
  }

  private formatTime(value: Date): string {
    const hour = `${value.getHours()}`.padStart(2, '0');
    const minute = `${value.getMinutes()}`.padStart(2, '0');

    return `${hour}:${minute}`;
  }

  private weekdayLabel(dayOfWeek: string): string {
    const normalized = dayOfWeek === '7' ? '0' : dayOfWeek;

    const key = {
      '0': 'sunday',
      '1': 'monday',
      '2': 'tuesday',
      '3': 'wednesday',
      '4': 'thursday',
      '5': 'friday',
      '6': 'saturday',
    }[normalized];

    if (!key) {
      return dayOfWeek;
    }

    return this.transloco.translate(
      `modules.recurringPayments.list.weekdays.${key}`
    );
  }
}

interface UtcDailyScheduleToLocalResult {
  readonly time: string;
}

interface UtcWeeklyScheduleToLocalResult {
  readonly time: string;
  readonly dayOfWeek: string;
}

interface UtcMonthlyScheduleToLocalResult {
  readonly time: string;
  readonly dayOfMonth: number;
}
