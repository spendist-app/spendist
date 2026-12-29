const en = {
  featureFlags: {
    hidePreview: 'Hide preview modules',
    hidePreviewHelp:
      'Hides Allowance and Mortgages so you see the app like a regular user. Regular users never see these modules. The setting applies only to this browser.',
  },
  emailAdmin: {
    title: 'Administration',
    refresh: 'Refresh',
    delay:
      'SES is read every 5 minutes. This view is refreshed manually. AWS acceptance does not confirm inbox delivery. Monitoring and SNS can fail; alerts are not a spending block.',
    error: 'Access denied or statistics unavailable.',
    stale:
      'SES data is missing or stale. Sending is blocked until a successful read.',
    accepted: 'SES accepted · last 24h',
    attempts: 'Reserved attempts · last 24h',
    awsUsage: 'AWS recipients · last 24h',
    state: 'Status',
    awsState: 'AWS sending status',
    enabled: 'Enabled',
    disabled: 'Disabled',
    region: 'AWS region',
    expected: 'Expected AWS quota and rate',
    rate: 'Actual AWS sending rate',
    thresholds: 'Warning thresholds',
    lastAttempt: 'Last read attempt',
    lastSuccess: 'Last successful read',
    queue: 'Queue · retained 7 days',
    queued: 'Queued',
    sending: 'Sending',
    failed: 'Failed',
    unknown: 'Uncertain result',
    expired: 'Expired',
    alerts: 'Recent alerts',
    event: 'Event',
    observed: 'Observed',
    published: 'SNS accepted / attempts',
    active: 'Active',
    resolved: 'Resolved',
    noAlerts: 'No alerts recorded.',
    events: {
      usage_80: '80% usage',
      usage_95: '95% usage',
      aws_quota_exhausted: 'AWS quota exhausted',
      app_limit_exhausted: 'Application limit exhausted',
      quota_mismatch: 'AWS quota or region differs',
      sending_disabled: 'AWS sending disabled',
      ses_account_problem: 'SES account problem',
      monitor_read_failed: 'SES read failed',
      delivery_problem: 'Delivery failure or uncertain result',
      queue_delayed: 'Queue delayed',
    },
    section: 'Email',
    healthOk: 'Sending works',
    healthStale: 'No current reading',
    healthDisabled: 'Sending disabled',
    details: 'Details',
    view: 'View',
  },
  adminUsage: {
    title: 'Usage',
    error: 'Usage statistics are unavailable.',
    asOf: 'As of',
    accounts: 'Accounts',
    accountsHint: '+{{week}} in 7 days · +{{month}} in 28 days',
    firstUse: 'First use',
    firstUseHint: 'At least 3 expenses · +{{week}} in 7 days',
    regular: 'Regular',
    regularHint: 'Expenses in 2 weeks of the last 28 days',
    active: 'Active in 7 days',
    activeHint: 'Signed in within 14 days: {{count}}',
    funnel: 'New accounts from 28 days',
    funnelSteps: {
      registered: 'Sign-up',
      confirmed: 'Email confirmed',
      signed_in: 'Signed in',
      with_transaction: 'First expense',
      first_use: 'Three expenses',
    },
    returns: 'Return on days 7–14 after first use',
    returnsValue: '{{returned}} of {{windows}}',
    returnsEmpty: 'Too early to tell',
    weeks: 'Last 8 weeks',
    weekStart: 'Week of',
    newAccounts: 'New accounts',
    firstUses: 'First uses',
    activeAccounts: 'Active accounts',
    note: 'Aggregate counts only, without administrator, test and demo accounts. Manually entered expenses are counted. Weeks start on Monday, Europe/Warsaw time.',
  },
  emailPreferences: {
    title: 'Email notifications',
    description:
      'Optional emails include the notification details, such as the name, amount, date, wallet and category of a recurring payment, and a link to Spendist. Authentication and invitation emails remain necessary. All emails share a limit of 100 recipients per rolling 24 hours.',
    label: 'Send me email notifications',
    typesLabel: 'Email me about:',
    types: {
      recurring_transaction_created: 'Created recurring transactions',
      recurring_transaction_ended: 'Ended recurring payments',
      allowance_invitation_accepted: 'Accepted Allowance invitations',
      allowance_invitation_declined: 'Declined Allowance invitations',
      allowance_received: 'Received allowance',
      allowance_expense_added: 'Allowance expenses',
      exchange_rates_sync_failed: 'Exchange rate sync failures',
      new_account_confirmed: 'New accounts',
    },
    error: 'Could not save or read your preference.',
  },

  analytics: {
    title: 'Allow visit statistics?',
    description:
      'With your consent, Google Analytics uses cookies to measure visits to our home page, blog and legal pages only while you are signed out. We do not send account data, finances or form contents. Refusal does not affect Spendist. You can change your choice at any time using Analytics preferences at the bottom of the page.',
    accept: 'Allow analytics',
    reject: 'Reject / withdraw',
    settings: 'Analytics preferences',
  },
  appUpdate: {
    title: 'A new version is available',
    description: 'Refresh the page to load the latest Spendist improvements.',
    refresh: 'Refresh now',
    dismiss: 'Dismiss update notification',
  },
  common: {
    appName: 'Spendist',
    language: {
      label: 'Language',
      english: 'English',
      polish: 'Polski',
    },
    theme: {
      light: 'Light',
      dark: 'Dark',
      useLight: 'Use light theme',
      useDark: 'Use dark theme',
      systemLight: 'System (light)',
      systemDark: 'System (dark)',
    },
    status: {
      checkingSession: 'Checking session',
    },
    actions: {
      login: 'Log in',
      signup: 'Sign up',
      cancel: 'Cancel',
      saveChanges: 'Save changes',
      createCategory: 'Create category',
      addCategory: 'Add category',
      addFirstCategory: 'Add your first category',
      addGroup: 'Add category group',
      createGroup: 'Create group',
      openProfileEditor: 'Edit profile',
      manageSecurity: 'Security options',
      dismiss: 'Dismiss',
      close: 'Close',
      delete: 'Delete',
      viewCategories: 'View categories',
      deleteGroup: 'Delete group',
      remove: 'Remove',
      back: 'Back',
      next: 'Next',
    },
    iconPicker: {
      none: 'No icon selected',
      clear: 'Clear',
      searchPlaceholder: 'Search icons',
      noResults: 'No icons match “{{query}}”.',
      customInfo:
        'Icon “{{icon}}” isn’t part of the Heroicons set, but it will be kept as-is.',
    },
  },
  oauthConsent: {
    badge: 'External access',
    title: 'Connect an app to Spendist',
    subtitle:
      'Review what this OAuth client can do with your Spendist account.',
    loading: 'Loading authorization request',
    accessTitle: 'Requested Spendist access',
    accessRead:
      'Read wallets, transactions, categories, recurring payments, summaries, and Allowance state.',
    accessWrite:
      'Create and update supported personal-finance records and mark notifications as read.',
    accessDelete:
      'Prepare deletions and execute them only after a separate, short-lived confirmation.',
    scope: 'OAuth scope',
    warning:
      'Only continue if you trust this application. You can revoke its OAuth grant later.',
    redirectTitle: 'Approving sends access to',
    redirectUnknown: 'Unknown address',
    clientUnverified:
      'The name and website above are chosen by the application and are not verified by Spendist.',
    thirdPartyWarning:
      'This is a third-party application, not operated by Spendist. Approving sends access to your Spendist account to {{host}}. Continue only if you started this connection and recognize that domain.',
    thirdPartyWarningUnknown:
      'This is a third-party application, not operated by Spendist, and its redirect address is unknown. Do not continue unless you started this connection.',
    allowWrite: 'Also allow changes to my data',
    allowWriteHint:
      'Without this, the application can only read your data. With it, the application can create and update records, mark notifications as read, and delete records after a separate confirmation.',
    deny: 'Deny',
    approve: 'Allow access',
  },
  connectedApps: {
    back: 'Settings',
    title: 'Connected applications',
    subtitle:
      'Connect an AI assistant (for example Claude, ChatGPT or Cursor) to Spendist through MCP (Model Context Protocol). The assistant sees your data only after you approve it, and you can revoke access at any time.',
    serverUrl: 'MCP server URL',
    copy: 'Copy',
    copied: 'Copied',
    howTo: 'How to connect an assistant',
    steps: {
      add: 'In your AI assistant settings, add a custom connector or MCP server and paste the URL above.',
      approve:
        'Sign in to Spendist and approve access. By default the assistant can only read your data; tick “Also allow changes to my data” if it should also make changes.',
      manage:
        'Review and disconnect connected applications under “Manage access”.',
    },
    loading: 'Loading connected applications',
    empty: 'No external applications currently have access.',
    scopes: 'Scopes',
    revoke: 'Revoke access',
    manage: 'Manage access',
  },
  legal: {
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    navigation: 'Legal documents',
    backToSpendist: 'Back to Spendist',
    adultConfirmation: 'I confirm that I am 18 or older.',
    acceptPrefix: 'I accept the',
    privacyAcknowledgement: 'and acknowledge that I have read the',
    confirmationRequired:
      'Confirm that you are 18 or older and accept the terms to continue.',
    updatedTitle: 'Spendist terms and privacy policy',
    updatedDescription:
      'Spendist is a free hobby project for adults. Please review the current documents. Your data and export remain available.',
    confirm: 'Confirm',
    confirming: 'Confirming...',
    confirmationError: 'We could not save your confirmation. Please try again.',
  },
  navbar: {
    settings: 'Settings',
    signOut: 'Sign out',
    dashboard: 'Dashboard',
    transactions: 'Transactions',
    modules: 'Modules',
    modulesRecurring: 'Recurring payments',
    modulesPlaces: 'Places',
    modulesAllowance: 'Allowance',
    modulesMortgages: 'Mortgages',
    menuToggle: 'Open navigation menu',
    install: {
      menuItem: 'Install app',
      success: 'Spendist is installed. You can open it from your apps.',
      failed: 'The app could not be installed. You can still install it from the browser menu.',
    },
    about: {
      menuItem: 'About',
      title: 'About',
      close: 'Close about dialog',
      buildCommit: 'Build commit',
      fullCommit: 'Full commit',
    },
  },
  landing: {
    title: 'Welcome to Spendist',
    subtitle:
      'Sign in to start tracking your spending, or create an account to get started.',
    loginCta: 'Log in',
    signupCta: 'Sign up',
    hero: {
      badge: 'Open-source personal finance',
      title: 'See where your money',
      titleHighlight: 'really goes',
      subtitle:
        'A free app for recording household expenses and income. See what you spend on groceries, bills, and transport, and compare your spending month by month.',
      cta: "Get started — it's free",
      login: 'I already have an account',
      ctaSecondary: 'See how it works',
    },
    proof: {
      label: 'Spendist highlights',
      openSource: 'GPL-3.0 open source',
      noAds: 'No ads or data sales',
      bilingual: 'Polish and English',
    },
    preview: {
      ariaLabel: 'Spending summary illustration with sample data',
      sample: 'Sample data — spending summary illustration',
      month: 'This month',
      balanceLabel: 'Monthly cash flow',
      income: 'Income',
      expenses: 'Expenses',
      home: 'Home',
      food: 'Food',
      transport: 'Transport',
    },
    features: {
      badge: 'Built for everyday money',
      title: 'From one expense to the whole picture',
      subtitle:
        'Start with everyday purchases. Add more wallets, organize categories, and record recurring bills as you go.',
      dashboard: {
        title: 'Cash flow at a glance',
        description:
          'Compare income and expenses, review categories, recurring commitments, recent activity, and places from one dashboard.',
      },
      bulk: {
        title: 'Fast and bulk entry',
        description:
          'Add one transaction or paste many rows at once. Copy values between rows and validate everything before saving.',
      },
      transactions: {
        title: 'Smart transactions',
        description:
          'Log expenses and income in seconds. Filter by category, wallet, date range, or tags — find anything fast.',
      },
      recurring: {
        title: 'Recurring costs that keep up',
        description:
          'Record recurring expenses such as rent and subscriptions. Schedules create transactions in Spendist; the app does not pay your bills.',
      },
      currency: {
        title: 'Wallets and real exchange rates',
        description:
          'Use multiple currencies with wallet-aware conversion and automatically synchronized historical NBP exchange rates.',
      },
      categories: {
        title: 'Custom categories',
        description:
          'Organize spending your way with nested categories, groups, custom colors, and icons.',
      },
      wallets: {
        title: 'Multi-wallet support',
        description:
          'Manage multiple accounts and currencies side by side. Set defaults and track balances independently.',
      },
      import: {
        title: 'Your data stays portable',
        description:
          'Import Kontomierz XLSX or Spendist CSV, review duplicates before saving, and export your transactions whenever you need.',
      },
      organize: {
        title: 'Categories, tags, and places',
        description:
          'Organize expenses into your own categories and groups. Add tags, such as travel, and places to find specific purchases later.',
        tagExample: '#travel',
        placeExample: 'Warsaw',
        recurringExample: 'Subscriptions',
      },
    },
    gettingStarted: {
      badge: 'Getting started',
      title: 'Start with today’s expenses',
      subtitle:
        'You do not need to recreate your entire history. Enter records yourself or import supported files — Spendist does not connect to your bank.',
      github: 'View the code on GitHub',
      account: {
        title: 'Create an account',
        description:
          'Choose the currency for your first wallet and confirm your email address.',
      },
      expense: {
        title: 'Add your first expense',
        description:
          'Open Transactions. Enter an amount, choose a date, wallet, and category, then save.',
      },
      review: {
        title: 'Review your summary',
        description:
          'Open Dashboard to see recorded income and expenses for a selected month, with a breakdown by category.',
      },
    },
    trust: {
      badge: 'Privacy by boundary',
      title: 'Your financial workspace is not an ad profile',
      description:
        'Authenticated data is used to provide and secure Spendist. It is not sold and does not flow into public-page analytics.',
      private: 'Per-user database access policies',
      analytics: 'No Google Analytics inside the signed-in app',
      export: 'Export your transaction data',
      source: 'Publicly auditable source code',
    },
    stats: {
      transactions: 'Transactions tracked',
      categories: 'Custom categories',
      wallets: 'Wallets supported',
      uptime: 'Uptime SLA',
    },
    benefits: {
      badge: 'Why Spendist?',
      title: 'Built for people who care about their money',
      subtitle:
        'No ads, no upsells, no data selling. Just a clean, powerful tool designed around your needs.',
      privacy: {
        title: 'Privacy first',
        description:
          'Your authenticated financial data is isolated per user and excluded from public-page analytics.',
      },
      speed: {
        title: 'Lightning fast',
        description:
          'Built on modern web technologies with server-side rendering for instant page loads.',
      },
      i18n: {
        title: 'Multilingual',
        description:
          'Full support for English and Polish, with more languages on the way.',
      },
      themes: {
        title: 'Dark & light themes',
        description:
          'Easy on the eyes, day or night. Switch themes instantly from any page.',
      },
    },
    cta: {
      title: 'Make your money easier to understand',
      subtitle:
        'Start with one transaction. Build a clear, portable view of your finances over time.',
      button: 'Create free account',
      github: 'Explore the source',
    },
    relatedProject: {
      badge: 'Another open-source project',
      title: 'Meet Tickist',
      description:
        'Organize tasks, projects, deadlines, and recurring responsibilities in another open tool from the creator of Spendist.',
      visit: 'Open Tickist',
      github: 'View Tickist source',
    },
    footer: {
      madeWith: 'Made with',
      tagline: 'for mindful spenders',
      github: 'View on GitHub',
    },
  },
  home: {
    title: 'Your dashboard will live here soon.',
  },
  auth: {
    login: {
      title: 'Welcome back',
      subtitle: 'Need an account?',
      signupLink: 'Sign up',
      emailLabel: 'Email',
      emailError: 'Enter a valid email address.',
      passwordLabel: 'Password',
      passwordError: 'Password is required.',
      forgotPasswordLink: 'Forgot password?',
      passwordResetSuccess:
        'Your password was changed. Log in with the new password.',
      submitIdle: 'Log in',
      submitBusy: 'Signing in...',
    },
    forgotPassword: {
      title: 'Reset your password',
      subtitle:
        'Enter your email address and we will send you a password reset link.',
      emailLabel: 'Email',
      emailError: 'Enter a valid email address.',
      success:
        'If an account exists for this email, a reset link has been sent.',
      submitIdle: 'Send reset link',
      submitBusy: 'Sending...',
      backToLogin: 'Back to login',
    },
    resetPassword: {
      title: 'Set a new password',
      subtitle: 'Choose a new password for your Spendist account.',
      passwordLabel: 'New password',
      passwordHelper:
        'Use at least 8 characters, including an uppercase letter, a lowercase letter, and a number.',
      passwordError:
        'Use at least 8 characters, including uppercase, lowercase, and a number.',
      confirmPasswordLabel: 'Confirm new password',
      passwordConfirmError: 'Passwords must match.',
      requestNewLink: 'Request a new reset link',
      submitIdle: 'Change password',
      submitBusy: 'Changing...',
    },
    signup: {
      title: 'Create your account',
      subtitle: 'Already have an account?',
      loginLink: 'Log in',
      nameLabel: 'Name',
      nameError: 'Please enter your name (min. 2 characters).',
      emailLabel: 'Email',
      emailError: 'Enter a valid email address.',
      passwordLabel: 'Password',
      passwordHelper:
        'Use at least 8 characters, including an uppercase letter, a lowercase letter, and a number.',
      passwordConfirmLabel: 'Confirm password',
      passwordConfirmError: 'Passwords must match.',
      currencyLabel: 'First wallet currency',
      currencyHelper:
        'We preselect this from your browser language or region, but you can change it.',
      submitIdle: 'Sign up',
      submitBusy: 'Creating account...',
      confirmationTitle: 'Check your email',
      confirmationDescription:
        'We sent an account confirmation link to this address:',
      confirmationSpamHint:
        'Open the link to activate your account. Check your spam folder if it does not arrive.',
      resendIdle: 'Send the confirmation email again',
      resendBusy: 'Sending...',
      resendSuccess:
        'If the account still needs confirmation, a new email has been sent. When more than two minutes have passed since signing up, it asks you to set your password through "Forgot password" instead of containing a confirmation link — this protects the address from being claimed by someone else.',
      resendError:
        'We could not send another confirmation email. Wait a moment and try again.',
      backToLogin: 'Back to login',
    },
    confirm: {
      processingTitle: 'Confirming your email',
      processingDescription: 'This will only take a moment.',
      success:
        'Email confirmed. You are signed in and can start using Spendist.',
      errorTitle: 'This confirmation link cannot be used',
      errorDescription:
        'It may have expired or already been used. Register again to request a new link, or log in if the account is already active.',
      signupAgain: 'Register again',
      backToLogin: 'Back to login',
    },
    captcha: {
      unavailable:
        'The security check could not load. Allow challenges.cloudflare.com (for example in your ad blocker) and try again.',
      retry: 'Try again',
    },
    switchAccount: {
      title: 'You are already signed in',
      description:
        'You are signed in as {{email}}. This link belongs to another account or cannot be matched to yours. Continuing signs you out of the current account first.',
      continue: 'Sign out and continue',
      cancel: 'Stay signed in',
    },
  },
  settings: {
    hero: {
      title: 'Tailor Spendist to your flow',
    },
    workspace: {
      label: 'Workspace',
      navigationLabel: 'Settings sections',
    },
    panels: {
      profile: {
        label: 'Profile',
        description: 'Identity, preferences, security',
        header: 'Profile overview',
        note: 'Advanced profile preferences (notifications, integrations) will live here soon.',
        fallbackName: 'Your profile',
        notSet: 'Not set',
        language: 'Language',
        timezone: 'Timezone',
        blurb:
          'Your profile details power budgets, reporting, and workspace collaboration (coming soon).',
        details: {
          title: 'Profile details',
          fullNameLabel: 'Full name',
          fullNameError: 'Enter between 2 and 120 characters.',
        },
        autosave: {
          saving: 'Saving…',
          saved: 'Saved',
          retry: 'Try again',
          errors: {
            generic:
              'We could not save your profile changes. The previous value was restored.',
          },
        },
        avatar: {
          alt: 'User avatar',
          upload: 'Upload avatar',
          uploading: 'Uploading...',
          help: 'Add a profile avatar. PNG, JPG, WebP, and GIF images up to 2 MB are supported.',
          errors: {
            tooLarge: 'Avatar image must be 2 MB or smaller.',
            unsupportedType: 'Choose a PNG, JPG, WebP, or GIF image.',
            generic: 'Unable to upload the avatar. Please try again.',
          },
        },
        security: {
          title: 'Password',
          currentPasswordLabel: 'Current password',
          newPasswordLabel: 'New password',
          confirmPasswordLabel: 'Confirm new password',
          submitIdle: 'Change password',
          submitBusy: 'Changing...',
          success: 'Password changed successfully.',
          errors: {
            currentRequired: 'Current password is required.',
            newPassword:
              'Use at least 8 characters, including uppercase, lowercase, and a number.',
            confirmPassword: 'Passwords must match.',
            samePassword:
              'New password must be different from the current one.',
          },
        },
        accountDeletion: {
          title: 'Delete account',
          description:
            'Permanently delete your Spendist account, financial data, notifications, and avatar.',
          open: 'Delete my account',
          warning:
            'This cannot be undone. Export any data you want to keep before continuing.',
          passwordLabel: 'Current password',
          confirmationLabel: 'Type DELETE to confirm',
          acknowledgement:
            'I understand that my account and all of its data will be permanently deleted.',
          submitIdle: 'Permanently delete account',
          submitBusy: 'Deleting account...',
          errors: {
            passwordRequired: 'Current password is required.',
            confirmation: 'Type DELETE exactly as shown.',
            acknowledgement: 'Confirm that you understand the data loss.',
            invalidPassword: 'Current password is incorrect.',
            unauthorized: 'Your session expired. Sign in again and retry.',
            generic:
              'The account could not be deleted. Your account remains active; please try again.',
          },
        },
      },
      wallets: {
        label: 'Wallets',
        description: 'Accounts, currencies, defaults',
        header: 'Wallets & balances',
        addWallet: 'Add wallet',
        status: {
          errorTitle: 'We couldn’t finish that wallet action.',
        },
        list: {
          title: 'Wallets',
          emptyTitle: 'No wallets yet',
          emptyBody:
            'Create a wallet to start tracking balances and assign it a currency.',
          defaultBadge: 'Default',
          makeDefault: 'Make default',
        },
        form: {
          createTitle: 'Create wallet',
          editTitle: 'Edit wallet',
          nameLabel: 'Wallet name',
          namePlaceholder: 'e.g. Daily expenses',
          currencyLabel: 'Currency',
          defaultLabel: 'Set as default wallet',
          defaultHelp:
            'The default wallet is preselected whenever you create a new transaction.',
          submitCreate: 'Save wallet',
          submitUpdate: 'Update wallet',
          cancelEdit: 'Cancel edit',
        },
        errors: {
          nameRequired: 'Provide a wallet name.',
          onlyOneDefault: 'Only one wallet can be marked as default.',
          generic: 'Unable to update the wallet. Please try again.',
          notFound: 'The wallet you tried to update could not be found.',
        },
      },
      categories: {
        label: 'Categories',
        description: 'Add and edit categories',
        header: 'Categories & groups',
        discardChanges: 'Discard unsaved changes?',
        addCategory: 'Add category',
        addGroup: 'New category group',
        tabs: {
          manage: 'Manage categories',
          groups: 'Category groups',
        },
        searchLabel: 'Search categories',
        searchPlaceholder: 'Start typing',
        filters: {
          all: 'All groups',
          count: '({{total}} categories)',
        },
        emptyGroups:
          'Create a category group before adding categories. Groups keep your spending organized.',
        noMatches:
          'No categories match your filters. Try a different group or clear the search.',
        list: {
          ariaSelect: 'Select category',
          notSet: 'Not set',
          groupLabel: '{{total}} categories',
          iconSrLabel: '{{label}} icon',
        },
        editor: {
          createTitle: 'Create category',
          editTitle: 'Edit category',
          description:
            'Define the label, choose a color, and assign it to a group you already use.',
          nameLabel: 'Category name',
          namePlaceholder: 'e.g. Groceries',
          nameRequired: 'Name is required.',
          groupLabel: 'Category group',
          groupPlaceholder: 'Select a group',
          groupRequired: 'Choose where this category belongs.',
          parentLabel: 'Parent category',
          parentNone: 'No parent category',
          parentHelp:
            'Use up to three levels, for example Food / Groceries / Biedronka.',
          colorLabel: 'Accent color',
          colorPlaceholder: '#0EA5A5',
          iconLabel: 'Icon',
        },
        details: {
          selectedHeading: 'Selected category',
          groupedUnder: 'Grouped under {{group}}',
          group: 'Group',
          parent: 'Parent',
          icon: 'Icon',
          accent: 'Accent color',
          defaultColor: 'Default',
          edit: 'Edit details',
          delete: 'Delete',
          promptTitle: 'Select a category',
          promptDescription:
            'Choose a category to edit details or create a new one to expand your taxonomy.',
        },
        status: {
          loading: 'Loading categories',
          errorTitle: 'We couldn’t finish that action.',
        },
        groups: {
          formTitleCreate: 'Create category group',
          formTitleEdit: 'Edit category group',
          description:
            'Group related categories to unlock richer insights and quicker filtering.',
          nameLabel: 'Group name',
          namePlaceholder: 'e.g. Essentials',
          nameError: 'Name cannot be empty.',
          colorLabel: 'Accent color',
          pill: {
            description:
              'Use this group to cluster related categories and simplify your budgeting review.',
          },
          emptyCtaTitle: 'Need another theme?',
          emptyCtaBody:
            'Create a group to cluster related categories. You can move categories any time.',
        },
        modals: {
          confirmCategoryDelete:
            'Delete this category? This action cannot be undone.',
          confirmGroupDelete:
            'Delete this category group? Categories assigned to it must be moved first.',
        },
      },
      categoryGroups: {
        label: 'Category groups',
        description: 'Organize categories',
        help: 'A group connects related categories, such as Home: rent, electricity, and repairs.',
        filterLabel: 'Group',
        createFirst: 'Create the first group',
        empty: 'Create the first group before adding categories.',
        edit: 'Edit',
        appearance: 'Appearance',
        changeIcon: 'Change icon',
      },
      spendistCsv: {
        label: 'Export/import Spendist',
        description: 'CSV, filters, data transfer',
        header: 'Export/import from Spendist',
        text: 'This import is separate from Kontomierz.',
        export: {
          title: 'Export transactions',
          description:
            'Download all transactions matching the filters. Parent categories include their subcategories.',
          monthRange: 'Specific month',
          allRange: 'All time',
          monthLabel: 'Export month',
          categoriesLabel: 'Categories',
          clearCategories: 'Clear',
          noCategories: 'No categories available for filtering.',
          categoryHelp:
            'When no category is selected, the export includes all transactions.',
          action: 'Export CSV',
          exported: 'Exported {{total}} transactions.',
        },
        import: {
          title: 'Import transactions',
          description:
            'Choose a CSV exported from Spendist. Analysis shows duplicates, new reference data, and issues before saving.',
          fileLabel: 'CSV file',
          fileEmpty: 'No file selected.',
          chooseFile: 'Choose file',
          analyze: 'Check file',
          import: 'Import transactions',
        },
        schema: {
          title: 'Accepted CSV schema',
          description:
            'The exported file is the import template. Required columns are described below.',
          columns: {
            id: 'Optional on import; reference to the source transaction only.',
            occurred_at: 'Required; ISO date, e.g. 2026-02-01T00:00:00.000Z.',
            description: 'Optional transaction description.',
            direction: 'Required; expense or income.',
            amount: 'Required; transaction amount.',
            currency: 'Required; ISO currency code, e.g. PLN.',
            amount_in_default:
              'Optional; default-currency amount, falls back to amount when empty.',
            category_group: 'Required; missing groups are created.',
            category_path: 'Required; slash-separated path, up to 3 levels.',
            category:
              'Optional; leaf category label, ignored when category_path exists.',
            wallet: 'Required; missing wallets are created.',
            wallet_currency:
              'Required when the wallet does not exist; ISO currency code.',
            tags: 'Optional; semicolon-separated tag names.',
            place: 'Optional; place name associated with the transaction.',
            is_automatic: 'Optional; true/false, defaults to false.',
            recurring_scheduled_for:
              'Optional; used only when is_automatic=true.',
            import_source: 'Optional; preserved in import metadata.',
            imported_at: 'Optional; reference to a previous import only.',
          },
        },
        status: {
          errorTitle: 'The Spendist CSV file could not be processed.',
          progress: 'Import progress',
          imported:
            'Imported: {{imported}}. Duplicates skipped during import: {{duplicates}}.',
        },
        summary: {
          label: 'Import summary',
          totalRows: 'Data rows',
          parsed: 'Valid transactions',
          duplicates: 'Duplicates',
          importable: 'Ready to import',
          newGroups: 'New groups: {{total}}',
          newCategories: 'New categories: {{total}}',
          newWallets: 'New wallets: {{total}}',
          newTags: 'New tags: {{total}}',
          issues: 'File issues: {{total}}',
          issueRow: 'Row {{row}}: {{message}}',
        },
        empty: {
          title: 'Check a file first',
          body: 'After analysis you will see valid transactions, duplicates, and missing reference data before importing.',
        },
        errors: {
          authRequired: 'Sign in again to export or import data.',
          unsupportedFile: 'Choose a CSV file.',
          invalidMonth: 'Choose a valid month.',
          exportFailed: 'CSV export failed.',
          analyzeFailed: 'The CSV could not be analyzed.',
          importFailed: 'CSV import failed.',
        },
      },
      kontomierzImport: {
        label: 'Kontomierz import',
        description: 'XLSX files, categories, tags',
        header: 'Import data from Kontomierz',
        text: 'Load a Kontomierz XLSX export. The file is parsed in your browser, and only transactions, categories, and tags are saved to the database.',
        form: {
          walletLabel: 'Target wallet',
          walletPlaceholder: 'Select a wallet',
          fileLabel: 'XLSX file',
          fileEmpty: 'No file selected.',
          chooseFile: 'Choose file',
        },
        actions: {
          analyze: 'Check file',
          import: 'Import transactions',
        },
        status: {
          errorTitle: 'The import could not be completed.',
          progress: 'Import progress',
          imported:
            'Imported: {{imported}}. Duplicates skipped during import: {{duplicates}}.',
        },
        summary: {
          label: 'Import summary',
          totalRows: 'Data rows',
          parsed: 'Parsed transactions',
          splitParents: 'Skipped parent split records',
          duplicates: 'Duplicates',
          importable: 'Ready to import',
          newGroups: 'New groups: {{total}}',
          newCategories: 'New categories: {{total}}',
          newTags: 'New tags: {{total}}',
          issues: 'File issues: {{total}}',
          issueRow: 'Row {{row}}: {{message}}',
        },
        empty: {
          title: 'Check a file first',
          body: 'After analysis you will see transaction, duplicate, new category, and tag counts before the import writes anything.',
        },
        errors: {
          authRequired: 'Sign in again to import data.',
          walletRequired: 'Select a target wallet.',
          unsupportedFile: 'Choose an XLSX file.',
          emptyWorkbook: 'The XLSX file does not contain worksheets.',
          generic: 'The import failed. Please try again.',
        },
      },
    },
  },
  blog: {
    common: {
      badge: 'Blog',
      backToSpendist: 'Back to Spendist',
    },
    index: {
      title: 'Ideas for clearer personal finances',
      seoTitle: 'Spendist Blog — Personal finance without lock-in',
      description:
        'Practical articles about personal finance, mindful spending, data ownership, and using Spendist.',
      articles: 'Blog articles',
      emptyTitle: 'The first articles are on the way',
      emptyDescription:
        'The English edition has its own editorial plan. New articles will appear here after they are published from the Spendist repository.',
      emptyFilteredTitle: 'No articles match this tag',
      emptyFilteredDescription:
        'Clear the tag filter to browse all published articles.',
    },
    category: {
      title: '{{category}}',
      seoTitle: '{{category}} — Spendist Blog',
      navigation: 'Blog categories',
      all: 'All articles',
    },
    tags: {
      label: 'Article tags',
      filteredBy: 'Filtered by #{{tag}}',
      clear: 'Clear filter',
    },
    pagination: {
      label: 'Blog pages',
      previous: 'Previous',
      next: 'Next',
      status: 'Page {{page}} of {{pages}}',
    },
    article: {
      breadcrumbs: 'Breadcrumbs',
      readingTime: '{{minutes}} min read',
      updated: 'Updated',
      contents: 'In this article',
      back: 'Back to the blog',
    },
    share: {
      label: 'Share article',
      native: 'Share',
      copy: 'Copy link',
      copied: 'Copied',
      copyFailed: 'Copy failed',
    },
    notFound: {
      title: 'This blog page does not exist',
      seoTitle: 'Blog page not found | Spendist',
      description:
        'The article, category, or page may have moved or has not been published.',
      action: 'Go to the blog',
    },
  },
  notifications: {
    open: 'Open notifications',
    title: 'Notifications',
    loading: 'Loading notifications',
    unreadCount: 'Unread: {{count}}',
    actions: {
      readAll: 'Read all',
      read: 'Mark as read',
      accept: 'Accept',
      decline: 'Decline',
    },
    empty: {
      title: 'No notifications',
      body: 'New activity will appear here.',
    },
    items: {
      recurring_transaction_created: {
        title:
          'Recurring transaction created: {{description}} ({{amount}} {{currency}})',
      },
      recurring_transaction_ended: {
        title:
          'Recurring payment ended: {{description}} (ended on {{endDate}})',
      },
      exchange_rates_sync_failed: {
        title: 'Exchange rates sync failed: {{error}}',
      },
      new_account_confirmed: {
        title: 'New Spendist account. Confirmed accounts: {{accountsTotal}}',
      },
      allowance_invitation_received: {
        title: '{{inviterName}} invited you to Allowance',
      },
      allowance_invitation_accepted: {
        title: '{{recipientName}} accepted your Allowance invitation',
      },
      allowance_invitation_declined: {
        title: 'Your Allowance invitation was declined',
      },
      allowance_received: {
        title: 'Allowance received: {{description}} ({{amount}} {{currency}})',
      },
      allowance_expense_added: {
        title:
          '{{payerName}} added an expense: {{description}} ({{amount}} {{currency}})',
      },
      allowance_transfer_failed: {
        title: 'Allowance could not be recorded: {{error}}',
      },
    },
    errors: {
      generic: 'Something went wrong. Please try again.',
      load: 'Notifications could not be loaded.',
      markAllRead: 'Notifications could not be marked as read.',
      markRead: 'Notification could not be marked as read.',
      allowanceResponse: 'The Allowance invitation could not be updated.',
    },
  },
  dashboard: {
    title: 'Your personalised command centre',
    placeholder: {
      title: 'Dashboard widgets are on the way',
      body: 'Stay tuned for insights, summaries, and controls tailored to your spending habits.',
    },
    structure: {
      title: 'Income vs. expenses',
      subtitle:
        'Raw sums from up to the last 12 calendar months of posted transactions.',
      empty:
        'No transactions recorded yet. Add your first income or expense to populate this list.',
      noWallet: 'Select a wallet to see its historical structure.',
      errorTitle: 'Cash flow data could not be loaded',
      retry: 'Try again',
      monthLabel: 'Month',
      income: 'Income',
      expense: 'Expense',
      net: 'Net result',
    },
    categoryWidget: {
      title: 'Monthly category structure',
      selectLabel: 'Select month',
      noMonths: 'No months available yet',
      errorTitle: 'Category data could not be loaded',
      retry: 'Try again',
      empty: 'No transactions exist for this month.',
      totals: {
        title: 'Totals',
        income: 'Total income',
        expense: 'Total expenses',
        net: 'Net result',
      },
      incomeList: 'Income categories',
      expenseList: 'Expense categories',
      incomeTagList: 'Income tags',
      expenseTagList: 'Expense tags',
      noIncome: 'No income categories recorded.',
      noExpense: 'No expense categories recorded.',
      noIncomeTags: 'No income tags recorded.',
      noExpenseTags: 'No expense tags recorded.',
      walletLabel: 'Wallet',
      walletLoading: 'Loading wallets…',
      noWallets: 'No wallets found.',
      noWalletSelected: 'Select a wallet to load data.',
    },
    recurringWidget: {
      title: 'Recurring payment transactions',
      selectLabel: 'Select month',
      noMonths: 'No months with recurring transactions',
      noWalletSelected: 'Select a wallet to load data.',
      errorTitle: 'Recurring transactions could not be loaded',
      retry: 'Try again',
      empty: 'No transactions created by recurring payments.',
      transactions: 'Transaction count',
      income: 'Income',
      expense: 'Expense',
      net: 'Net result',
    },
    placesWidget: {
      title: 'Spending by place',
      subtitle:
        'Expense totals for places in the selected year and current wallet.',
      yearLabel: 'Year',
      noWalletSelected: 'Select a wallet to load places.',
      errorTitle: 'Place data could not be loaded',
      retry: 'Try again',
      empty: 'No transactions with a place in this year.',
      latest: 'Latest transaction',
      transactions: 'Transactions',
      expense: 'Expenses',
    },
  },
  transactions: {
    title: 'Transactions',
    filters: {
      title: 'Transaction filters',
      categoriesTab: 'Categories',
      tagsTab: 'Tags',
      clearCategories: 'Clear',
      clearTags: 'Clear',
      clearAllCategories: 'Clear',
      selectedCategoryCount: 'Selected: {{ count }}',
      allCategories: 'All categories',
      allTags: 'All tags',
      onlyCategoriesWithTransactions: 'Hide empty categories',
      categorySort: {
        label: 'Sort categories',
        name: 'Name',
        amount: 'Amount',
        changed: 'Recently changed',
      },
      categoryCount: '{{ total }} categories',
      noVisibleTags: 'No tags with expenses in this period.',
      ungroupedTitle: 'Unassigned',
      presets: {
        currentMonth: 'Current month',
        previousMonth: 'Previous month',
        thisYear: 'This year',
        lastYear: 'Last year',
        allTime: 'All time',
      },
      reset: 'Reset filters',
      showMore: 'Show more filters',
      showLess: 'Hide additional filters',
      searchLabel: 'Search',
      searchPlaceholder: 'Search description, category, place, or currency…',
      categoryLabel: 'Category or group',
      categoryPlaceholder: 'All categories',
      categoryMixed: 'Multiple categories selected',
      wholeGroup: 'Whole group: {{ name }}',
      placeLabel: 'Place',
      placePlaceholder: 'All places',
      minimumAmountLabel: 'Amount from ({{ currency }})',
      maximumAmountLabel: 'Amount to ({{ currency }})',
      amountPlaceholder: 'No limit',
      fromLabel: 'Date from',
      toLabel: 'Date to',
      periodTitle: 'Date range',
      periodDescription:
        'Select a year first, then optionally a month or enter custom dates.',
      monthLabel: 'Month',
      monthPlaceholder: 'Select month',
      yearLabel: 'Year',
      yearPlaceholder: 'Select year',
      sortLabel: 'Sort by',
      sort: {
        dateDesc: 'Newest first',
        dateAsc: 'Oldest first',
        amountDesc: 'Highest amount',
        amountAsc: 'Lowest amount',
        descriptionAsc: 'Description A–Z',
        descriptionDesc: 'Description Z–A',
      },
      summaryLabel: 'Summary',
      summaryText: 'Showing {{ loaded }} of {{ total }} results',
    },
    list: {
      errorTitle: 'Transactions could not be loaded',
      retry: 'Try again',
      emptyTitle: 'No transactions match your filters',
      emptyBody:
        'Adjust the filters or add a new transaction to populate this view.',
      noDescription: 'Untitled transaction',
      automatic: 'Automatic',
      recurringSource: 'Recurring',
      recurringFallback: 'Recurring payment',
      mortgage: 'Mortgage',
      allowance: {
        payer: 'Allowance · sent',
        recipient: 'Allowance · received',
      },
      uncategorized: 'No category',
      place: 'Place',
      tags: 'Tags',
      tagFilter: 'Filter by tag {{ name }}',
      direction: {
        income: 'Income',
        expense: 'Expense',
      },
      categoryIconSr: 'Category icon: {{ label }}',
      actions: {
        edit: 'Edit',
        duplicate: 'Duplicate',
        delete: 'Delete',
        deleteConfirm: 'Delete this transaction? This action cannot be undone.',
      },
    },
    actions: {
      add: 'Add transaction',
      addBulk: 'Add in bulk',
      addFromFile: 'Add from file',
      addShortcutHint: 'Add transaction (Alt+N)',
      openMenu: 'Open transaction actions',
      openMenuShortcutHint: 'Add transaction or add in bulk (Alt+N)',
      loadMore: 'Load more',
    },
    toasts: {
      created: 'Transaction saved in the database.',
      updated: 'Transaction changes saved.',
      bulkCreated: '{{ count }} transactions saved in the database.',
      importCreated:
        '{{ created }} transactions imported; {{ duplicatesSkipped }} duplicates skipped.',
    },
    bulk: {
      title: 'Add transactions in bulk',
      columns: {
        date: 'Date',
        description: 'Description',
        amount: 'Amount',
        currency: 'Currency',
        direction: 'Type',
        category: 'Category',
        wallet: 'Wallet',
        allowanceRecipient: 'Also show for',
        tags: 'Tags',
        place: 'Place',
        quantity: 'Quantity',
      },
      batchSettings: {
        title: 'Batch settings',
        hint: 'Wallet and type apply to every transaction in this batch.',
        parseClipboardAsTable: 'Split pasted data into columns',
        parseClipboardAsTableHint:
          'Turn off to paste all text into the active field, including commas or semicolons.',
      },
      summary: 'Transactions to save: {{ count }}',
      duplicates: '{{ count }} possible duplicates detected.',
      actions: {
        addRows: 'Add 10 rows',
        clearRow: 'Clear row',
        copyField: 'Copy value',
        copyAbove: 'Fill rows above',
        copyBelow: 'Fill rows below',
        save: 'Save {{ count }}',
      },
      validation: {
        title: 'Fix the marked rows before saving.',
        row: 'Row {{ row }}',
        date: 'enter a valid date',
        amount: 'enter an amount greater than zero',
        category: 'select a category',
        wallet: 'select a wallet',
        currency: 'enter a valid currency',
        quantity: 'quantity must be an integer from 1 to 100',
        tags: 'map unknown tags to existing tags or remove them',
        exchangeRate: 'exchange rate is unavailable for this date and currency',
        save: 'transaction could not be prepared',
      },
    },
    import: {
      title: 'Import transactions',
      description:
        'Files and pasted data are processed locally in your browser and are not uploaded.',
      sourceLabel: 'Import source',
      fileTab: 'Upload file',
      pasteTab: 'Paste CSV',
      fileHeading: 'Choose one file',
      acceptedFiles:
        'Accepted: Spendist CSV or a Biedronka e-receipt exported as JSON. Up to 500 transactions.',
      dropzoneAction: 'Drop a file here or choose a file',
      dropzoneHint: 'CSV or JSON',
      pasteHeading: 'Paste Spendist CSV',
      pasteClear: 'Clear',
      ai: {
        action: 'Prepare an AI prompt',
        badge: 'AI assistance',
        title: 'Create CSV with AI assistance',
        description:
          'Copy the prepared instructions to an AI chat of your choice and attach one purchase document.',
        privacyTitle: 'Before copying:',
        privacyDescription:
          'the prompt contains your category, tag, and wallet names with their currencies. Spendist sends nothing. Pasting the prompt and document into external AI is subject to that provider’s privacy terms.',
        promptLabel: 'AI prompt',
        copy: 'Copy prompt',
        copied: 'The prompt was copied.',
        copyFailed:
          'The prompt could not be copied. Select its contents and copy it manually.',
        missingWallets: 'Add at least one wallet to prepare the prompt.',
        missingCategories: 'Add at least one category to prepare the prompt.',
        steps: {
          copy: 'Copy the prompt with the button below.',
          open: 'Open an AI chat of your choice, such as ChatGPT, Claude, or Grok.',
          attach:
            'Paste the prompt and attach a receipt or invoice photo, order screenshot, or email content.',
          return:
            'Copy the resulting CSV content, return to the Spendist importer, and paste it into the text field.',
        },
      },
      readingFile: 'Reading and detecting the file format…',
      validating: 'Validating CSV…',
      removeFile: 'Remove file',
      parsed: '{{ count }} transactions ready for review',
      mappingTitle: 'Complete import details',
      selectWallet: 'Select an existing wallet',
      selectCategory: 'Select a category',
      noPlace: 'No place',
      walletNotMatched:
        'Wallet “{{ name }}” was not found. Select an existing wallet.',
      review: 'Review transactions',
      reviewTitle: 'Review imported transactions',
      sourceCategory: 'CSV category not matched: {{ name }}',
      sourceTags:
        'Unknown CSV tags: {{ names }}. Replace them with existing tags or clear the field.',
      formats: {
        csv: {
          title: 'Spendist CSV',
          description:
            'The same 17-column format used in Settings import/export.',
        },
        biedronka: {
          title: 'Biedronka e-receipt',
          description: 'JSON file exported from the Biedronka application.',
        },
      },
      detected: {
        spendist_csv: 'Spendist CSV',
        biedronka_e_receipt: 'Biedronka e-receipt',
        unknown: 'Unknown format',
      },
      schema: {
        action: 'CSV schema',
        title: 'Spendist CSV schema',
        description: 'Use the columns below. Extra columns are ignored.',
        required: 'Required:',
      },
      errors: {
        read: 'The file could not be read.',
        invalid: 'The file could not be parsed.',
        invalid_file: 'The CSV file is invalid. Check its schema and values.',
        invalid_receipt:
          'The Biedronka e-receipt is invalid or its totals do not match.',
        unknown_format:
          'This file is not a supported Spendist CSV or Biedronka e-receipt.',
        mixed_direction: 'All CSV rows must have the same transaction type.',
        mixed_wallet: 'All CSV rows must use the same wallet.',
        row_limit: 'One import can contain at most 500 transactions.',
      },
    },
    form: {
      title: {
        create: 'Add transaction',
        edit: 'Edit transaction',
      },
      audit: {
        createdAt: 'Added',
        updatedAt: 'Last edited',
      },
      submit: {
        createIdle: 'Save transaction',
        createAndContinue: 'Save and add another',
        editIdle: 'Update transaction',
        busy: 'Saving…',
      },
      submitErrorTitle: 'Something went wrong while saving.',
      fields: {
        description: 'Description',
        category: 'Category',
        place: 'Place',
        date: 'Date',
        amount: 'Amount',
        currency: 'Currency',
        amountInDefault: 'Amount in default currency',
        direction: 'Type',
        quantity: 'How many entries?',
        tags: 'Tags',
        wallet: 'Wallet',
        allowanceRecipient: 'Allowance recipient',
        transactionTarget: 'Where should it be recorded?',
      },
      targets: {
        self: 'Only on my account',
        allowanceTransfer: 'Send allowance: {{name}}',
        recipientExpense: "Child's expense: {{name}}",
      },
      directions: {
        income: 'Income',
        expense: 'Expense',
      },
      placeholders: {
        description: 'Optional note, e.g. Grocery run',
        category: 'Select category',
        categorySearch: 'Search categories...',
        place: 'No place',
        placeSearch: 'Search places...',
        wallet: 'Select wallet',
        allowanceRecipient: 'Only on my account',
        tagInput: 'Type a tag and press Enter…',
      },
      validation: {
        amount: 'Enter an amount greater than zero.',
        exchangeRateUnavailable:
          'Exchange rate is unavailable for this date and currency pair.',
      },
      actions: {
        clearTags: 'Clear selection',
        removeTag: 'Remove {{ name }}',
        showAdvanced: 'Show advanced fields',
        hideAdvanced: 'Hide advanced fields',
        setToday: 'Set today',
        clearPlace: 'Clear place',
        updateExchangeRate: 'Update exchange rate',
      },
      help: {
        amountExpression:
          'You can enter expressions like “2.3 + 2,5 + 12,41”. Dots, commas, plus, minus, multiply, and divide are all supported.',
        quantity: 'Use this when recording identical items bought together.',
        advancedDisclaimer:
          'Transactions default to your primary wallet — choose another if this one should be tracked elsewhere.',
        allowanceRecipient:
          'Creates a matching income entry for the selected recipient.',
        allowanceTransfer:
          "Creates an expense on your account and matching income on the child's account.",
        recipientExpense:
          "Creates an expense only on the child's account, using their default wallet and the “Allowance spending” category.",
        allowanceEmpty:
          'Connect a recipient in the Allowance module to use this option.',
      },
      emptyTags:
        'Start typing to create your first tag or choose from suggestions.',
      recentTags: 'Recently used',
      emptyCategories: 'No matching categories.',
      emptyPlaces: 'No matching places.',
    },
  },
  mortgages: {
    title: 'Mortgage loans',
    description:
      'Build an understandable repayment projection, test overpayments and payment holidays, then synchronize protected planned installments with a wallet.',
    months: 'months',
    projected: 'projection',
    chart: 'Remaining mortgage principal over time',
    disclaimer:
      'This is an estimate for personal planning, not a bank statement or financial advice. Future variable rates use the latest available WIBOR value and remain planned until a fixing is confirmed.',
    steps: { 1: 'Loan', 2: 'Interest', 3: 'Events', 4: 'Simulation' },
    list: {
      title: 'Your mortgages',
      empty: 'No mortgage has been created yet.',
      attached: 'In wallet',
    },
    empty: {
      title: 'Create or select a mortgage',
      body: 'The guided form explains each decision and ends with a repayment simulation.',
    },
    fields: {
      name: 'Mortgage name',
      principal: 'Loan amount',
      currency: 'Currency',
      disbursedOn: 'Disbursement date',
      firstInstallmentOn: 'First installment date',
      termMonths: 'Loan term in months',
      installmentType: 'Installment type',
      wallet: 'Wallet',
      category: 'Expense category',
      upfrontCost: 'Initial loan cost',
      margin: 'Bank margin (%)',
      wiborTenor: 'Reference rate',
      fixedRate: 'Fixed rate (%)',
    },
    options: {
      equal: 'Equal installments',
      decreasing: 'Decreasing installments',
      fixed: 'Fixed interest',
      variable: 'Variable interest',
      shorten: 'Shorten the term',
      reduce: 'Reduce the installment',
    },
    rateHelp:
      'Add consecutive periods covering the whole loan. A fixed period uses its nominal rate. A variable period uses the margin plus the selected WIBOR tenor.',
    overpayments: { title: 'Overpayments' },
    holidays: {
      title: 'Payment holidays',
      help: 'A full payment holiday has no capital or interest payment and extends the schedule.',
    },
    summary: { total: 'Total payments', interest: 'Total interest' },
    table: {
      date: 'Date',
      payment: 'Payment',
      principal: 'Principal',
      interest: 'Interest',
      remaining: 'Remaining',
      rate: 'Rate',
    },
    actions: {
      add: 'Create mortgage',
      addPeriod: 'Add interest period',
      addOverpayment: 'Add overpayment',
      addHoliday: 'Add holiday',
      simulate: 'Generate repayment simulation',
      attachTransactions: 'Add transactions to wallet',
      updateTransactions: 'Recalculate wallet transactions',
      detachTransactions: 'Remove from transactions',
      delete: 'Delete mortgage',
      attachConfirm: 'Add all generated entries to the selected wallet?',
      updateConfirm:
        'Replace all linked mortgage transactions, including historical entries, with this simulation?',
      detachConfirm:
        'Remove all linked mortgage transactions without deleting the mortgage?',
      deleteConfirm: 'Delete “{{ name }}” and its simulation?',
    },
  },
  logos: {
    field: {
      label: 'Logo',
      choose: 'Choose logo',
      change: 'Change logo',
      remove: 'Remove logo',
    },
    picker: {
      title: 'Choose a logo',
      search: 'Search brands',
      typeToSearch: 'Type a brand name.',
      noResults: 'No matching logos.',
      more: 'Search more logos',
      moreHint: 'Loads the list and previews from jsDelivr.',
      retry: 'Try again',
      upload: 'Upload an image',
      uploadHint: 'PNG, JPEG or WebP up to 5 MB. It is scaled down and kept in your account.',
      preparing: 'Preparing the logo…',
    },
    errors: {
      catalog: 'Could not load the logo list.',
      download: 'Could not download this logo.',
      decode: 'Could not read this image.',
      tooLarge: 'The image is larger than 5 MB.',
      unsupportedType: 'Choose a PNG, JPEG or WebP image.',
      upload: 'Could not save the logo.',
    },
  },
  places: {
    title: 'Places',
    empty: 'Add your first place to assign it to transactions later.',
    noAddress: 'No address',
    search: {
      label: 'Search places',
      placeholder: 'Name, city, street…',
      count: '{{ count }} places',
      empty: 'No places match your search.',
    },
    actions: {
      add: 'Add place',
      edit: 'Edit',
      retry: 'Try again',
      deleteConfirm:
        'Delete “{{ name }}”? Transactions will be kept, but their place will be cleared.',
    },
    form: {
      title: {
        create: 'Add place',
        edit: 'Edit place',
      },
      closedTitle: 'Select a place',
      closedBody: 'Select a place from the list to edit it or add a new one.',
      fields: {
        name: 'Name',
        street: 'Street and number',
        postalCode: 'Postal code',
        city: 'City',
        country: 'Country',
        note: 'Note',
      },
      validation: {
        name: 'Enter a place name.',
      },
      submit: {
        create: 'Save place',
        edit: 'Save changes',
        busy: 'Saving…',
      },
    },
    errors: {
      title: 'Operation failed',
      auth: 'You need to be signed in to manage places.',
      emptyResponse: 'Supabase returned empty response.',
      generic: 'Place could not be saved.',
      nameRequired: 'Enter a place name.',
      duplicate:
        'A place named “{{ name }}” already exists. Use it, or merge duplicates from the list.',
      merge: 'Places could not be merged.',
    },
    duplicates: {
      title: 'Possible duplicate places',
      review: 'Review merge',
    },
    merge: {
      title: 'Merge places',
      keep: 'Place to keep',
      select: 'Select {{ name }}',
      selected: 'Selected: {{ count }}',
      clearSelection: 'Clear selection',
      start: 'Merge selected',
      transactions: 'Transactions: {{ count }}',
      loading: 'Counting transactions…',
      summary:
        'Transactions moved to “{{ name }}”: {{ moved }}. Places deleted: {{ deleted }}.',
      filled: 'Empty fields filled from the merged places: {{ fields }}.',
      confirm: 'Merge places',
      busy: 'Merging…',
      done: 'Places merged. Transactions moved: {{ moved }}.',
    },
  },
  modules: {
    allowance: {
      badge: 'Allowance',
      title: 'Allowance, planned together',
      description:
        'Connect with a recipient and record matching expense and income entries, once or on a schedule.',
      ledgerNotice:
        'Spendist records budget entries only. It does not transfer money or initiate bank payments.',
      invite: {
        title: 'Invite a recipient',
        help: 'You can invite more people by sending one invitation at a time.',
        email: 'Email address',
        submit: 'Send invitation',
        pending: 'Invitations',
      },
      invitePage: {
        title: 'Allowance invitation',
        accepted: 'The accounts are now connected.',
        open: 'Open Allowance',
        invalid:
          'This invitation is invalid, expired, or belongs to another email address.',
        signIn: 'Log in or create an account using the invited email address.',
      },
      connections: {
        title: 'Connected people',
        empty: 'No connections yet.',
        disconnect: 'Disconnect',
        role: {
          payer: 'You send allowance',
          recipient: 'You receive allowance',
        },
      },
      recipientExpenses: {
        title: "Children's expenses",
        help: "Edit or remove expenses you added directly to children's accounts. They do not affect your budget.",
        empty: "You haven't added any child expenses yet.",
        edit: 'Edit',
        deleteConfirm: "Remove “{{description}}” from the child's account?",
      },
      schedule: {
        title: 'Plan allowance',
        help: 'The schedule appears in Recurring payments with an Allowance badge.',
        recipient: 'Recipient',
        chooseRecipient: 'Choose a recipient',
        name: 'Description',
        category: 'Your expense category',
        wallet: 'Your wallet',
        amountMode: 'Amount type',
        fixed: 'Fixed amount',
        variable: 'Variable amount',
        amount: 'Amount',
        frequency: 'Frequency',
        daily: 'Daily',
        weekly: 'Weekly',
        monthly: 'Monthly',
        weekday: 'Day of week',
        monthday: 'Day of month',
        time: 'Time',
        start: 'Start date',
        end: 'End date (optional)',
        submit: 'Create allowance schedule',
        listTitle: 'Allowance schedules',
        empty: 'No allowance schedules yet.',
        pause: 'Pause',
        resume: 'Resume',
        nextRun: 'Next entry: {{date}}',
        noUpcoming: 'No upcoming entries.',
      },
      weekdays: {
        monday: 'Monday',
        tuesday: 'Tuesday',
        wednesday: 'Wednesday',
        thursday: 'Thursday',
        friday: 'Friday',
        saturday: 'Saturday',
        sunday: 'Sunday',
      },
      status: {
        pending: 'Pending',
        accepted: 'Accepted',
        declined: 'Declined',
        revoked: 'Revoked',
        expired: 'Expired',
        disconnected: 'Disconnected',
        paused: 'Paused',
      },
      errors: {
        load: 'Allowance data could not be loaded.',
        mutation: 'The Allowance operation could not be completed.',
      },
    },
    recurringPayments: {
      badge: 'Modules',
      title: 'Recurring payments',
      description:
        'Keep automatic charges under control. Monitor renewals and upcoming bills in one place.',
      stats: {
        monthly: {
          label: 'Generated this month',
          caption:
            'Automatic expense transactions created from recurring payments this month.',
        },
        yearly: {
          label: 'Generated year-to-date',
          caption:
            'Automatic expense transactions created from recurring payments since January.',
        },
        planned: {
          label: 'Total for this month',
          caption:
            'Generated: {{ generated }} {{ currency }}. Still scheduled: {{ scheduled }} {{ currency }} (scheduled occurrences: {{ count }}).',
        },
      },
      actions: {
        add: 'Add recurring payment',
      },
      form: {
        badge: 'Add recurring',
        title: 'Schedule a recurring payment',
        subtitle:
          'Define the cadence, category, and tags. We will enqueue new entries automatically.',
        editTitle: 'Update recurring payment',
        editSubtitle:
          'Adjust the cadence, amount, or tagging. Future runs will follow the latest details.',
        fields: {
          name: {
            label: 'Name',
            placeholder: 'Netflix, rent, gym membership…',
            error: 'Provide a name up to 120 characters.',
          },
          category: {
            label: 'Category',
            placeholder: 'Select category',
            searchPlaceholder: 'Search categories...',
            empty: 'No matching categories.',
            error: 'Choose a category to classify this payment.',
          },
          wallet: {
            label: 'Wallet',
            placeholder: 'Select wallet',
            error: 'Pick the wallet that should fund this recurring payment.',
            currencyHint:
              'Transactions will use the {{ currency }} currency from this wallet.',
          },
          amount: {
            label: 'Amount',
            error: 'Enter an amount greater than zero.',
          },
          currency: {
            label: 'Currency',
          },
          amountMode: {
            label: 'Amount mode',
            fixedHint: 'Every generated transaction will use this amount.',
            variableHint:
              'Due dates will wait in pending amounts until you enter the actual bill.',
            options: {
              fixed: 'Fixed amount',
              variable: 'Variable amount',
            },
          },
          direction: {
            label: 'Type',
            options: {
              expense: 'Expense',
              income: 'Income',
            },
          },
          schedule: {
            label: 'Schedule',
            placeholder: '0 12 1 * *',
            error: 'Choose a valid schedule.',
            hint: 'Saved as cron: {{cron}}',
            time: 'Execution time',
            dayOfMonth: 'Day',
            month: 'Month',
            dayOfWeek: 'Day of week',
            frequency: {
              daily: 'Daily',
              weekly: 'Weekly',
              monthly: 'Monthly',
              yearly: 'Yearly',
            },
            weekdays: {
              monday: 'Monday',
              tuesday: 'Tuesday',
              wednesday: 'Wednesday',
              thursday: 'Thursday',
              friday: 'Friday',
              saturday: 'Saturday',
              sunday: 'Sunday',
            },
          },
          startDate: {
            label: 'Starts on',
            error: 'Pick the first execution date.',
          },
          endDate: {
            label: 'Ends on',
            optional: '(optional)',
          },
          exchangeRate: {
            label: 'Exchange rate',
            optional: '(optional)',
          },
          tags: {
            label: 'Tags',
            hint: 'Attach existing tags to mirror them on generated transactions.',
            empty:
              'Create your first tag in the transactions view to see suggestions here.',
          },
        },
        actions: {
          submit: 'Save recurring payment',
          update: 'Update recurring payment',
          cancelEdit: 'Cancel editing',
        },
        notifications: {
          error:
            'We could not save the recurring payment. Please try again in a moment.',
          invalid: 'Check the highlighted fields before saving.',
          backfillError:
            'The recurring payment was saved, but historical transactions could not be generated right now.',
        },
      },
      pending: {
        title: 'Pending amounts',
        subtitle: 'Variable recurring payments waiting for the actual amount.',
        amount: 'Actual amount',
        complete: 'Post',
      },
      list: {
        title: 'Active recurring payments',
        empty: {
          title: 'No recurring payments yet',
          body: 'Add your first recurring payment to keep track of automated charges.',
          filteredTitle: 'No recurring payments in this view',
          filteredBody:
            'Change the filter to see active, stopped, or all recurring payments.',
        },
        filters: {
          active: 'Active',
          stopped: 'Stopped',
          all: 'All',
        },
        status: {
          stopped: 'Stopped',
        },
        fields: {
          schedule: 'Schedule',
          startDate: 'Starts',
          endDate: 'Ends',
          pausedAt: 'Stopped at',
          noEndDate: 'No end date',
          nextRun: 'Next transfer',
          wallet: 'Wallet',
          exchangeRate: 'Exchange rate',
          variableAmount: 'Amount entered per occurrence',
        },
        amountMode: {
          fixed: 'Fixed',
          variable: 'Variable',
        },
        schedule: {
          daily: 'Daily at {{ time }}',
          weekly: 'Every {{ day }} at {{ time }}',
          monthly: 'Monthly on day {{ day }} at {{ time }}',
          yearly: 'Yearly on {{ date }} at {{ time }}',
        },
        weekdays: {
          monday: 'Monday',
          tuesday: 'Tuesday',
          wednesday: 'Wednesday',
          thursday: 'Thursday',
          friday: 'Friday',
          saturday: 'Saturday',
          sunday: 'Sunday',
        },
        nextRun: {
          dueNow: 'due now',
          inDaysHours: 'in {{ days }}d {{ hours }}h',
          inHoursMinutes: 'in {{ hours }}h {{ minutes }}m',
          inMinutes: 'in {{ minutes }}m',
          none: 'No upcoming transfer',
        },
        direction: {
          expense: 'Expense',
          income: 'Income',
        },
        actions: {
          edit: 'Edit',
          stop: 'Stop',
          resume: 'Resume',
          delete: 'Delete',
        },
        confirmStop: 'Stop “{{ name }}”? Future runs will be paused.',
        confirmResume:
          'Resume “{{ name }}”? Future runs will follow the schedule again.',
        confirmDelete: 'Remove “{{ name }}”? Future runs will stop scheduling.',
      },
    },
  },
};

export default en;
