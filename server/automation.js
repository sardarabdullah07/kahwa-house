// Basic automation: every new order automatically gets a confirmation message,
// which is shown to the customer, logged to the "email outbox" and pushed to the
// admin notification feed.

const rs = (n) => `Rs. ${Number(n).toLocaleString('en-PK')}`;

export function deliveryWindow(city, from = new Date()) {
  const near = ['islamabad', 'rawalpindi'].includes(String(city).trim().toLowerCase());
  const add = (d) => new Date(from.getTime() + d * 86400000)
    .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return near ? `${add(1)} – ${add(2)}` : `${add(3)} – ${add(5)}`;
}

export function buildConfirmation(order) {
  const first = order.customer.name.split(' ')[0];
  const lines = order.items.map((it) => `  • ${it.name} × ${it.qty} — ${rs(it.price * it.qty)}`).join('\n');
  const eta = deliveryWindow(order.customer.city, new Date(order.createdAt));
  const pay = order.payment === 'Cash on delivery'
    ? `Please keep ${rs(order.total)} ready for the rider.`
    : `Your card payment of ${rs(order.total)} has been received.`;

  const subject = `Order ${order.id} confirmed – Kahwa House`;
  const body = [
    `Assalam o Alaikum ${first},`,
    '',
    `Thank you for your order. We have received order ${order.id} and our team in Islamabad is packing it now.`,
    '',
    lines,
    `  Shipping — ${order.shipping ? rs(order.shipping) : 'Free'}`,
    `  Total — ${rs(order.total)}`,
    '',
    `Delivering to: ${order.customer.address}, ${order.customer.city}`,
    `Expected delivery: ${eta}`,
    pay,
    '',
    'You will get another message when the parcel is handed to the courier.',
    'Kahwa House',
  ].join('\n');

  return { subject, body, to: order.customer.email, eta, sentAt: new Date().toISOString() };
}

// Status-change messages, also sent automatically.
export function buildStatusUpdate(order) {
  const text = {
    Processing: 'is being packed',
    Shipped: 'has been handed to the courier and is on its way',
    Delivered: 'has been delivered. Enjoy your tea',
    Cancelled: 'has been cancelled. Any card payment will be refunded within 5 working days',
  }[order.status];
  return {
    subject: `Order ${order.id}: ${order.status}`,
    body: `Hi ${order.customer.name.split(' ')[0]}, your order ${order.id} ${text}.\nKahwa House`,
    to: order.customer.email,
    sentAt: new Date().toISOString(),
  };
}
