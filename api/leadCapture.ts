const LEAD_CAPTURE_URL = 'https://n8n.ch-varun.xyz/webhook/lead-capture';

export type LeadType = 'bike' | 'part';

export interface LeadItem {
  id: number;
  name: string;
  brand: string;
  price: number;
  year?: number;
}

export interface LeadUser {
  name: string;
  email: string;
  phone: string;
}

function buildAdminHTML(user: LeadUser, item: LeadItem, type: LeadType): string {
  const emoji = type === 'bike' ? '🏍️' : '🔧';
  const typeLabel = type === 'bike' ? 'Bike Booking' : 'Part Enquiry';
  const itemLabel = type === 'bike' ? 'Bike' : 'Part';
  const displayName = type === 'bike' && item.year
    ? `${item.year} ${item.brand} ${item.name}`
    : `${item.brand} ${item.name}`;

  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#fff;">
  <h2 style="color:#e31e24;">New Lead — ${typeLabel} ${emoji}</h2>
  <table style="width:100%;border-collapse:collapse;">
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Customer</td><td style="padding:8px;border:1px solid #eee;">${user.name}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Email</td><td style="padding:8px;border:1px solid #eee;">${user.email}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Phone</td><td style="padding:8px;border:1px solid #eee;">${user.phone || 'N/A'}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">${itemLabel}</td><td style="padding:8px;border:1px solid #eee;">${displayName}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Price</td><td style="padding:8px;border:1px solid #eee;">₹ ${item.price.toLocaleString()}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">${itemLabel} ID</td><td style="padding:8px;border:1px solid #eee;">${item.id}</td></tr>
  </table>
  <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
  <p style="color:#888;font-size:12px;">BikeLo Admin Notification</p>
</div>`;
}

function buildUserHTML(user: LeadUser, item: LeadItem, type: LeadType): string {
  const typeLabel = type === 'bike' ? 'Bike Booking' : 'Part Enquiry';
  const itemLabel = type === 'bike' ? 'bike' : 'part';
  const displayName = type === 'bike' && item.year
    ? `${item.year} ${item.brand} ${item.name}`
    : `${item.brand} ${item.name}`;

  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#fff;">
  <h2 style="color:#e31e24;">Your ${typeLabel} Request is Confirmed!</h2>
  <p style="color:#444;">Hi ${user.name},</p>
  <p style="color:#444;">Thank you for your interest. Our team will contact you shortly regarding your ${itemLabel}.</p>
  <table style="width:100%;border-collapse:collapse;margin-top:16px;">
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">${type === 'bike' ? 'Bike' : 'Part'}</td><td style="padding:8px;border:1px solid #eee;">${displayName}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Price</td><td style="padding:8px;border:1px solid #eee;">₹ ${item.price.toLocaleString()}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Your Email</td><td style="padding:8px;border:1px solid #eee;">${user.email}</td></tr>
    <tr><td style="padding:8px;border:1px solid #eee;font-weight:bold;">Your Phone</td><td style="padding:8px;border:1px solid #eee;">${user.phone || 'N/A'}</td></tr>
  </table>
  <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
  <p style="color:#888;font-size:12px;">BikeLo — The Premium Marketplace</p>
</div>`;
}

export async function sendLeadCapture(
  user: LeadUser,
  item: LeadItem,
  type: LeadType,
): Promise<void> {
  const typeLabel = type === 'bike' ? 'Bike Booking' : 'Part Enquiry';

  await fetch(LEAD_CAPTURE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: user.email,
      subject: `${typeLabel} Request — ${item.brand} ${item.name}`,
      UserHTML: buildUserHTML(user, item, type),
      AdminHTML: buildAdminHTML(user, item, type),
    }),
  });
}
