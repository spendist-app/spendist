# Preferences, notifications, and platform behavior

## Language and theme

Spendist supports English and Polish through Transloco. Before authentication it
uses a saved browser preference when present, then a matching browser language
or the English default. After authentication, the language stored in the
user's profile becomes authoritative and updates both the interface and the
document's `lang` attribute.

Profile details in `/settings` are always editable. Full name saves after a
short typing pause or when the field loses focus; language and IANA timezone
save immediately after selection. The interface reports saving, success, or a
retryable failure without a general Save button. A failed language change is
rolled back to the last stored profile value.

Signed-out navigation presents English and Polish as accessible flag buttons. The active flag is visibly selected, and changing it while browsing the blog opens the other language edition's home page. The compact public header keeps its logo, blog link, language control, and authentication actions in one row, including narrow mobile layouts.

Near its footer, the public landing page presents a compact cross-reference to Tickist, another open-source project from the same creator. Separate external links open the hosted Tickist application and its public GitHub repository in a new tab.

The theme follows the operating system's light/dark preference, including changes while the app is open. The theme switch in the account menu picks the opposite of the theme shown; that choice is saved locally only when it differs from the system preference, and the menu labels a theme that follows the system. Switching back to the system's scheme removes the saved choice. A saved choice is kept when the system later changes to match it, and other open tabs pick up a change. The browser toolbar colour (`theme-color`) and `color-scheme` follow the theme in use.

The app opts into the operating system text size (`<meta name="text-scale">`) where the browser supports it.

Read-only dialogs (About, CSV schema, AI prompt) also close on a click outside their content. Dialogs with form input close only through their buttons or `Esc`.

Notices (global notices, the app update notice and transaction toasts) render inside permanent `role="status"` live regions, so screen readers announce each new message.

## Notifications

The notification menu is scoped to the authenticated user and refreshes through Supabase Realtime. It shows recent records and an unread count; users can mark all unread displayed notifications as read. Each notification uses the details stored for its own type, such as a recurring transaction's name, amount, and currency or an Allowance inviter's name. Allowance invitation actions use the stored invitation ID.

Current notification types include automatic recurring transaction creation, a recurring payment ending, exchange-rate synchronisation failure (administrators only), a newly confirmed account (administrators only, aggregate count without the account's identity), Allowance invitations received, accepted or declined, received allowance, and Allowance expenses added to a recipient's account.

Each notification can also be sent by email. The Settings profile panel has a global opt-in switch, disabled by default, and per-type checkboxes stored in `profiles.email_notification_muted_types`. Emails contain the notification details (for example the recurring payment name, amount, date, wallet and category) and a footer link to the email preferences at `/settings#email-notifications`; see [Email and administration](email-and-administration.md).

## Platform behavior

The application is mobile-first Angular with SSR/hydration, zoneless change detection, and a production service worker. A Cloudflare Worker serves it, adds security headers, and exposes public runtime configuration through `/env.js`.

Pages that need a signed-in user are rendered only in the browser. `apps/web/src/app/private-paths.ts` lists their first path segments; `app.routes.server.ts` skips them when prerendering and the Worker answers with the empty client shell, `no-store` and `noindex`. A direct visit, reload or shared link therefore keeps its path and query, for example transaction filters. Signed-out visitors are redirected by the route guards. Add the segment there when a new private section is created.

Dates and numbers follow the selected app language, not the browser's: `en-US` for English and `pl-PL` for Polish. Templates use the `localizedDate` and `localizedNumber` pipes from `shared/localized-format`; Angular's own `date` and `number` pipes always format in English.

Static assets, including `robots.txt` and `sitemap.xml`, are in `apps/web/public/`. Indexable public content includes the landing page, localized blog routes, and the Polish privacy-policy and terms pages generated from `docs/legal/`.
