# Plan purchase API

The panel's checkout, order result and Subscriptions pages are built and call these endpoints. They start working when cloud-management serves them. Until then each page says that online purchase is not available yet.

The client code is `packages/paapeli-api/src/api/workspaces/plans.ts`.

## Agreed rules (2026-12-02)

- The customer pays online only for what the wallet is short of. The plan then activates on its own.
- Monthly only for now. The API carries `period` so that yearly can be added later.
- Renewal is automatic from the wallet and can be turned off. Reminders go out 3 days and 1 day before.
- An upgrade takes effect at once and gives back the unused days of the current plan. A downgrade takes effect at the next renewal.
- Plan prices are without tax. Tax is added to the online payment, as the wallet top-up already does. The wallet charge itself carries no second tax.

## Common rules

- Base path: `/api/billing/v1/workspaces/{workspaceId}`
- Access: the same billing permissions as the top-up endpoints. Read access for `GET`, write access for the rest.
- All amounts are integers in Rials.
- Errors are problem JSON with a `code`, as in the top-up endpoints.
- `product` is `aiot`. `plan` is `free`, `basic`, `pro` or `enterprise`. `enterprise` is not sold online.
- The server works out every amount. It never trusts a price from the browser.

## GET /plan-quote

Query: `product`, `plan`, `period`.

```json
{
  "product": "aiot",
  "plan": "basic",
  "period": "monthly",
  "effective": "now",
  "priceRials": 19800000,
  "discountRials": 0,
  "prorationRials": 0,
  "dueRials": 19800000,
  "walletBalanceRials": 5000000,
  "payment": { "creditRials": 14800000, "taxRials": 1480000, "payableRials": 16280000 },
  "renewsAt": "2027-01-01T00:00:00Z"
}
```

- `dueRials` = price - discount - proration, never below 0.
- `payment` is null when the wallet covers `dueRials`. If the shortage is under the minimum top-up, `creditRials` is the minimum and the rest stays in the wallet.
- A downgrade has `effective: "next_period"`, `dueRials: 0` and `payment: null`.
- `409 PLAN_ALREADY_ACTIVE` when the workspace is on this plan already.
- `409 PLAN_USAGE_TOO_HIGH` when a downgrade's limits are under the current usage.

The tax figure above is an example. The rate is the one the top-up endpoints use. The campaign discount (80 percent for 3 months) arrives as `discountRials`.

## POST /plan-orders

Header: `Idempotency-Key`. The same key returns the same order and never charges twice.

```json
{ "product": "aiot", "plan": "basic", "period": "monthly", "autoRenew": true, "expectedDueRials": 19800000 }
```

Returns the order. When an online payment is needed, it also carries the gateway form:

```json
{
  "orderId": "8c0f...",
  "product": "aiot",
  "plan": "basic",
  "period": "monthly",
  "status": "awaiting_payment",
  "dueRials": 19800000,
  "payment": { "creditRials": 14800000, "taxRials": 1480000, "payableRials": 16280000 },
  "renewsAt": null,
  "invoiceId": null,
  "checkout": { "action": "https://ikc.shaparak.ir/iuiv3/IPG/Index/", "tokenIdentity": "..." }
}
```

- `409 QUOTE_CHANGED` when the server's amount differs from `expectedDueRials`. The panel then shows the new quote.
- The panel posts `tokenIdentity` only to the Iran Kish address above.

### After the payment

1. Verify the payment with Iran Kish on the server.
2. Credit the wallet, charge the plan and activate it in one transaction, or in a flow that can be resumed.
3. Send the customer to `https://panel.paapeli.com/CloudManagement/orders/{workspaceId}/{orderId}` (`panel.paapeli.me` on staging). This applies to a failed or cancelled payment too.
4. Email the customer the plan, the renewal date and the invoice.

If the payment succeeds and the activation fails, the money stays in the wallet and the order is retried. If the customer closes the browser, the server must still finish the order.

## GET /plan-orders/{orderId}

The order above without `checkout`. `status` is one of:

| Status | Meaning |
| --- | --- |
| `awaiting_payment` | The customer has not finished the payment |
| `processing` | Paid, activation is running |
| `active` | The plan is active |
| `scheduled` | A downgrade, waiting for the renewal date |
| `failed` | The payment failed, the plan did not change |
| `expired` | The payment was not made in time, the plan did not change |

The panel asks every 3 seconds, for up to 2 minutes, while the status is `awaiting_payment` or `processing`.

## GET /subscriptions

An array with one entry for each product:

```json
[
  {
    "product": "aiot",
    "plan": "basic",
    "period": "monthly",
    "status": "active",
    "priceRials": 19800000,
    "renewsAt": "2027-01-01T00:00:00Z",
    "autoRenew": true,
    "scheduledPlan": null,
    "usage": [
      { "key": "devices", "used": 12, "limit": 50 },
      { "key": "dashboards", "used": 3, "limit": 10 },
      { "key": "members", "used": 2, "limit": 10 },
      { "key": "alertRules", "used": 8, "limit": 50 },
      { "key": "messages", "used": 420000, "limit": 2000000 }
    ]
  }
]
```

`limit: null` is unlimited. `renewsAt` is null on the free plan. `status` is `active`, `read_only` (the two days after an unpaid renewal) or `suspended`.

## PATCH /subscriptions/{product}

Body `{ "autoRenew": false }`. Returns the subscription.

## DELETE /subscriptions/{product}/scheduled-plan

Drops a downgrade that has not happened yet. Returns 204.

## Plans

| Plan | Price for a month (Toman) | Devices | Data retention | Dashboards | Members | Alert rules | Messages |
| --- | --- | --- | --- | --- | --- | --- | --- |
| free | 0 | 5 | 7 days | 2 | 5 | 5 | 100,000 |
| basic | 1,980,000 | 50 | 90 days | 10 | 10 | 50 | 2,000,000 |
| pro | 4,980,000 | 150 | 1 year | unlimited | 25 | unlimited | 25,000,000 |

SMS alerts, work orders, OTA and AI modules are not part of the free plan.
