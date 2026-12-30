# Recurring payments

## What it does

Recurring payments model expected repeated income or expense, such as a subscription, salary, or bill. A record supports fixed or variable amount, direction, currency, wallet, category, tags, schedule, and optional end date.

A recurring payment can also have a brand logo, chosen with the same picker as places (bundled Simple Icons, Dashboard Icons from jsDelivr on request, an uploaded image, or pasted SVG code; see the Logos section of `doc/features/places-and-dashboard-insights.md`). The logo appears on the payment's card, next to its pending occurrences and in the recurring-source badge of generated transactions. Allowance schedules are created without a logo.

## Schedule

The form offers four frequencies, each with a local time: daily, weekly (day of week), monthly (day of month) and yearly (month and day). The schedule is stored as a UTC cron expression in `recurring_transactions.schedule`; the form converts the local choice to UTC and back when editing. A yearly schedule is stored as `minute hour day month *` and is converted with the UTC offset of its next occurrence, so daylight saving does not shift it. The yearly day is capped at the length of the chosen month, with February capped at 28 so the payment runs every year. The list shows a yearly schedule as a localized date, for example "Yearly on March 15 at 09:30".

Users can create, edit, delete, and filter recurring records by active, stopped, or all status. The module also exposes statistics, category/tag summaries, a monthly plan, and pending occurrences.

Variable-amount occurrences ask for an actual amount only while their recurring record is active. Stopping a record hides its outstanding amount prompts, including a prompt reopened after its posted transaction is deleted. Resuming the record makes still-unposted occurrences available again.

## Payment page

Choosing a payment on the list opens its own page, `/modules/recurring-payments/<id>`. It shows the same details and actions as the list card (edit, stop or resume, delete) and, below them, every completed transaction the payment has created, newest first, with their number. Each transaction can be edited in the ordinary transaction form or deleted; both change only that transaction, not the payment or its schedule. Editing the payment does not change transactions it has already created. Deleting it returns to the list and keeps its transactions, which are no longer linked to it. Imported transactions are not linked to a payment, so they do not appear here. Pending amounts of variable payments are entered on the list.

An id that does not belong to the signed-in user shows a "does not exist" message. Like other private pages, it is rendered only in the browser (see [Preferences, notifications and platform](preferences-notifications-and-platform.md)).

## Automatic transaction creation

Supabase-native scheduled work evaluates due occurrences and creates ordinary Spendist transaction records. Those records are marked automatic and appear in transactions and the dashboard's recurring widget. Related activity can appear as notifications; with email notifications enabled, the email lists the payment name, amount, date, wallet, category and frequency (see [Email and administration](email-and-administration.md)).

Creating a recurring payment whose start and end dates are both in the past backfills every scheduled occurrence within that historical range. Spendist finalizes the recurring record only after those due transactions have been processed. Repeated processing is idempotent and does not create another transaction for an already recorded occurrence.

Each scheduled pass reads every active schedule in pages, least recently run first, and books at most 100 occurrences in total and at most 20 per account (`RECURRING_PAYMENTS_MAX_RUNS`, `RECURRING_PAYMENTS_MAX_RUNS_PER_OWNER`); schedules left over are first in the next pass. Due occurrences are found day by day, so the cost does not grow with how often a schedule fires or how far back its start date is.

## Boundary

This feature tracks a planned or completed record inside Spendist. It does not pay an invoice, access a bank account, or move money in the real world.
