import { formatMoney } from './money';

export interface NotificationPayload {
  recipientEmail: string;
  recipientName: string;
  companyName: string;
  subject: string;
  message: string;
  invoiceNumber?: string;
  amountDue?: number;
  currency?: string;
  dueDate?: string;
  portalUrl?: string;
  discordWebhookUrl?: string | null;
}

export interface NotificationResult {
  emailSent: boolean;
  discordSent: boolean;
  channel: 'resend' | 'discord' | 'copy_text';
  mailtoLink: string;
  copyTextEmail: string;
  copyTextWhatsapp: string;
  copyTextDiscord: string;
}

export function buildCopyReadyTemplates(payload: NotificationPayload): {
  mailtoLink: string;
  copyTextEmail: string;
  copyTextWhatsapp: string;
  copyTextDiscord: string;
} {
  const formattedAmount =
    payload.amountDue !== undefined && payload.currency
      ? formatMoney(payload.amountDue, payload.currency)
      : '';

  const portalLine = payload.portalUrl ? `\nPortal & Payment Link: ${payload.portalUrl}` : '';

  const copyTextEmail = `Hi ${payload.recipientName},\n\n${payload.message}${
    formattedAmount ? `\nAmount Due: ${formattedAmount}` : ''
  }${payload.dueDate ? `\nDue Date: ${payload.dueDate}` : ''}${portalLine}\n\nBest regards,\nACROSS / InvoCo`;

  const copyTextWhatsapp = `Hi ${payload.recipientName}, ${payload.message}${
    formattedAmount ? ` (${formattedAmount})` : ''
  }${payload.portalUrl ? ` — View/Pay here: ${payload.portalUrl}` : ''}`;

  const copyTextDiscord = `**${payload.subject}**\n> Client: ${payload.companyName} (${payload.recipientName})\n> ${payload.message}${
    formattedAmount ? `\n> Amount: \`${formattedAmount}\`` : ''
  }${payload.portalUrl ? `\n> Portal: ${payload.portalUrl}` : ''}`;

  const mailtoLink = `mailto:${encodeURIComponent(payload.recipientEmail)}?subject=${encodeURIComponent(
    payload.subject
  )}&body=${encodeURIComponent(copyTextEmail)}`;

  return { mailtoLink, copyTextEmail, copyTextWhatsapp, copyTextDiscord };
}

export async function dispatchNotification(payload: NotificationPayload): Promise<NotificationResult> {
  const templates = buildCopyReadyTemplates(payload);
  let emailSent = false;
  let discordSent = false;

  // 1. Optional Resend Free Tier REST call (no paid SDK needed)
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey && resendKey.startsWith('re_') && payload.recipientEmail) {
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'invoices@across.studio';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [payload.recipientEmail],
          subject: payload.subject,
          text: templates.copyTextEmail,
        }),
      });
      if (res.ok) {
        emailSent = true;
      }
    } catch {
      // Fall back gracefully
    }
  }

  // 2. Optional Discord Webhook Embed
  if (payload.discordWebhookUrl && payload.discordWebhookUrl.startsWith('https://discord.com/api/webhooks/')) {
    try {
      const formattedAmount =
        payload.amountDue !== undefined && payload.currency
          ? formatMoney(payload.amountDue, payload.currency)
          : 'N/A';

      const res = await fetch(payload.discordWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embeds: [
            {
              title: payload.subject,
              description: payload.message,
              color: 0x3b82f6,
              fields: [
                { name: 'Client', value: payload.companyName, inline: true },
                { name: 'Amount Due', value: formattedAmount, inline: true },
                ...(payload.dueDate ? [{ name: 'Due Date', value: payload.dueDate, inline: true }] : []),
              ],
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      });
      if (res.ok) {
        discordSent = true;
      }
    } catch {
      // Ignore webhook errors
    }
  }

  return {
    emailSent,
    discordSent,
    channel: emailSent ? 'resend' : discordSent ? 'discord' : 'copy_text',
    ...templates,
  };
}

