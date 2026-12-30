import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LanguageService } from '../../core/language.service';
import type { LanguageCode } from '../../i18n/languages';
import {
  LocalizedDatePipe,
  LocalizedNumberPipe,
} from './localized-format.pipes';

@Component({
  imports: [LocalizedDatePipe, LocalizedNumberPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ date | localizedDate }}|{{
      date | localizedDate : 'dateTime'
    }}|{{ 12345.5 | localizedNumber }}|{{ 1.23456 | localizedNumber : 4 }}`,
})
class HostComponent {
  protected readonly date = new Date(2026, 11, 7, 14, 5);
}

describe('localized format pipes', () => {
  it('formats in the selected language and follows a language change', async () => {
    const currentLanguage = signal<LanguageCode>('en');

    TestBed.configureTestingModule({
      providers: [{ provide: LanguageService, useValue: { currentLanguage } }],
    });

    const fixture = TestBed.createComponent(HostComponent);

    // Intl separates groups and day periods with non-breaking spaces.
    const parts = () =>
      fixture.nativeElement.textContent.replace(/\s/g, ' ').split('|');

    await fixture.whenStable();

    expect(parts()).toEqual([
      'December 7, 2026',
      'Dec 7, 2026, 2:05 PM',
      '12,345.50',
      '1.2346',
    ]);

    currentLanguage.set('pl');
    await fixture.whenStable();

    expect(parts()).toEqual([
      '7 grudnia 2026',
      '7 gru 2026, 14:05',
      '12 345,50',
      '1,2346',
    ]);
  });
});
