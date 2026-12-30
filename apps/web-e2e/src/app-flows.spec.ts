import { z } from 'zod';
import {
  expect,
  type Locator,
  type Page,
  test,
  type TestInfo,
} from '@playwright/test';
import { fillStableInput } from './stable-input';

const DEFAULT_EMAIL = 'e2e-shared-user@gmail.com';

const DEFAULT_ADMIN_EMAIL = 'e2e-admin-user@gmail.com';

const DEFAULT_PASSWORD = 'Test1234!';

const DASHBOARD_HEADING = 'Your personalised command centre';

// Loaded from the E2E env file by playwright.config.ts.
const MAILPIT_URL = process.env['E2E_MAILPIT_URL'] ?? 'http://127.0.0.1:55324';

const MAILPIT_API_URL = `${MAILPIT_URL}/api/v1`;

interface MailpitAddress {
  Address?: string;
}

interface MailpitMessage {
  ID?: string;
  To?: MailpitAddress[];
}

function extractConfirmationUrl(messageHtml: string): string | null {
  const decodedHtml = messageHtml.split('&amp;').join('&');
  const candidates = decodedHtml.match(/https?:\/\/[^"'\s<>]+/g) ?? [];

  for (const candidate of candidates) {
    try {
      const url = new URL(candidate);

      if (
        url.pathname.endsWith('/auth/v1/verify') &&
        url.searchParams.has('token') &&
        url.searchParams.get('type')
      ) {
        return url.toString();
      }
    } catch {
      // Ignore unrelated URLs from the rendered email.
    }
  }

  return null;
}

async function waitForConfirmationEmail(
  page: Page,
  email: string,
  minimumCount = 1
): Promise<string> {
  let matchingMessages: MailpitMessage[] = [];

  await expect
    .poll(
      async () => {
        const response = await page.request.get(`${MAILPIT_API_URL}/messages`);
        expect(response.ok()).toBe(true);

        const payload = z
          .object({
            messages: z
              .array(
                z.object({
                  ID: z.string().optional(),
                  To: z
                    .array(z.object({ Address: z.string().optional() }))
                    .optional(),
                })
              )
              .optional(),
          })
          .parse(await response.json());

        matchingMessages = (payload.messages ?? []).filter((message) =>
          message.To?.some(
            (recipient) =>
              recipient.Address?.toLowerCase() === email.toLowerCase()
          )
        );

        return matchingMessages.length;
      },
      { timeout: 15000 }
    )
    .toBeGreaterThanOrEqual(minimumCount);

  const messageId = matchingMessages[0]?.ID;

  if (!messageId) {
    throw new Error(`Missing confirmation email for ${email}.`);
  }

  const response = await page.request.get(
    `${MAILPIT_URL}/view/${encodeURIComponent(messageId)}.html`
  );

  expect(response.ok()).toBe(true);
  const confirmationUrl = extractConfirmationUrl(await response.text());

  if (!confirmationUrl) {
    throw new Error(`Confirmation email for ${email} has no verification URL.`);
  }

  return confirmationUrl;
}

function uniqueSuffix(testInfo: TestInfo): string {
  const randomPart = Math.random().toString(36).slice(2, 8);

  return `${testInfo.project.name}-${Date.now()}-${randomPart}`;
}

function futureDateInput(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);

  return date.toISOString().slice(0, 10);
}

function previousMonthStartInput(): string {
  return monthStartInput(1);
}

function monthStartInput(monthsAgo: number): string {
  const now = new Date();

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1)
  )
    .toISOString()
    .slice(0, 10);
}

function previousMonthEndInput(): string {
  const now = new Date();

  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0))
    .toISOString()
    .slice(0, 10);
}

