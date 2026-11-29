# AstroVarsh integration

Use Node.js 20.9+ and persistent SQLite storage. Copy `.env.example` to `.env.local` privately. Set DEFAULT_UPI_ID to your Axis-linked merchant UPI address, DEFAULT_UPI_NAME to AstroVarsh, GMAIL_ADDRESS to the bank-alert mailbox, GMAIL_APP_PASSWORD to a locally generated app password, and generate independent random 32-byte UPILERIFY_API_KEY, WEBHOOK_SECRET, and ASTROVARSH_OWNER_TOKEN values. The owner token unlocks only the private ₹1 test page and is exchanged for a short-lived HttpOnly cookie; never put it in browser storage or commit it. Remove the example webhook URL until a real receiver is ready. Never commit credentials.

## Store integration contract

Server-side create orders using POST /api/orders/create with bearer key, fixed server-selected prices, micro-offset enabled, and a redirect URL belonging to the store. Persist order ID, expected amount, product and a high-entropy customer access token on the server. Never trust a redirect query or client-supplied price. Check GET /api/orders/{id}/status server-side and require VERIFIED, exact expected amount and unique bank reference before release. Signed webhooks must be validated against the raw body with constant-time HMAC comparison and replay protection. Poll the authenticated POST /api/imap/sync endpoint every minute. Do not expose API keys or bank email contents.

## Launch gates

Test actual Axis credit alert parsing, authenticated sender validation, amount and UTR uniqueness, stale and duplicate alerts, concurrent orders, expired orders, failed payments and unauthorized downloads. Reconcile against bank statements. Email is not authoritative bank API confirmation. Verify account terms permit business collections. Build and test actual personalized astrology report generation before enabling paid orders. Disclose entertainment purpose and privacy/refund terms. No live advertising until end-to-end tests pass.

This document is a setup specification, not an implemented storefront or production security audit.
