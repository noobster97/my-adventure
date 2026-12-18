// "Anatomy of a payment": a hosted-checkout flow with a server-to-server callback (webhook), as used with
// gateways such as ToyyibPay, Billplz, CHIP and Stripe. Field names are illustrative; each gateway names them its own way.
// Everything here runs in the visitor's browser. No payment provider is contacted.
export type Fault = 'none' | 'duplicate' | 'closed-tab' | 'bad-signature';
export type Route = 'customer-server' | 'server-gateway' | 'gateway-customer' | 'gateway-server' | 'server-db';
export type Step = { title: string; who: string; text: string; code: string[]; route?: Route; order: 'none' | 'pending' | 'paid'; log?: string; tone?: 'ok' | 'warn' | 'bad' };

const ORDER = 'INV-1042', AMOUNT = '180.00';
const callback = (sig: string) => [`POST /payments/callback`, `reference  ${ORDER}`, `status     paid`, `amount     ${AMOUNT}`, `signature  ${sig}`];

export function steps(fault: Fault): Step[] {
  const s: Step[] = [
    { title: 'Customer clicks Pay', who: 'Browser → your server', route: 'customer-server', order: 'none',
      text: 'The customer confirms their order. The browser asks your server to start a payment; it never talks to the gateway with your secret key.',
      code: [`POST /orders/${ORDER}/pay`, '~session cookie identifies the customer'] },
    { title: 'Server creates the bill', who: 'Your server → gateway', route: 'server-gateway', order: 'pending',
      text: 'Your server creates a bill at the gateway with the amount, your own reference, and two addresses: where to send the customer back, and where to call your server.',
      code: ['POST /bills', `amount        ${AMOUNT}`, `reference     ${ORDER}`, 'return_url    /orders/INV-1042/thanks', 'callback_url  /payments/callback', `+200  bill_id b_7f3k · payment_url`],
      log: `order ${ORDER} saved as pending` },
    { title: 'Redirect to the gateway', who: 'Your server → browser → gateway', route: 'gateway-customer', order: 'pending',
      text: 'The browser is sent to the gateway’s payment page. Card numbers and bank logins go to the gateway, never through your server.',
      code: ['302 Found', 'Location: payment_url'] },
    { title: 'Customer pays', who: 'Browser ↔ gateway', route: 'gateway-customer', order: 'pending',
      text: fault === 'closed-tab'
        ? 'The customer pays, then closes the tab before being sent back. Your “thank you” page never loads.'
        : 'The customer pays with FPX or a card on the gateway’s page, then is sent back to your return URL.',
      code: fault === 'closed-tab' ? ['FPX · bank approved', '-tab closed · return_url never visited'] : ['FPX · bank approved', `302 → /orders/${ORDER}/thanks`],
      tone: fault === 'closed-tab' ? 'warn' : undefined },
    { title: 'Gateway calls back', who: 'Gateway → your server (webhook)', route: 'gateway-server', order: 'pending',
      text: 'Separately from the customer, the gateway calls your server directly to report the result. This call, not the return page, is what you trust.' + (fault === 'closed-tab' ? ' It still arrives, even though the tab was closed.' : ''),
      code: callback(fault === 'bad-signature' ? '00aa…f00d' : '9f2c…e71a') },
    { title: 'Verify the signature', who: 'Your server', order: 'pending',
      text: fault === 'bad-signature'
        ? 'The signature does not match one computed with your secret key. The request may be forged or altered, so it is rejected and the order stays unpaid.'
        : 'Your server recomputes the signature (HMAC) with its secret key and checks the amount matches the order. Only then is the message believed.',
      code: fault === 'bad-signature'
        ? ['expected   9f2c…e71a', 'received   00aa…f00d', '-401 Unauthorized · logged for review']
        : ['expected   9f2c…e71a', 'received   9f2c…e71a', `amount     ${AMOUNT} = order ${AMOUNT}`, '+signature ok'],
      tone: fault === 'bad-signature' ? 'bad' : 'ok' },
  ];
  if (fault === 'bad-signature') {
    s.push({ title: 'Order stays unpaid', who: 'Your server → database', route: 'server-db', order: 'pending',
      text: 'Nothing changes in the database. A real callback with a valid signature, or a status check against the gateway’s API, settles the order later.',
      code: [`order ${ORDER}  status pending`, '~alert sent to the team'], tone: 'warn' });
    return s;
  }
  s.push({ title: 'Mark paid, once', who: 'Your server → database', route: 'server-db', order: 'paid',
    text: 'The order is updated only if it is still pending. That condition makes the update safe to run more than once.',
    code: ['UPDATE orders SET status = \'paid\'', `WHERE ref = '${ORDER}' AND status = 'pending'`, '+1 row updated · 200 OK'], log: `order ${ORDER} paid`, tone: 'ok' });
  if (fault === 'duplicate') {
    s.push({ title: 'The same callback arrives again', who: 'Gateway → your server (webhook)', route: 'gateway-server', order: 'paid',
      text: 'Gateways retry when they are not sure you received a callback. The second copy is verified like the first.',
      code: [...callback('9f2c…e71a').slice(0, 2), '!second delivery of the same event'], tone: 'warn' });
    s.push({ title: 'Ignored safely', who: 'Your server → database', route: 'server-db', order: 'paid',
      text: 'The same update finds no pending order, so it changes nothing: no second receipt, no stock taken twice. Your server still answers 200 so the gateway stops retrying.',
      code: ['UPDATE … AND status = \'pending\'', '~0 rows updated · already paid', '+200 OK · charged once'], tone: 'ok' });
  }
  return s;
}

// Lit routes on the instrument (grid points along the gutters; see src/scene/instrument.ts).
const frame = (x: number, z: number): [number, number][] => [[x - 0.55, z - 0.55], [x + 0.55, z - 0.55], [x + 0.55, z + 0.55], [x - 0.55, z + 0.55], [x - 0.55, z - 0.55]];
export const ROUTES: Record<Route, [number, number][][]> = {
  'customer-server': [[[-0.6, 0.1], [-0.6, 0], [0, 0], [0, -0.1]], frame(0, -0.6)],
  'server-gateway': [[[0, -0.1], [0, 0], [2.4, 0], [2.4, 0.1]], frame(2.4, 0.6)],
  'gateway-customer': [[[2.4, 0.1], [2.4, 0], [-0.6, 0], [-0.6, 0.1]]],
  'gateway-server': [[[2.4, 0.1], [2.4, 0], [0, 0], [0, -0.1]], frame(0, -0.6)],
  'server-db': [[[0.5, -0.6], [0.7, -0.6]], frame(1.2, -0.6)],
};