async function ensureAuthenticated(
  page: Page,
  email = envValueOrDefault('E2E_AUTH_EMAIL', DEFAULT_EMAIL)
): Promise<void> {
  const password = envValueOrDefault('E2E_AUTH_PASSWORD', DEFAULT_PASSWORD);

  await page.goto('/login');
  await fillStableInput(page.locator('#email'), email);
  await fillStableInput(page.locator('#password'), password);
  await page.getByRole('button', { name: 'Log in' }).click();

  try {
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
    await expect(
      page.getByRole('heading', { name: DASHBOARD_HEADING })
    ).toBeVisible({ timeout: 15000 });
  } catch (error) {
    const alerts = await page
      .locator('[role="alert"], .alert, .text-error')
      .allTextContents()
      .catch(() => []);

    throw new Error(
      `Login did not reach dashboard. Current URL: ${page.url()}. Alerts: ${
        alerts.join(' | ') || 'none'
      }. ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function envValueOrDefault(key: string, fallback: string): string {
  const value = process.env[key]?.trim();

  if (!value) {
    return fallback;
  }

  if (key.endsWith('_EMAIL') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return fallback;
  }

  return value;
}

async function currencyAmount(locator: Locator): Promise<number> {
  const text = (await locator.textContent()) ?? '';
  const sign = text.includes('-') ? -1 : 1;
  const numericText = text.replace(/[^\d.,]/g, '');

  const decimalSeparatorIndex = Math.max(
    numericText.lastIndexOf(','),
    numericText.lastIndexOf('.')
  );

  if (decimalSeparatorIndex < 0) {
    return sign * Number(numericText);
  }

  const integerPart = numericText
    .slice(0, decimalSeparatorIndex)
    .replace(/[.,]/g, '');

  const fractionPart = numericText.slice(decimalSeparatorIndex + 1);

  return sign * Number(`${integerPart}.${fractionPart}`);
}

async function selectFirstRealOption(select: Locator): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const value = await select.locator('option').evaluateAll((options) => {
      const option = options.find(
        (element): element is HTMLOptionElement =>
          element instanceof HTMLOptionElement &&
          !element.disabled &&
          element.value.trim().length > 0
      );

      return option?.value ?? '';
    });

    if (value) {
      await select.selectOption(value);

      return value;
    }

    await select.page().waitForTimeout(250);
  }

  throw new Error('Missing selectable option value.');
}

async function selectFirstCategoryOption(
  page: Page,
  categoryButton?: Locator
): Promise<string> {
  const dialog = page.getByRole('dialog');
  await (
    categoryButton ??
    dialog.getByRole('button', { name: 'Category', exact: true })
  ).click();

  const search = dialog.getByPlaceholder('Search categories...');
  await expect(search).toBeFocused();

  const option = dialog.getByRole('listbox').getByRole('option').first();
  await expect(option).toBeVisible({ timeout: 15000 });
  const label = (await option.textContent())?.trim() ?? '';

  if (!label) {
    throw new Error('Missing selectable category.');
  }

  await option.click();

  return label;
}

async function selectFirstTransactionCategory(
  page: Page,
  categoryButton?: Locator
): Promise<string> {
  return selectFirstCategoryOption(page, categoryButton);
}

async function selectTransactionPlace(page: Page, name: string): Promise<void> {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Place', exact: true }).click();

  const search = dialog.getByPlaceholder('Search places...');
  await expect(search).toBeFocused();
  await search.fill(name);

  const option = dialog.getByRole('option').filter({ hasText: name }).first();
  await expect(option).toBeVisible({ timeout: 15000 });
  await option.click();
}

async function filterTransactionsByDate(
  page: Page,
  occurredOn: string
): Promise<void> {
  await filterTransactionsByRange(page, occurredOn, occurredOn);
}

async function expandAdvancedTransactionFilters(page: Page): Promise<void> {
  const toggle = page.getByTestId('transaction-advanced-filters-toggle');
  await expect(toggle).toBeVisible({ timeout: 15000 });

  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click();
  }

  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

async function filterTransactionsByRange(
  page: Page,
  from: string,
  to: string
): Promise<void> {
  await expandAdvancedTransactionFilters(page);
  const fromInput = page.getByLabel('Date from', { exact: true });
  const toInput = page.getByLabel('Date to', { exact: true });

  await fromInput.fill(from);
  await toInput.fill(to);

  const summaryResponse = page.waitForResponse((response) => {
    if (!response.url().includes('/rpc/category_expense_summary')) {
      return false;
    }

    const body = z
      .object({
        p_from: z.string().nullable().optional(),
        p_to: z.string().nullable().optional(),
      })
      .parse(response.request().postDataJSON());

    return (
      body.p_from?.startsWith(from) === true &&
      body.p_to?.startsWith(to) === true
    );
  });

  await toInput.press('Tab');
  await summaryResponse;
}

async function stubRecurringBackfill(page: Page): Promise<void> {
  await page.route(
    '**/functions/v1/process-recurring-payments',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          processedCount: 0,
          skippedCount: 0,
          processed: [],
          skipped: [],
          backfill: true,
        }),
      });
    }
  );
}

async function openSettingsPanel(
  page: Page,
  panel: 'Wallets' | 'Categories' | 'Category groups'
): Promise<void> {
  await openSettings(page);
  await page.getByRole('button', { name: new RegExp(`^${panel}\\b`) }).click();

  const heading = panel === 'Wallets' ? 'Wallets & balances' : panel;
  await expect(
    page.getByRole('heading', { name: heading, exact: true })
  ).toBeVisible();

  if (panel === 'Categories') {
    await expect(page.locator('#settings-category-search')).toBeVisible({
      timeout: 15000,
    });
  } else if (panel === 'Wallets') {
    await expect(page.getByRole('button', { name: 'Add wallet' })).toBeVisible({
      timeout: 15000,
    });
  }
}

async function expectDefaultCategoryGroups(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Category groups\b/ }).click();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const essentials = page.getByRole('heading', {
      name: 'Essentials',
      exact: true,
    });

    const income = page.getByRole('heading', { name: 'Income', exact: true });

    try {
      await expect(essentials).toBeVisible({ timeout: 3000 });
      await expect(income).toBeVisible({ timeout: 3000 });

      return;
    } catch (error) {
      if (attempt === 4) {
        throw error;
      }

      await page.reload();
      await openSettingsPanel(page, 'Categories');
      await page.getByRole('button', { name: /^Category groups\b/ }).click();
    }
  }
}

async function openDashboard(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
  await expect(
    page.getByRole('heading', { name: DASHBOARD_HEADING })
  ).toBeVisible();
}

async function openTransactions(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Transactions' }).click();
  await expect(page).toHaveURL(/\/transactions(?:\?.*)?$/, {
    timeout: 15000,
  });
  await expect(
    page.getByRole('heading', { name: 'Transactions', exact: true })
  ).toBeVisible();
}

async function openTransactionCreateForm(page: Page): Promise<void> {
  await page.getByTestId('transaction-add-menu-trigger').click();
  await page
    .getByRole('menu')
    .getByRole('menuitem', { name: 'Add transaction' })
    .click();
}

async function openModule(
  page: Page,
  linkName: 'Places' | 'Recurring payments' | 'Mortgages',
  heading: string
): Promise<void> {
  await page.getByRole('button', { name: 'Modules' }).click();
  await page.getByRole('link', { name: linkName }).click();
  await expect(page).toHaveURL(
    linkName === 'Places'
      ? /\/modules\/places$/
      : linkName === 'Mortgages'
      ? /\/modules\/mortgages$/
      : /\/modules\/recurring-payments$/,
    { timeout: 15000 }
  );
  await expect(
    page.getByRole('heading', { name: heading, exact: true })
  ).toBeVisible();
}

async function openSettings(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings$/, { timeout: 15000 });
}

/**
 * Pastes through the real clipboard. Firefox drops the data of synthetic
 * paste events, so copy from a temporary field and press the shortcut. The
 * field lives inside `container` because a modal dialog makes the rest of
 * the page inert.
 */
async function pasteWithKeyboard(
  page: Page,
  container: Locator,
  target: Locator,
  text: string
): Promise<void> {
  const source = await container.evaluateHandle((element) => {
    const textarea = document.createElement('textarea');
    textarea.dataset['e2eClipboardSource'] = '';
    element.append(textarea);

    return textarea;
  });

  const sourceField = container.locator('[data-e2e-clipboard-source]');
  await sourceField.fill(text);
  await sourceField.selectText();
  await page.keyboard.press('ControlOrMeta+C');
  await source.evaluate((element) => element.remove());
  await source.dispose();

  await target.focus();
  await page.keyboard.press('ControlOrMeta+V');
}

function formWithHeading(page: Page, heading: string): Locator {
  return page
    .locator('form')
    .filter({ has: page.getByRole('heading', { name: heading }) })
    .first();
}

test('logs in with the shared e2e account', async ({ page }) => {
  await ensureAuthenticated(page);

  await expect(
    page.getByRole('heading', { name: DASHBOARD_HEADING })
  ).toBeVisible();
});

test('signs out and blocks protected routes afterwards', async ({ page }) => {
  await ensureAuthenticated(page);

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();

  await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
  await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();

  await page.goto('/dashboard');

  await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
  await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
});

test('operates the account menu popover with keyboard and pointer', async ({
  page,
}) => {
  await ensureAuthenticated(page);

  const trigger = page.getByRole('button', { name: 'Settings' });
  const menu = page.getByRole('menu', { name: 'Settings' });
  const items = menu.getByRole('menuitem');

  await trigger.focus();
  await page.keyboard.press('Enter');

  await expect(menu).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(items.first()).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('End');
  await expect(items.last()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items.first()).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');

  // A pointer open stays on the trigger; a click elsewhere closes the menu.
  await trigger.click();
  await expect(menu).toBeVisible();
  await page.getByRole('heading', { name: DASHBOARD_HEADING }).click();
  await expect(menu).toBeHidden();

  // The menu sits next to its trigger, not centered on the screen.
  await trigger.click();

  const triggerBox = await trigger.boundingBox();
  const menuBox = await menu.boundingBox();

  expect(menuBox?.y ?? 0).toBeGreaterThanOrEqual(
    (triggerBox?.y ?? 0) + (triggerBox?.height ?? 0)
  );
  // Aligned to the trigger's end edge (allowing for the avatar's ring).
  expect(
    Math.abs(
      (menuBox?.x ?? 0) +
        (menuBox?.width ?? 0) -
        ((triggerBox?.x ?? 0) + (triggerBox?.width ?? 0))
    )
  ).toBeLessThanOrEqual(16);
});

// Menus only fade. One that also grows or jumps moves its items away from the
// pointer while the user (or Playwright) is about to click them.
test('keeps account menu items in place while the menu opens and closes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ensureAuthenticated(page);

  const trigger = page.getByRole('button', { name: 'Settings' });

  // The menu is closed, so not in the accessibility tree yet.
  const menu = page.getByRole('menu', {
    name: 'Settings',
    includeHidden: true,
  });

  const itemHandle = await menu
    .getByRole('menuitem', { name: 'Settings', includeHidden: true })
    .elementHandle();

  // Clicks the trigger and returns every place the item is displayed at
  // during the 200 ms animation.
  const togglePositions = () =>
    trigger.evaluate(async (button, target) => {
      const seen = new Set<string>();
      button.click();

      const end = performance.now() + 400;

      while (performance.now() < end) {
        await new Promise((resolve) => requestAnimationFrame(resolve));

        const box = target?.getBoundingClientRect();

        // No box: the menu has finished closing.
        if (box?.width) {
          seen.add([box.x, box.y, box.width, box.height].join(' '));
        }
      }

      return Array.from(seen);
    }, itemHandle);

  const opening = await togglePositions();

  await expect(menu).toBeVisible();
  expect(opening).toHaveLength(1);

  const closing = await togglePositions();

  await expect(menu).toBeHidden();
  // Browsers that cannot animate the exit hide the menu at once.
  expect([[], opening]).toContainEqual(closing);
});

test('offers app installation only when the browser allows it', async ({
  page,
}) => {
  await ensureAuthenticated(page);

  const trigger = page.getByRole('button', { name: 'Settings' });
  const installItem = page.getByRole('menuitem', { name: 'Install app' });

  // Without Web Install or an install prompt there is no dead button.
  const webInstall = await page.evaluate(
    () => 'install' in Navigator.prototype
  );

  test.skip(webInstall, 'This browser offers navigator.install() directly.');

  await trigger.click();
  await expect(page.getByRole('menuitem', { name: 'About' })).toBeVisible();
  await expect(installItem).toHaveCount(0);
  await page.keyboard.press('Escape');

  // Chromium fires beforeinstallprompt when the app is installable.
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });

    Object.assign(event, {
      prompt: () => Promise.resolve(),
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    });
    window.dispatchEvent(event);
  });

  await trigger.click();
  await installItem.click();

  await expect(
    page.getByText('Spendist is installed. You can open it from your apps.')
  ).toBeVisible();

  await trigger.click();
  await expect(installItem).toHaveCount(0);
});

test('previews the add menu on mouse hover and keeps it open on click', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'firefox',
    'Playwright Firefox reports an empty pointerType, which the menu does not treat as a hovering mouse.'
  );

  await ensureAuthenticated(page);
  await openTransactions(page);

  const trigger = page.getByTestId('transaction-add-menu-trigger');
  const menu = page.getByRole('menu', { name: 'Open transaction actions' });

  await trigger.hover();
  await expect(menu).toBeVisible();

  // A click right after the hover preview keeps the menu open.
  await trigger.click();
  await expect(menu).toBeVisible();

  // Leaving both the trigger and the menu closes it.
  await page.mouse.move(10, 10);
  await expect(menu).toBeHidden();
});

test('shows password change validation in settings', async ({ page }) => {
  await ensureAuthenticated(page);
  await openSettings(page);

  await expect(page.getByRole('heading', { name: 'Password' })).toBeVisible();
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('Current password is required.')).toBeVisible();

  const currentPassword = page.locator('#current-password');
  const confirmPassword = page.locator('#confirm-new-password');

  await expect(currentPassword).toHaveAttribute('aria-invalid', 'true');
  await expect(currentPassword).toHaveAccessibleDescription(
    'Current password is required.'
  );
  await expect(currentPassword).toBeFocused();

  await fillStableInput(currentPassword, DEFAULT_PASSWORD);
  await fillStableInput(page.locator('#new-password'), 'Next1234');
  await fillStableInput(confirmPassword, 'Different123');

  await page.getByRole('button', { name: 'Change password' }).click();

  await expect(page.getByText('Passwords must match.')).toBeVisible();
  await expect(currentPassword).toHaveAttribute('aria-invalid', 'false');
  await expect(confirmPassword).toHaveAttribute('aria-invalid', 'true');
  await expect(confirmPassword).toHaveAccessibleDescription(
    'Passwords must match.'
  );
});

test.describe('theme before the app boots', () => {
  test.use({ colorScheme: 'dark' });

  test.beforeEach(async ({ page }) => {
    // Without the app bundle, only theme-init.js can set the theme.
    await page.route(/\/main(-\w+)?\.js(\?|$)/, (route) => route.abort());
  });

  test('applies the saved theme', async ({ page }) => {
    await page.goto('/login');
    await page.evaluate(() =>
      localStorage.setItem('spendist-theme', 'spendistDark')
    );
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      'spendistDark'
    );

    await page.evaluate(() =>
      localStorage.setItem('spendist-theme', 'spendistLight')
    );
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      'spendistLight'
    );
  });

  test('follows the system theme when none is saved', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === 'firefox',
      'Playwright Firefox does not apply the emulated color scheme to this page.'
    );

    await page.goto('/login');
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      'spendistDark'
    );
  });
});

test('exposes login field errors to assistive technology', async ({ page }) => {
  await page.goto('/login');

  const form = page.locator('form');
  const email = form.locator('#email');
  const password = form.locator('#password');

  await expect(email).toHaveAttribute('aria-invalid', 'false');

  await form.getByRole('button', { name: 'Log in' }).click();

  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(
    'Enter a valid email address.'
  );
  await expect(email).toBeFocused();
  await expect(password).toHaveAttribute('aria-invalid', 'true');

  await fillStableInput(email, 'reader@example.com');

  await expect(email).toHaveAttribute('aria-invalid', 'false');
  await expect(email).toHaveAccessibleDescription('');

  // Leaving a field with an error announces it once through a polite region.
  await password.focus();
  await password.blur();

  await expect(page.getByTestId('form-error-announcer')).toHaveText(
    'Password: Password is required.'
  );
  await expect(page.getByTestId('form-error-announcer')).toHaveAttribute(
    'aria-live',
    'polite'
  );
});

test('confirms a new account, signs in once, and rejects a reused link', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const name = `Spendist User ${suffix}`;
  const email = `signup-${suffix}@gmail.com`;

  await page.goto('/signup');
  await fillStableInput(page.locator('#name'), name);
  await fillStableInput(page.locator('#email'), email);
  await fillStableInput(page.locator('#password'), DEFAULT_PASSWORD);
  await fillStableInput(page.locator('#confirmPassword'), DEFAULT_PASSWORD);
  await page.getByLabel('First wallet currency').selectOption({ label: 'PLN' });
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(
    page.getByText(
      'Confirm that you are 18 or older and accept the terms to continue.'
    )
  ).toBeVisible();
  await expect(page.locator('#name')).toHaveValue(name);
  await page.locator('#adultConfirmed').check();
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' })
  ).not.toBeVisible();
  await page.locator('#termsAccepted').check();
  await page.getByRole('button', { name: 'Sign up' }).click();

  await expect(page).toHaveURL(/\/signup$/);
  await expect(
    page.getByRole('heading', { name: 'Check your email' })
  ).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();

  await waitForConfirmationEmail(page, email);
  await page.waitForTimeout(1100);
  await page
    .getByRole('button', { name: 'Send the confirmation email again' })
    .click();
  await expect(
    page.getByText(
      'If the account still needs confirmation, a new email has been sent.'
    )
  ).toBeVisible();
  const confirmationUrl = await waitForConfirmationEmail(page, email, 2);

  await page.goto(confirmationUrl);
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
  await expect(
    page.getByText(
      'Email confirmed. You are signed in and can start using Spendist.'
    )
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: DASHBOARD_HEADING })
  ).toBeVisible();

  await openSettingsPanel(page, 'Categories');
  await expect(page.getByText('Food').first()).toBeVisible();
  await expect(page.getByText('Groceries').first()).toBeVisible();
  await expect(page.getByText('Biedronka', { exact: true })).toHaveCount(0);

  await expectDefaultCategoryGroups(page);

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
  await page.goto(confirmationUrl);
  await expect(
    page.getByRole('heading', {
      name: 'This confirmation link cannot be used',
    })
  ).toBeVisible({ timeout: 15000 });

  await page.getByRole('link', { name: 'Back to login' }).click();
  await fillStableInput(page.locator('#email'), email);
  await fillStableInput(page.locator('#password'), DEFAULT_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });

  await openSettings(page);
  await page.getByRole('button', { name: /^Profile\b/ }).click();
  await page.getByRole('button', { name: 'Delete my account' }).click();

  await fillStableInput(
    page.locator('#delete-account-password'),
    DEFAULT_PASSWORD
  );
  await fillStableInput(page.locator('#delete-account-confirmation'), 'DELETE');
  await page
    .getByLabel(
      'I understand that my account and all of its data will be permanently deleted.'
    )
    .check();
  await page
    .getByRole('button', { name: 'Permanently delete account' })
    .click();

  await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
  await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();

  await page.getByRole('link', { name: 'Log in' }).click();
  await fillStableInput(page.locator('#email'), email);
  await fillStableInput(page.locator('#password'), DEFAULT_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('alert')).toBeVisible();
});

test('asks before an email link replaces the signed-in account', async ({
  page,
  browser,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const email = `switch-${suffix}@gmail.com`;
  const signedInEmail = envValueOrDefault('E2E_AUTH_EMAIL', DEFAULT_EMAIL);

  // Another account whose confirmation and recovery links arrive by email.
  await page.goto('/signup');
  await fillStableInput(page.locator('#name'), `Switch User ${suffix}`);
  await fillStableInput(page.locator('#email'), email);
  await fillStableInput(page.locator('#password'), DEFAULT_PASSWORD);
  await fillStableInput(page.locator('#confirmPassword'), DEFAULT_PASSWORD);
  await page.getByLabel('First wallet currency').selectOption({ label: 'PLN' });
  await page.locator('#adultConfirmed').check();
  await page.locator('#termsAccepted').check();
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' })
  ).toBeVisible();

  const confirmationUrl = await waitForConfirmationEmail(page, email);

  await ensureAuthenticated(page);

  await page.goto(confirmationUrl);
  await expect(
    page.getByRole('heading', { name: 'You are already signed in' })
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(signedInEmail)).toBeVisible();
  await page.getByRole('button', { name: 'Stay signed in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
  await expect(
    page.getByRole('heading', { name: DASHBOARD_HEADING })
  ).toBeVisible();

  // Confirming invalidates earlier recovery links, so request one now from a
  // signed-out browser context (/forgot-password redirects signed-in users).
  const signedOut = await browser.newPage();

  await signedOut.goto(new URL('/forgot-password', page.url()).toString());
  await fillStableInput(signedOut.locator('#email'), email);
  await signedOut.getByRole('button', { name: 'Send reset link' }).click();
  await expect(
    signedOut.getByText(
      'If an account exists for this email, a reset link has been sent.'
    )
  ).toBeVisible({ timeout: 15000 });
  await signedOut.close();

  const recoveryUrl = await waitForConfirmationEmail(page, email, 2);

  await page.goto(recoveryUrl);
  await expect(
    page.getByRole('heading', { name: 'You are already signed in' })
  ).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Sign out and continue' }).click();
  await expect(page.locator('#password')).toBeEditable({ timeout: 15000 });
  await expect(page).toHaveURL(/\/reset-password$/);
});

test('uses the profile language and autosaves profile details', async ({
  page,
}, testInfo) => {
  await ensureAuthenticated(page);
  await page.evaluate(() => {
    window.localStorage.setItem('spendist.language', 'pl');
  });
  await page.reload();

  await expect(
    page.getByRole('heading', { name: DASHBOARD_HEADING })
  ).toBeVisible({ timeout: 15000 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.lang))
    .toBe('en');

  await openSettings(page);
  await expect(page.getByRole('heading', { name: 'Password' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Security options' })
  ).toHaveCount(0);

  const fullName = page.locator('#profile-full-name');
  await expect
    .poll(() => fullName.inputValue(), { timeout: 15000 })
    .not.toBe('');
  const originalName = await fullName.inputValue();
  const changedName = `E2E Profile ${uniqueSuffix(testInfo)}`;

  await fillStableInput(fullName, changedName);
  await fullName.press('Tab');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible({
    timeout: 15000,
  });

  await page.reload();
  await openSettings(page);
  await expect(fullName).toHaveValue(changedName, { timeout: 15000 });

  await fillStableInput(fullName, originalName);
  await fullName.press('Tab');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible({
    timeout: 15000,
  });
});

test('keeps settings navigation usable without mobile overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await ensureAuthenticated(page);
  await openSettings(page);

  await expect(page.locator('#profile-full-name')).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Settings sections' })
  ).toBeVisible();

  // A long name without spaces must be truncated, not widen the page.
  await page
    .locator('p.truncate')
    .first()
    .evaluate((name) => {
      name.textContent = 'x'.repeat(120);
    });

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );

  expect(overflow).toBeLessThanOrEqual(1);
});

test('adds transaction and keeps it after reload', async ({
  page,
}, testInfo) => {
  const description = `E2E coffee ${uniqueSuffix(testInfo)}`;

  await ensureAuthenticated(page);
  await openTransactions(page);

  await openTransactionCreateForm(page);
  await expect(
    page.getByRole('heading', { name: 'Add transaction' })
  ).toBeVisible();

  await page.locator('input[formcontrolname="description"]').fill(description);
  await selectFirstTransactionCategory(page);
  await page.locator('input[formcontrolname="amount"]').fill('12.50');
  await page.locator('select[formcontrolname="currency"]').selectOption('PLN');
  await page.getByRole('button', { name: 'Save transaction' }).click();

  await expect(
    page.getByRole('heading', { name: 'Add transaction' })
  ).toHaveCount(0);
  await expect(page.getByText(description)).toBeVisible();

  await page.reload();
  await openTransactions(page);
  await expect(page.getByText(description)).toBeVisible();
});

test('opens a private page directly with its query', async ({ page }) => {
  await ensureAuthenticated(page);

  await page.goto('/transactions?q=direct-visit');

  const search = page.locator('input[type="search"]').first();

  await expect(search).toHaveValue('direct-visit', { timeout: 15000 });
  await expect(page).toHaveURL(/\/transactions\?.*q=direct-visit/);

  await page.reload();
  await expect(search).toHaveValue('direct-visit', { timeout: 15000 });
  await expect(page).toHaveURL(/\/transactions\?.*q=direct-visit/);

  await page.goto('/modules/recurring-payments');
  await expect(
    page.getByRole('heading', { name: 'Active recurring payments' })
  ).toBeVisible({ timeout: 15000 });
  await expect(page).toHaveURL(/\/modules\/recurring-payments$/);
});

test('opens the transaction form as a native modal dialog', async ({
  page,
}, testInfo) => {
  const description = `E2E dialog ${uniqueSuffix(testInfo)}`;

  await ensureAuthenticated(page);
  await openTransactions(page);
  await openTransactionCreateForm(page);

  const dialog = page.getByRole('dialog', { name: 'Add transaction' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveJSProperty('open', true);
  await expect(
    dialog.locator('input[formcontrolname="description"]')
  ).toBeFocused();

  // Opened with showModal(): the page behind it is inert and does not scroll
  // (DaisyUI locks the root while a modal is open).
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(
    true
  );
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.documentElement).overflow)
    )
    .toBe('hidden');

  // Esc in an open dropdown closes only the dropdown.
  await dialog.getByRole('button', { name: 'Category', exact: true }).click();
  const categorySearch = dialog.getByPlaceholder('Search categories...');
  await expect(categorySearch).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(categorySearch).toHaveCount(0);
  await expect(dialog).toBeVisible();

  // "Save and add another" keeps the dialog open and confirms inside it.
  await dialog
    .locator('input[formcontrolname="description"]')
    .fill(description);
  await selectFirstTransactionCategory(page);
  await dialog.locator('input[formcontrolname="amount"]').fill('3.20');
  await dialog.getByRole('button', { name: 'Save and add another' }).click();
  await expect(dialog.getByRole('status')).toHaveText(
    'Transaction saved in the database.'
  );
  await expect(dialog).toBeVisible();

  // Esc closes the dialog and focus returns to the add button.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('transaction-add-menu-trigger')).toBeFocused();
  await expect(page.getByText(description)).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.documentElement).overflow)
    )
    .not.toBe('hidden');
});

test('exposes bulk entry and applies year, month, and amount sorting', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const lowerAmountDescription = `E2E lower amount ${suffix}`;
  const higherAmountDescription = `E2E higher amount ${suffix}`;
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonthIndex = now.getUTCMonth();
  const currentDate = now.toISOString().slice(0, 10);

  const currentMonthStart = new Date(
    Date.UTC(currentYear, currentMonthIndex, 1)
  )
    .toISOString()
    .slice(0, 10);

  const currentMonthEnd = new Date(
    Date.UTC(currentYear, currentMonthIndex + 1, 0)
  )
    .toISOString()
    .slice(0, 10);

  await ensureAuthenticated(page);
  await openTransactions(page);

  const addTrigger = page.getByTestId('transaction-add-menu-trigger');
  await addTrigger.click();
  const bulkAction = page.getByRole('menuitem', { name: 'Add in bulk' });
  await expect(bulkAction).toBeVisible();
  await bulkAction.click();
  const bulkDialog = page.getByRole('dialog');
  await expect(
    bulkDialog.getByRole('heading', { name: 'Add transactions in bulk' })
  ).toBeVisible();

  const firstDateInput = bulkDialog.locator('input[type="date"]').first();
  await expect(firstDateInput).toBeVisible();
  expect(
    (await firstDateInput.boundingBox())?.width ?? 0
  ).toBeGreaterThanOrEqual(128);

  // Copy menus are popovers: in the top layer, above the dialog's scroll box.
  const firstCopyTrigger = bulkDialog.locator('[aria-haspopup="menu"]').first();
  const firstCopyMenu = bulkDialog.locator('[role="menu"]').first();
  await expect(firstCopyMenu).toBeHidden();
  await firstCopyTrigger.click();
  await expect(firstCopyMenu).toBeVisible();
  await expect(firstCopyTrigger).toHaveAttribute('aria-expanded', 'true');
  await firstCopyMenu
    .getByRole('menuitem', { name: 'Fill rows below' })
    .click();
  await expect(firstCopyMenu).toBeHidden();
  await expect(firstCopyTrigger).toHaveAttribute('aria-expanded', 'false');
  await expect(bulkDialog).toBeVisible();

  // Esc closes only the menu, not the dialog around it.
  await firstCopyTrigger.click();
  await expect(firstCopyMenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(firstCopyMenu).toBeHidden();
  await expect(bulkDialog).toBeVisible();

  await bulkDialog
    .getByRole('button', { name: 'Category', exact: true })
    .first()
    .click();
  const categorySearch = bulkDialog.getByPlaceholder('Search categories...');
  await expect(categorySearch).toBeVisible();
  await expect
    .poll(() =>
      categorySearch.evaluate(
        (element) => getComputedStyle(element.parentElement!).position
      )
    )
    .toBe('absolute');

  await pasteWithKeyboard(
    page,
    bulkDialog,
    bulkDialog.locator('input[placeholder="Description"]').first(),
    '2026-07-10\tPasted with Ctrl+V\t25.50\tPLN\tGroceries\tclipboard\t\t1'
  );
  await expect(
    bulkDialog.locator('input[placeholder="Description"]').first()
  ).toHaveValue('Pasted with Ctrl+V');

  await bulkDialog.getByRole('button', { name: 'Cancel' }).click();

  for (const transaction of [
    { description: lowerAmountDescription, amount: '10' },
    { description: higherAmountDescription, amount: '90' },
  ]) {
    await openTransactionCreateForm(page);
    const dialog = page.getByRole('dialog');
    await dialog
      .locator('input[formcontrolname="description"]')
      .fill(transaction.description);
    await dialog
      .locator('input[formcontrolname="occurredOn"]')
      .fill(currentDate);
    await selectFirstTransactionCategory(page);
    await dialog
      .locator('input[formcontrolname="amount"]')
      .fill(transaction.amount);
    await dialog
      .locator('select[formcontrolname="currency"]')
      .selectOption('PLN');
    await dialog.getByRole('button', { name: 'Save transaction' }).click();
    await expect(page.getByText(transaction.description)).toBeVisible();
  }

  await expandAdvancedTransactionFilters(page);
  const year = page.getByTestId('transaction-year-filter');
  const month = page.getByTestId('transaction-month-filter');
  await year.selectOption(currentYear.toString());
  await expect(month).toBeEnabled();
  await expect(month.locator('option')).toHaveCount(13);
  await expect(page.getByLabel('Date from', { exact: true })).toHaveValue(
    `${currentYear}-01-01`
  );
  await expect(page.getByLabel('Date to', { exact: true })).toHaveValue(
    `${currentYear}-12-31`
  );

  await month.selectOption(currentMonthIndex.toString());
  await expect(page.getByLabel('Date from', { exact: true })).toHaveValue(
    currentMonthStart
  );
  await expect(page.getByLabel('Date to', { exact: true })).toHaveValue(
    currentMonthEnd
  );

  await page.getByTestId('transaction-sort-filter').selectOption('amountDesc');
  await expect(page).toHaveURL(new RegExp(`from=${currentMonthStart}`));
  await expect(page).toHaveURL(new RegExp(`to=${currentMonthEnd}`));
  await expect(page).toHaveURL(/sort=amountDesc/);
  await expect(page).toHaveURL(/advanced=1/);
  await page.goBack();
  await expect(page.getByTestId('transaction-sort-filter')).toHaveValue(
    'dateDesc'
  );
  await page.goForward();
  await expect(page.getByTestId('transaction-sort-filter')).toHaveValue(
    'amountDesc'
  );

  const rows = page
    .locator('#transactions-results ul > li')
    .filter({ hasText: suffix });

  await expect(rows.nth(1)).toBeVisible({ timeout: 15000 });
  await expect(rows.nth(0)).toContainText(higherAmountDescription);
  await expect(rows.nth(1)).toContainText(lowerAmountDescription);
});

test('keeps repeated CSV rows on first import and skips a repeat', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const description = `E2E CSV import ${suffix}`;
  const occurredAt = new Date().toISOString();

  const header =
    'id,occurred_at,description,direction,amount,currency,amount_in_default,category_group,category_path,category,wallet,wallet_currency,tags,is_automatic,recurring_scheduled_for,import_source,imported_at';

  const row = [
    `source-${suffix}`,
    occurredAt,
    description,
    'expense',
    '12.34',
    'PLN',
    '12.34',
    'E2E',
    'Unmatched category',
    'Unmatched category',
    'Unmatched wallet',
    'PLN',
    '',
    'false',
    '',
    '',
    '',
  ].join(',');

  const csv = `${header}\n${row}\n${row}`;

  await ensureAuthenticated(page);
  await openTransactions(page);

  const importOnce = async () => {
    await page.getByTestId('transaction-add-menu-trigger').click();
    await page.getByTestId('transaction-import-open').click();

    const importDialog = page.getByRole('dialog', {
      name: 'Import transactions',
    });

    await importDialog.getByRole('tab', { name: 'Paste CSV' }).click();

    const aiPromptButton = importDialog.getByRole('button', {
      name: 'Prepare an AI prompt',
    });

    await expect(aiPromptButton).toBeEnabled();
    await aiPromptButton.click();

    const aiPromptDialog = page.getByRole('dialog', {
      name: 'Create CSV with AI assistance',
    });

    await expect(
      aiPromptDialog.getByTestId('transaction-import-ai-prompt')
    ).toHaveValue(/MANDATORY VERIFICATION/);
    await aiPromptDialog.getByRole('button', { name: 'Close' }).last().click();
    await importDialog.getByTestId('csv-schema-help').click();

    const schemaDialog = page.getByRole('dialog', {
      name: 'Spendist CSV schema',
    });

    await expect(schemaDialog).toBeVisible();
    await schemaDialog.getByRole('button', { name: 'Close' }).click();
    await importDialog.getByTestId('transaction-import-paste').fill(csv);
    await expect(
      importDialog.getByText('Spendist CSV', { exact: true })
    ).toBeVisible();
    await selectFirstRealOption(
      importDialog.getByTestId('transaction-import-wallet')
    );
    await importDialog.getByTestId('transaction-import-review').click();

    const review = page.getByRole('dialog', {
      name: 'Review imported transactions',
    });

    const categoryButtons = review.getByRole('button', {
      name: 'Category',
      exact: true,
    });

    await expect(categoryButtons).toHaveCount(2);
    await selectFirstTransactionCategory(page, categoryButtons.nth(0));
    await selectFirstTransactionCategory(page, categoryButtons.nth(1));
    await review.getByRole('button', { name: 'Save 2' }).click();
  };

  await importOnce();
  await expect(page.getByText(description).first()).toBeVisible({
    timeout: 15000,
  });
  await expect(
    page.getByText(/2 transactions imported; 0 duplicates skipped/)
  ).toBeVisible();

  await importOnce();
  await expect(
    page.getByText(/0 transactions imported; 2 duplicates skipped/)
  ).toBeVisible();
});

test('imports and edits a Biedronka e-receipt before saving', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const editedDescription = `E2E Biedronka import ${suffix}`;

  const receipt = {
    IDZ: `e2e-receipt-${suffix}`,
    header: [{ headerData: { date: new Date().toISOString() } }],
    body: [
      {
        sellLine: {
          name: 'Banan Luz C',
          price: 699,
          total: 664,
          quantity: '0,950',
          isStorno: false,
        },
      },
      {
        discountLine: {
          value: 64,
          isDiscount: true,
          isStorno: false,
        },
      },
      { sumInCurrency: { currency: 'PLN', fiscalTotal: 600 } },
    ],
    data: 'ignored',
    sign: 'ignored',
  };

  await ensureAuthenticated(page);
  await openTransactions(page);
  await page.getByTestId('transaction-add-menu-trigger').click();
  await page.getByTestId('transaction-import-open').click();

  const importDialog = page.getByRole('dialog', {
    name: 'Import transactions',
  });

  await importDialog.getByTestId('transaction-import-file').setInputFiles({
    name: 'receipt.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(receipt)),
  });
  await expect(
    importDialog.getByText('Biedronka e-receipt', { exact: true })
  ).toBeVisible();
  await selectFirstRealOption(
    importDialog.getByTestId('transaction-import-wallet')
  );
  await selectFirstRealOption(
    importDialog.getByTestId('transaction-import-category')
  );
  await importDialog.getByTestId('transaction-import-review').click();

  const review = page.getByRole('dialog', {
    name: 'Review imported transactions',
  });

  await review
    .locator('input[placeholder="Description"]')
    .fill(editedDescription);
  await review.getByRole('button', { name: 'Save 1' }).click();
  await expect(page.getByText(editedDescription)).toBeVisible({
    timeout: 15000,
  });
});

test('selects one category from the default all-categories state', async ({
  page,
}, testInfo) => {
  const description = `E2E category filter ${uniqueSuffix(testInfo)}`;
  await ensureAuthenticated(page);
  await openTransactions(page);

  await openTransactionCreateForm(page);
  await page.locator('input[formcontrolname="description"]').fill(description);
  const categoryLabel = await selectFirstTransactionCategory(page);
  await page.locator('input[formcontrolname="amount"]').fill('19.75');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByText(description)).toBeVisible({ timeout: 15000 });

  const categoryCheckboxes = page.getByTestId('category-filter-checkbox');
  await expect(categoryCheckboxes.first()).toBeVisible();
  const categoryCount = await categoryCheckboxes.count();
  expect(categoryCount).toBeGreaterThan(0);

  for (const categoryCheckbox of await categoryCheckboxes.all()) {
    await expect(categoryCheckbox).toBeChecked();
  }

  const selectedCategoryRow = page
    .getByTestId('category-filter-row')
    .filter({ hasText: categoryLabel })
    .first();

  const selectedCategoryCheckbox = selectedCategoryRow.getByTestId(
    'category-filter-checkbox'
  );

  await selectedCategoryCheckbox.click();
  await expect(selectedCategoryCheckbox).toBeChecked();
  await expect(
    page.locator('[data-testid="category-filter-checkbox"]:checked')
  ).toHaveCount(1);
  await expect
    .poll(() => new URL(page.url()).searchParams.getAll('category').length)
    .toBe(1);
  await expect(page.getByText(description)).toBeVisible({ timeout: 15000 });

  await page.getByTestId('category-filter-clear-all').click();
  await expect(categoryCheckboxes.first()).toBeChecked();
  await expect(
    page.locator('[data-testid="category-filter-checkbox"]:checked')
  ).toHaveCount(categoryCount);
  await expect
    .poll(() => new URL(page.url()).searchParams.getAll('category').length)
    .toBe(0);
});

test('shows transaction tags on the dashboard', async ({ page }, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const description = `E2E tagged expense ${suffix}`;
  const tagName = `e2e-tag-${suffix}`;

  await ensureAuthenticated(page);
  await openTransactions(page);

  await openTransactionCreateForm(page);
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('heading', { name: 'Add transaction' })
  ).toBeVisible();

  await dialog
    .locator('input[formcontrolname="description"]')
    .fill(description);
  await selectFirstTransactionCategory(page);
  await dialog.locator('input[formcontrolname="amount"]').fill('42.24');
  await dialog
    .locator('select[formcontrolname="currency"]')
    .selectOption('PLN');
  await dialog.getByLabel('Tags').fill(tagName);
  await dialog.getByLabel('Tags').press('Enter');
  await expect(
    dialog.locator('.badge').filter({ hasText: tagName })
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Save transaction' }).click();

  await expect(
    dialog.getByRole('heading', { name: 'Add transaction' })
  ).toHaveCount(0);
  await expect(page.getByText(description)).toBeVisible();

  await openDashboard(page);

  const expenseTagsCard = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Expense tags' }) });

  await expect(expenseTagsCard).toBeVisible({ timeout: 15000 });
  await expect(expenseTagsCard).toContainText(tagName, { timeout: 15000 });
  await expect(expenseTagsCard).toContainText('42.24');
});

test('filters transactions from the sidebar tags tab', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const currentDescription = `E2E current tagged expense ${suffix}`;
  const previousDescription = `E2E previous tagged expense ${suffix}`;
  const currentTagName = `e2e-current-tag-${suffix}`;
  const previousTagName = `e2e-previous-tag-${suffix}`;

  await ensureAuthenticated(page);
  await openTransactions(page);

  await openTransactionCreateForm(page);
  let dialog = page.getByRole('dialog');
  await dialog
    .locator('input[formcontrolname="description"]')
    .fill(currentDescription);
  await selectFirstTransactionCategory(page);
  await dialog.locator('input[formcontrolname="amount"]').fill('11.11');
  await dialog
    .locator('select[formcontrolname="currency"]')
    .selectOption('PLN');
  await dialog.getByLabel('Tags').fill(currentTagName);
  await dialog.getByLabel('Tags').press('Enter');
  await dialog.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByText(currentDescription)).toBeVisible();

  await openTransactionCreateForm(page);
  dialog = page.getByRole('dialog');
  await dialog
    .locator('input[formcontrolname="description"]')
    .fill(previousDescription);
  await dialog
    .locator('input[formcontrolname="occurredOn"]')
    .fill(previousMonthStartInput());
  await selectFirstTransactionCategory(page);
  await dialog.locator('input[formcontrolname="amount"]').fill('22.22');
  await dialog
    .locator('select[formcontrolname="currency"]')
    .selectOption('PLN');
  await dialog.getByLabel('Tags').fill(previousTagName);
  await dialog.getByLabel('Tags').press('Enter');
  await dialog.getByRole('button', { name: 'Save transaction' }).click();

  const sidebar = page.locator('aside');
  await sidebar.getByRole('tab', { name: 'Tags' }).click();
  await expect(sidebar.getByRole('button', { name: /All tags/ })).toBeVisible();
  await expect(sidebar).toContainText(currentTagName, { timeout: 15000 });
  await expect(sidebar).not.toContainText(previousTagName);

  await sidebar
    .getByRole('button', { name: new RegExp(currentTagName) })
    .click();
  await expect(page.getByText(currentDescription)).toBeVisible();
  await expect(page.getByText(previousDescription)).toHaveCount(0);
});

test('uses transaction quick-entry controls', async ({ page }, testInfo) => {
  const description = `E2E quick entry ${uniqueSuffix(testInfo)}`;

  await ensureAuthenticated(page);
  await openTransactions(page);
  await page.keyboard.press('n');

  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('heading', { name: 'Add transaction' })
  ).toBeVisible();

  const descriptionInput = dialog.locator(
    'input[formcontrolname="description"]'
  );

  await expect(descriptionInput).toBeFocused();
  await descriptionInput.fill(description);

  const dateInput = dialog.locator('input[formcontrolname="occurredOn"]');
  await dateInput.fill('2026-06-01');
  await dialog.getByRole('button', { name: 'Set today' }).click();
  await expect(dateInput).toHaveValue(futureDateInput(0));

  await selectFirstTransactionCategory(page);
  await dialog.locator('input[formcontrolname="amount"]').fill('9.99');
  await dialog.getByRole('button', { name: 'Save and add another' }).click();

  await expect(
    dialog.getByRole('heading', { name: 'Add transaction' })
  ).toBeVisible();
  await expect(descriptionInput).toHaveValue('');
  await expect(dialog.locator('input[formcontrolname="amount"]')).toHaveValue(
    ''
  );
  await expect(descriptionInput).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await expect(page.getByText(description)).toBeVisible();
});

test('creates place and assigns it to a transaction', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const placeName = `E2E barber ${suffix}`;
  const description = `E2E haircut ${suffix}`;

  await ensureAuthenticated(page);
  await openModule(page, 'Places', 'Places');

  await page.getByRole('button', { name: 'Add place' }).first().click();
  const placeForm = formWithHeading(page, 'Add place');
  await placeForm.locator('input[formcontrolname="name"]').fill(placeName);
  await placeForm
    .locator('input[formcontrolname="street"]')
    .fill('Main Street 12');
  await placeForm.locator('input[formcontrolname="city"]').fill('Zebrzydowice');
  await placeForm.getByRole('button', { name: 'Save place' }).click();

  await expect(
    page.locator('article').filter({ hasText: placeName })
  ).toBeVisible();
  await expect(page.getByText('Zebrzydowice').first()).toBeVisible();

  await openTransactions(page);
  await openTransactionCreateForm(page);
  await page.locator('input[formcontrolname="description"]').fill(description);
  await selectFirstTransactionCategory(page);
  await selectTransactionPlace(page, placeName);
  await page.locator('input[formcontrolname="amount"]').fill('55');
  await page.getByRole('button', { name: 'Save transaction' }).click();

  const transactionRow = page.locator('li').filter({ hasText: description });
  await expect(transactionRow).toBeVisible();
  await expect(transactionRow).toContainText(placeName);

  await openDashboard(page);
  await expect(
    page.getByRole('heading', { name: 'Spending by place' })
  ).toBeVisible();
  const placeSummary = page.locator('article').filter({ hasText: placeName });
  await expect(placeSummary).toBeVisible();
  await expect(placeSummary).toContainText('55');
});

test('creates and selects a place without leaving the transaction draft', async ({
  page,
}, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const placeName = `E2E inline place ${suffix}`;
  const description = `E2E inline purchase ${suffix}`;

  await ensureAuthenticated(page);
  await openTransactions(page);
  await openTransactionCreateForm(page);

  const dialog = page.getByRole('dialog');
  await dialog
    .locator('input[formcontrolname="description"]')
    .fill(description);
  await selectFirstTransactionCategory(page);
  await dialog.locator('input[formcontrolname="amount"]').fill('17.50');
  await dialog.getByRole('button', { name: 'Place', exact: true }).click();
  await dialog.getByTestId('add-transaction-place').click();

  const placeForm = dialog.getByTestId('transaction-new-place-form');
  await expect(
    placeForm.locator('input[formcontrolname="name"]')
  ).toBeFocused();
  await placeForm.locator('input[formcontrolname="name"]').fill(placeName);
  await placeForm.locator('input[formcontrolname="city"]').fill('Kraków');

  const savePlace = placeForm.getByRole('button', { name: 'Save place' });

  const noteBottom = await placeForm
    .locator('textarea[formcontrolname="note"]')
    .evaluate((note) => note.getBoundingClientRect().bottom);

  const saveTop = await savePlace.evaluate(
    (button) => button.getBoundingClientRect().top
  );

  expect(saveTop - noteBottom).toBeGreaterThanOrEqual(8);
  await savePlace.click();

  await expect(placeForm).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: 'Place', exact: true })
  ).toContainText(placeName);
  await expect(
    dialog.locator('input[formcontrolname="description"]')
  ).toHaveValue(description);
  await expect(dialog.locator('input[formcontrolname="amount"]')).toHaveValue(
    '17.50'
  );
  await dialog.getByRole('button', { name: 'Save transaction' }).click();

  await expect(
    page.locator('li').filter({ hasText: description })
  ).toContainText(placeName);
  await openModule(page, 'Places', 'Places');
  await expect(
    page.locator('article').filter({ hasText: placeName })
  ).toBeVisible();
});

test('updates transaction exchange rate in edit form', async ({
  page,
}, testInfo) => {
  const description = `E2E exchange ${uniqueSuffix(testInfo)}`;

  await ensureAuthenticated(page);
  await openTransactions(page);
  await filterTransactionsByDate(page, '2026-05-29');
  await openTransactionCreateForm(page);

  await page.locator('input[formcontrolname="description"]').fill(description);
  await page.locator('input[formcontrolname="occurredOn"]').fill('2026-05-29');
  const categoryLabel = await selectFirstTransactionCategory(page);

  const categoryFilter = page
    .getByTestId('category-filter-row')
    .filter({ hasText: categoryLabel });

  const categoryAmount = categoryFilter.locator('span').last();
  const categoryTotalBefore = Math.abs(await currencyAmount(categoryAmount));

  await page.locator('input[formcontrolname="amount"]').fill('10');
  await page.locator('select[formcontrolname="currency"]').selectOption('USD');
  await page.getByRole('button', { name: 'Show advanced fields' }).click();

  const initialDefaultAmount = page.locator(
    'input[formcontrolname="foreignAmount"]'
  );

  await expect.poll(() => initialDefaultAmount.inputValue()).toBe('36.39');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByText(description)).toBeVisible();

  await expect
    .poll(
      async () =>
        Math.abs(await currencyAmount(categoryAmount)) - categoryTotalBefore
    )
    .toBeCloseTo(36.39, 2);

  const transactionRow = page.locator('li').filter({ hasText: description });
  await transactionRow.getByRole('button', { name: 'Edit' }).click();
  await expect(
    page.getByRole('heading', { name: 'Edit transaction' })
  ).toBeVisible();
  await expect(page.locator('select[formcontrolname="currency"]')).toHaveValue(
    'USD'
  );

  await page.getByRole('button', { name: 'Show advanced fields' }).click();

  const defaultAmountInput = page.locator(
    'input[formcontrolname="foreignAmount"]'
  );

  await defaultAmountInput.fill('1');
  await page.getByRole('button', { name: 'Update exchange rate' }).click();

  await expect
    .poll(() => defaultAmountInput.inputValue())
    .toMatch(/^[1-9]\d*(\.\d{2})$/);
  await expect(defaultAmountInput).not.toHaveValue('1');

  await page.getByRole('button', { name: 'Update transaction' }).click();
  await expect(
    page.getByRole('heading', { name: 'Edit transaction' })
  ).toHaveCount(0);
  await expect(transactionRow).toContainText('PLN');

  await page.reload();
  await openTransactions(page);
  await filterTransactionsByDate(page, '2026-05-29');
  await expect(
    page.locator('li').filter({ hasText: description })
  ).toContainText('PLN');
});

test('adds recurring payment with selected currency', async ({
  page,
}, testInfo) => {
  const name = `E2E hosting ${uniqueSuffix(testInfo)}`;

  await stubRecurringBackfill(page);
  await ensureAuthenticated(page);
  await openModule(page, 'Recurring payments', 'Active recurring payments');

  await page
    .getByRole('button', { name: /Add recurring/i })
    .last()
    .click();
  await expect(
    page.getByRole('heading', { name: 'Schedule a recurring payment' })
  ).toBeVisible();

  await page.locator('#recurring-name').fill(name);
  await selectFirstCategoryOption(page);
  await selectFirstRealOption(page.locator('#recurring-wallet'));
  await page.locator('#recurring-amount').fill('29.99');
  await page.locator('select[formcontrolname="currency"]').selectOption('USD');
  await page.locator('#recurring-schedule-frequency').selectOption('monthly');
  await page.locator('#recurring-start-date').fill(futureDateInput(7));
  await page.getByRole('button', { name: 'Save recurring payment' }).click();

  await expect(
    page.getByRole('heading', { name: 'Schedule a recurring payment' })
  ).toHaveCount(0);
  await expect(page.getByText(name)).toBeVisible();
  await expect(
    page.getByRole('listitem').filter({ hasText: name }).getByText('USD')
  ).toBeVisible();

  await page.reload();
  await openModule(page, 'Recurring payments', 'Active recurring payments');
  await expect(page.getByText(name)).toBeVisible();
  await expect(
    page.getByRole('listitem').filter({ hasText: name }).getByText('USD')
  ).toBeVisible();
});

test('backfills transactions for a recurring payment ended in the past', async ({
  page,
}, testInfo) => {
  const name = `E2E recurring history ${uniqueSuffix(testInfo)}`;
  const startDate = monthStartInput(2);
  const endDate = previousMonthEndInput();

  await ensureAuthenticated(page);
  await openModule(page, 'Recurring payments', 'Active recurring payments');
  await page
    .getByRole('button', { name: /Add recurring/i })
    .last()
    .click();

  await page.locator('#recurring-name').fill(name);
  await selectFirstCategoryOption(page);
  await selectFirstRealOption(page.locator('#recurring-wallet'));
  await page.locator('#recurring-amount').fill('12');
  await page.locator('select[formcontrolname="currency"]').selectOption('PLN');
  await page.locator('#recurring-schedule-frequency').selectOption('monthly');
  await page.locator('input[formcontrolname="scheduleDayOfMonth"]').fill('1');
  await page.locator('#recurring-start-date').fill(startDate);
  await page.locator('#recurring-end-date').fill(endDate);

  const backfillResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/functions/v1/process-recurring-payments') &&
      response.request().method() === 'POST'
  );

  await page.getByRole('button', { name: 'Save recurring payment' }).click();

  const response = await backfillResponse;
  const responseBody = await response.text();
  expect(
    response.ok(),
    `Backfill failed with HTTP ${response.status()}: ${responseBody}`
  ).toBe(true);

  const result = z
    .object({
      processedCount: z.number().optional(),
      skippedCount: z.number().optional(),
    })
    .parse(JSON.parse(responseBody));

  expect(result.skippedCount).toBe(0);
  expect(result.processedCount).toBeGreaterThanOrEqual(2);
  await expect(
    page.getByRole('heading', { name: 'Schedule a recurring payment' })
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('link', { name, exact: true }).click();
  await expect(page).toHaveURL(/\/modules\/recurring-payments\/[0-9a-f-]{36}$/);

  // The page also opens directly, without the list.
  await page.reload();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();

  const history = page.getByTestId('recurring-history').getByRole('listitem');

  await expect(history).toHaveCount(2);
  await history.first().getByRole('button', { name: 'Edit' }).click();

  const editForm = page.getByRole('dialog');

  await editForm.locator('input[formcontrolname="amount"]').fill('15');
  await editForm.locator('button[type="submit"]').click();
  await expect(editForm).toHaveCount(0);
  await expect(history.first()).toContainText('15.00');
  await expect(history.last()).toContainText('12.00');

  await openTransactions(page);
  await filterTransactionsByRange(page, startDate, endDate);
  await expect(
    page.locator('#transactions-results > ul > li').filter({ hasText: name })
  ).toHaveCount(2);
});

test('stopped recurring payments keep reopened amounts out of the posting form', async ({
  page,
}, testInfo) => {
  const name = `E2E variable pause ${uniqueSuffix(testInfo)}`;
  const startDate = monthStartInput(1);

  await ensureAuthenticated(page);
  await openModule(page, 'Recurring payments', 'Active recurring payments');
  await page
    .getByRole('button', { name: /Add recurring/i })
    .last()
    .click();

  await page.locator('#recurring-name').fill(name);
  await selectFirstCategoryOption(page);
  await selectFirstRealOption(page.locator('#recurring-wallet'));
  await page.locator('#recurring-amount-mode').selectOption('variable');
  await page.locator('#recurring-schedule-frequency').selectOption('monthly');
  await page.locator('input[formcontrolname="scheduleDayOfMonth"]').fill('1');
  await page.locator('#recurring-start-date').fill(startDate);
  await page.locator('#recurring-end-date').fill(futureDateInput(45));
  await page.getByRole('button', { name: 'Save recurring payment' }).click();

  const pendingSection = page
    .getByRole('heading', { name: 'Pending amounts' })
    .locator('..')
    .locator('..');

  const pendingRows = pendingSection.locator('li').filter({ hasText: name });

  await expect(pendingRows.first()).toBeVisible();
  await pendingRows
    .first()
    .getByRole('spinbutton', { name: 'Actual amount' })
    .fill('1');
  await pendingRows.first().getByRole('button', { name: 'Post' }).click();

  const recurringCard = page.locator('li').filter({
    has: page.getByRole('heading', { name, exact: true }),
  });

  await expect(recurringCard).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await recurringCard.getByRole('button', { name: 'Stop' }).click();
  await page.getByRole('button', { name: 'Stopped', exact: true }).click();
  await expect(recurringCard).toBeVisible();
  await expect(pendingRows).toHaveCount(0);

  await openTransactions(page);
  await filterTransactionsByDate(page, startDate);

  const postedTransaction = page
    .locator('#transactions-results > ul > li')
    .filter({ hasText: name });

  await expect(postedTransaction).toHaveCount(1);
  page.once('dialog', (dialog) => dialog.accept());
  await postedTransaction.getByRole('button', { name: 'Delete' }).click();
  await expect(postedTransaction).toHaveCount(0);

  await openModule(page, 'Recurring payments', 'Active recurring payments');
  await page.getByRole('button', { name: 'Stopped', exact: true }).click();
  await expect(recurringCard).toBeVisible();
  await expect(pendingRows).toHaveCount(0);

  page.once('dialog', (dialog) => dialog.accept());
  await recurringCard.getByRole('button', { name: 'Resume' }).click();
  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await expect(pendingRows.first()).toBeVisible();
});

test('creates wallet and keeps it after reload', async ({ page }, testInfo) => {
  const walletName = `E2E wallet ${uniqueSuffix(testInfo)}`;

  await ensureAuthenticated(page);
  await openSettingsPanel(page, 'Wallets');
  await page.getByRole('button', { name: 'Add wallet' }).click();

  const form = formWithHeading(page, 'Create wallet');
  await form.locator('input[formcontrolname="name"]').fill(walletName);
  await form
    .locator('select[formcontrolname="currencyId"]')
    .selectOption({ label: 'EUR' });
  await form.getByRole('button', { name: 'Save wallet' }).click();

  const walletCard = page.locator('article').filter({ hasText: walletName });
  await expect(walletCard).toBeVisible();
  await expect(walletCard).toContainText('EUR');

  await page.reload();
  await openSettingsPanel(page, 'Wallets');
  await expect(
    page.locator('article').filter({ hasText: walletName })
  ).toContainText('EUR');
});

test('creates category group and category', async ({ page }, testInfo) => {
  const suffix = uniqueSuffix(testInfo);
  const groupName = `E2E group ${suffix}`;
  const categoryName = `E2E category ${suffix}`;

  await ensureAuthenticated(page);
  await openSettingsPanel(page, 'Categories');
  await page.getByRole('button', { name: /^Category groups\b/ }).click();
  await page.getByRole('button', { name: 'New category group' }).click();

  const groupForm = page.getByRole('dialog').locator('form');
  await groupForm.locator('input[formcontrolname="name"]').fill(groupName);
  await groupForm.getByRole('button', { name: 'Create group' }).click();

  await expect(page.getByRole('heading', { name: groupName })).toBeVisible();

  await page.getByRole('button', { name: /^Categories\b/ }).click();
  await page.getByRole('button', { name: 'Add category', exact: true }).click();

  const categoryForm = page.getByRole('dialog').locator('form');
  await categoryForm
    .locator('input[formcontrolname="name"]')
    .fill(categoryName);
  await categoryForm
    .locator('select[formcontrolname="groupId"]')
    .selectOption({ label: groupName });
  await categoryForm.getByRole('button', { name: 'Create category' }).click();

  await expect(page.getByText(categoryName).first()).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: new RegExp(`${categoryName}.*${groupName}`),
    })
  ).toBeVisible();

  await page.reload();
  await openSettingsPanel(page, 'Categories');
  await page.locator('#settings-category-search').fill(categoryName);
  await expect(page.getByText(categoryName).first()).toBeVisible();

  await page.getByRole('button', { name: new RegExp(categoryName) }).click();
  const editor = page.getByRole('dialog');
  await expect(
    editor.getByRole('heading', { name: 'Edit category' })
  ).toBeVisible();
  await editor.locator('input[name="name"]').fill(`${categoryName} draft`);
  page.once('dialog', (dialog) => dialog.dismiss());
  await editor.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor.locator('input[name="name"]')).toHaveValue(
    `${categoryName} draft`
  );
  page.once('dialog', (dialog) => dialog.accept());
  await editor.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor).toHaveCount(0);

  await page.getByRole('button', { name: /^Category groups\b/ }).click();
  await expect(page.getByRole('heading', { name: groupName })).toBeVisible();
  await page
    .getByRole('heading', { name: groupName })
    .locator('..')
    .locator('..')
    .getByRole('button', { name: 'View categories' })
    .click();
  await expect(page.getByRole('combobox', { name: 'Group' })).not.toHaveValue(
    ''
  );
  await expect(page.getByText(categoryName).first()).toBeVisible();
});

test('hides preview modules from an ordinary account', async ({ page }) => {
  await ensureAuthenticated(page);
  await page.getByRole('button', { name: 'Modules' }).click();
  await expect(page.getByRole('link', { name: 'Places' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Mortgages' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Allowance' })).toHaveCount(0);

  await page.goto('/modules/mortgages');
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
});

test('creates a mortgage simulation and attaches planned installments', async ({
  page,
}, testInfo) => {
  const name = `E2E mortgage ${uniqueSuffix(testInfo)}`;
  await ensureAuthenticated(
    page,
    envValueOrDefault('E2E_ADMIN_EMAIL', DEFAULT_ADMIN_EMAIL)
  );
  await openModule(page, 'Mortgages', 'Mortgage loans');
  await page.getByRole('button', { name: 'Create mortgage' }).click();

  await page.locator('input[formcontrolname="name"]').fill(name);
  await page.locator('input[formcontrolname="principal"]').fill('120000');
  await page.locator('input[formcontrolname="disbursedOn"]').fill('2026-01-01');
  await page
    .locator('input[formcontrolname="firstInstallmentOn"]')
    .fill('2026-02-01');
  await page.locator('input[formcontrolname="termMonths"]').fill('12');
  await selectFirstRealOption(
    page.locator('select[formcontrolname="walletId"]')
  );
  await selectFirstRealOption(
    page.locator('select[formcontrolname="categoryId"]')
  );
  await page.getByRole('button', { name: 'Next' }).click();

  await page.locator('input[formcontrolname="startsOn"]').fill('2026-01-01');
  await page.locator('select[formcontrolname="type"]').selectOption('fixed');
  await page.locator('input[formcontrolname="fixedRate"]').fill('6');
  await page.getByRole('button', { name: 'Next' }).click();
  await page
    .getByRole('button', { name: 'Generate repayment simulation' })
    .click();

  await expect(
    page.getByRole('img', { name: 'Remaining mortgage principal over time' })
  ).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(12);
  page.once('dialog', (dialog) => dialog.accept());
  await page
    .getByRole('button', { name: 'Add transactions to wallet' })
    .click();
  await expect(page.getByText('In wallet')).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Remove from transactions' }).click();
  await expect(
    page.getByRole('button', { name: 'Add transactions to wallet' })
  ).toBeVisible();
});
