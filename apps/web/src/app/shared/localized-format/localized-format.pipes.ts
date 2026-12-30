import { Pipe, type PipeTransform, inject } from '@angular/core';
import { LanguageService } from '../../core/language.service';
import type { LanguageCode } from '../../i18n/languages';

const LOCALES: Record<LanguageCode, string> = { en: 'en-US', pl: 'pl-PL' };

/** BCP 47 locale used to format dates and numbers in an app language. */
export function localeOf(language: LanguageCode): string {
  return LOCALES[language];
}

export type LocalizedDateStyle = 'date' | 'dateTime';

const DATE_STYLES: Record<LocalizedDateStyle, Intl.DateTimeFormatOptions> = {
  date: { dateStyle: 'long' },
  dateTime: { dateStyle: 'medium', timeStyle: 'short' },
};

/**
 * Formats a date in the selected app language. Angular's own `date` and
 * `number` pipes use one fixed locale, so they stay English.
 *
 * Both pipes are impure because the language is not an argument: reading its
 * signal also makes the template update when the user switches the language.
 */
@Pipe({ standalone: true, name: 'localizedDate', pure: false })
export class LocalizedDatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);
  private formatter: Intl.DateTimeFormat | null = null;
  private formatterKey = '';

  transform(value: Date, style: LocalizedDateStyle = 'date'): string {
    const language = this.language.currentLanguage();
    const key = `${language}|${style}`;

    if (!this.formatter || this.formatterKey !== key) {
      this.formatter = new Intl.DateTimeFormat(
        localeOf(language),
        DATE_STYLES[style]
      );
      this.formatterKey = key;
    }

    return this.formatter.format(value);
  }
}

/** Formats a number with two or more decimals in the selected app language. */
@Pipe({ standalone: true, name: 'localizedNumber', pure: false })
export class LocalizedNumberPipe implements PipeTransform {
  private readonly language = inject(LanguageService);
  private formatter: Intl.NumberFormat | null = null;
  private formatterKey = '';

  transform(value: number, maximumFractionDigits = 2): string {
    const language = this.language.currentLanguage();
    const key = `${language}|${maximumFractionDigits}`;

    if (!this.formatter || this.formatterKey !== key) {
      this.formatter = new Intl.NumberFormat(localeOf(language), {
        minimumFractionDigits: 2,
        maximumFractionDigits,
      });
      this.formatterKey = key;
    }

    return this.formatter.format(value);
  }
}
