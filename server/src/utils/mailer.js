import nodemailer from 'nodemailer';

const SMTP_KEYS = [
  'smtp_enabled',
  'smtp_host',
  'smtp_port',
  'smtp_secure',
  'smtp_user',
  'smtp_pass',
  'smtp_from_name',
  'smtp_from_email',
  'smtp_admin_notify_email',
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCad(val) {
  return `C$ ${Number(val || 0).toFixed(2)}`;
}

export async function getSmtpConfig(db) {
  const placeholders = SMTP_KEYS.map(() => '?').join(',');
  const rows = await db.all(
    `SELECT setting_key, setting_value FROM website_settings WHERE setting_key IN (${placeholders})`,
    ...SMTP_KEYS
  );
  const map = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));

  const host = String(map.smtp_host || process.env.SMTP_HOST || '').trim();
  const port = Number(map.smtp_port || process.env.SMTP_PORT || 587) || 587;
  const secure =
    map.smtp_secure !== undefined
      ? map.smtp_secure === 'true'
      : process.env.SMTP_SECURE === 'true' || port === 465;
  const user = String(map.smtp_user || process.env.SMTP_USER || '').trim();
  const pass = String(map.smtp_pass || process.env.SMTP_PASS || '').trim();
  const fromName = String(
    map.smtp_from_name || process.env.SMTP_FROM_NAME || 'EYEFINITY Optical Atelier'
  ).trim();
  const fromEmail = String(
    map.smtp_from_email || process.env.SMTP_FROM_EMAIL || user || 'concierge@eyefinity.ca'
  ).trim();
  const adminNotifyEmail = String(
    map.smtp_admin_notify_email || process.env.SMTP_ADMIN_NOTIFY_EMAIL || ''
  ).trim();
  const enabled =
    map.smtp_enabled !== undefined
      ? map.smtp_enabled === 'true'
      : Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

  return {
    enabled,
    host,
    port,
    secure,
    user,
    pass,
    from_name: fromName,
    from_email: fromEmail,
    admin_notify_email: adminNotifyEmail,
    configured: Boolean(host && port && user && pass),
  };
}

export async function getSafeSmtpConfig(db) {
  const cfg = await getSmtpConfig(db);
  return {
    enabled: cfg.enabled,
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    user: cfg.user,
    has_password: Boolean(cfg.pass),
    from_name: cfg.from_name,
    from_email: cfg.from_email,
    admin_notify_email: cfg.admin_notify_email,
    configured: cfg.configured,
  };
}

export async function saveSmtpConfig(db, payload) {
  const existing = await getSmtpConfig(db);
  const nextPass =
    payload.pass !== undefined && String(payload.pass).trim() !== '' && payload.pass !== '********'
      ? String(payload.pass).trim()
      : payload.clear_password
      ? ''
      : existing.pass;

  const port = Math.max(1, Math.min(65535, Number(payload.port ?? existing.port ?? 587) || 587));
  const secure =
    payload.secure !== undefined ? Boolean(payload.secure) : port === 465;

  const pairs = [
    ['smtp_enabled', String(Boolean(payload.enabled ?? existing.enabled)), 'boolean'],
    ['smtp_host', String(payload.host ?? existing.host ?? '').trim().slice(0, 200), 'string'],
    ['smtp_port', String(port), 'number'],
    ['smtp_secure', String(secure), 'boolean'],
    ['smtp_user', String(payload.user ?? existing.user ?? '').trim().slice(0, 200), 'string'],
    ['smtp_pass', nextPass.slice(0, 300), 'string'],
    [
      'smtp_from_name',
      String(payload.from_name ?? existing.from_name ?? 'EYEFINITY Optical Atelier')
        .trim()
        .slice(0, 120),
      'string',
    ],
    [
      'smtp_from_email',
      String(payload.from_email ?? existing.from_email ?? '').trim().slice(0, 200),
      'string',
    ],
    [
      'smtp_admin_notify_email',
      String(payload.admin_notify_email ?? existing.admin_notify_email ?? '')
        .trim()
        .slice(0, 200),
      'string',
    ],
  ];

  for (const [key, val, type] of pairs) {
    await db.run(
      `INSERT INTO website_settings (setting_key, setting_value, value_type, category, is_public, updated_at)
       VALUES (?, ?, ?, 'smtp', 0, datetime('now'))
       ON CONFLICT(setting_key) DO UPDATE SET
         setting_value = excluded.setting_value,
         value_type = excluded.value_type,
         category = 'smtp',
         is_public = 0,
         updated_at = datetime('now')`,
      key,
      val,
      type
    );
  }

  return getSafeSmtpConfig(db);
}

function createTransporter(cfg) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: Number(cfg.port) || 587,
    secure: Boolean(cfg.secure),
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function wrapEmailShell({ eyebrow, title, bodyHtml }) {
  return `
  <div style="margin:0;padding:24px 12px;background:#f7f5f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#11181c;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e1d8;border-radius:10px;overflow:hidden;">
      <div style="background:#0e151d;padding:22px 28px;color:#ffffff;">
        <div style="font-size:18px;letter-spacing:0.22em;font-weight:700;">EYEFINITY</div>
        <div style="font-size:11px;letter-spacing:0.12em;color:#5eead4;margin-top:4px;text-transform:uppercase;">${escapeHtml(
          eyebrow || 'CANADIAN OPTICAL ATELIER'
        )}</div>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 14px;font-size:22px;font-weight:700;color:#11181c;">${escapeHtml(title)}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:16px 28px;background:#f7f5f0;border-top:1px solid #e4e1d8;font-size:12px;color:#64748b;">
        EYEFINITY Optical Atelier • Precision Eyewear &amp; Custom Prescription Lenses
      </div>
    </div>
  </div>`;
}

export async function sendMail(db, { to, subject, html, text, replyTo, overrideCfg = null, force = false }) {
  const base = await getSmtpConfig(db);
  const cfg = overrideCfg
    ? {
        ...base,
        ...overrideCfg,
        pass:
          overrideCfg.pass && overrideCfg.pass !== '********'
            ? String(overrideCfg.pass).trim()
            : base.pass,
      }
    : base;

  if (!force && !cfg.enabled) {
    return { sent: false, skipped: true, reason: 'SMTP is currently disabled.' };
  }
  if (!cfg.host || !cfg.port || !cfg.user || !cfg.pass) {
    return {
      sent: false,
      skipped: !force,
      reason: 'SMTP Host, Port, Username, and Password are all required.',
    };
  }

  const transporter = createTransporter(cfg);
  const fromHeader = cfg.from_name
    ? `"${cfg.from_name.replace(/"/g, '')}" <${cfg.from_email || cfg.user}>`
    : cfg.from_email || cfg.user;

  const info = await transporter.sendMail({
    from: fromHeader,
    to,
    replyTo: replyTo || cfg.from_email || cfg.user,
    subject,
    html,
    text,
  });

  return {
    sent: true,
    messageId: info.messageId,
    accepted: info.accepted || [],
  };
}

export async function sendTestSmtpEmail(db, toEmail, overrideCfg = null) {
  const base = await getSmtpConfig(db);
  const cfg = overrideCfg
    ? {
        ...base,
        ...overrideCfg,
        pass:
          overrideCfg.pass && overrideCfg.pass !== '********'
            ? String(overrideCfg.pass).trim()
            : base.pass,
      }
    : base;

  if (!cfg.host || !cfg.port || !cfg.user || !cfg.pass) {
    throw new Error('Please enter SMTP Host, Port, Username, and Password before testing.');
  }

  const transporter = createTransporter(cfg);
  await transporter.verify();

  const html = wrapEmailShell({
    eyebrow: 'SMTP VERIFICATION',
    title: 'Your EYEFINITY SMTP Server Is Live!',
    bodyHtml: `
      <p style="font-size:14px;line-height:1.6;margin:0 0 14px;">
        Great news — your store's SMTP email integration connected and authenticated successfully.
      </p>
      <div style="background:#f3faf8;border:1px solid #0e4d45;border-radius:8px;padding:14px;font-size:13px;line-height:1.7;">
        <strong>Host:</strong> ${escapeHtml(cfg.host)}:${escapeHtml(cfg.port)} (${cfg.secure ? 'SSL/TLS' : 'STARTTLS'})<br/>
        <strong>Sender:</strong> ${escapeHtml(cfg.from_name)} &lt;${escapeHtml(cfg.from_email || cfg.user)}&gt;<br/>
        <strong>Active Triggers:</strong> Order Confirmations, Contact Inquiry Alerts, Concierge Replies &amp; Password Resets
      </div>
    `,
  });

  return sendMail(db, {
    to: toEmail,
    subject: 'EYEFINITY — SMTP Test Email Confirmed',
    html,
    text: `Your EYEFINITY SMTP configuration (${cfg.host}:${cfg.port}) is connected and working!`,
    overrideCfg: cfg,
    force: true,
  });
}

export async function sendOrderConfirmationEmails(db, order) {
  try {
    const cfg = await getSmtpConfig(db);
    if (!cfg.enabled || !cfg.configured) return { sent: false, skipped: true };

    const itemsRows = (order.items || [])
      .map(
        (it) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e4e1d8;">
            <strong>${escapeHtml(it.title)}</strong>
            ${it.variant_name ? `<div style="font-size:12px;color:#64748b;">Finish: ${escapeHtml(it.variant_name)}</div>` : ''}
            ${it.configuration?.frameSize ? `<div style="font-size:12px;color:#0f172a;font-weight:600;">Frame Size: ${escapeHtml(it.configuration.frameSize)}</div>` : ''}
            ${it.lens_type_name ? `<div style="font-size:12px;color:#0e4d45;">Lenses: ${escapeHtml(it.lens_type_name)}</div>` : ''}
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e4e1d8;text-align:center;">${Number(it.quantity || 1)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e4e1d8;text-align:right;font-weight:600;">${formatCad(it.line_total_cad)}</td>
        </tr>`
      )
      .join('');

    const addr = order.shipping_address || {};
    const addrText = [addr.line1, addr.line2, addr.city, addr.province, addr.postal_code, addr.country]
      .filter(Boolean)
      .join(', ');

    const html = wrapEmailShell({
      eyebrow: 'ORDER CONFIRMATION',
      title: `Order ${order.order_number} Confirmed`,
      bodyHtml: `
        <p style="font-size:14px;line-height:1.6;margin:0 0 16px;">
          Thank you, <strong>${escapeHtml(order.customer_name)}</strong>. Your optical order has been received and queued for verification and crafting.
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:16px;">
          <thead>
            <tr style="background:#f7f5f0;">
              <th style="padding:8px;text-align:left;">Item</th>
              <th style="padding:8px;text-align:center;">Qty</th>
              <th style="padding:8px;text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>${itemsRows}</tbody>
        </table>
        <div style="background:#f7f5f0;border-radius:8px;padding:14px;font-size:13.5px;line-height:1.7;">
          <strong>Payment Method:</strong> ${order.payment_method === 'cod' ? 'Cash on Delivery (COD)' : 'Online Payment'}<br/>
          <strong>Total (${escapeHtml(order.currency || 'CAD')}):</strong> ${formatCad(order.total_cad)}<br/>
          <strong>Shipping Address:</strong> ${escapeHtml(addrText || 'On file')}
        </div>
      `,
    });

    const results = [];
    if (order.customer_email) {
      results.push(
        await sendMail(db, {
          to: order.customer_email,
          subject: `EYEFINITY Order Confirmed — ${order.order_number}`,
          html,
          text: `Thank you ${order.customer_name}. Your EYEFINITY order ${order.order_number} (${formatCad(order.total_cad)}) has been confirmed.`,
        })
      );
    }

    if (cfg.admin_notify_email && cfg.admin_notify_email !== order.customer_email) {
      await sendMail(db, {
        to: cfg.admin_notify_email,
        subject: `New EYEFINITY Order: ${order.order_number} (${formatCad(order.total_cad)})`,
        html,
        text: `New order ${order.order_number} placed by ${order.customer_name} (${order.customer_email}) for ${formatCad(order.total_cad)}.`,
      }).catch(() => {});
    }

    return { sent: results.some((r) => r.sent) };
  } catch (err) {
    console.error('[SMTP] Order email failed:', err.message);
    return { sent: false, error: err.message };
  }
}

export async function sendContactAdminAlert(db, inquiry) {
  try {
    const cfg = await getSmtpConfig(db);
    if (!cfg.enabled || !cfg.configured || !cfg.admin_notify_email) {
      return { sent: false, skipped: true };
    }
    const html = wrapEmailShell({
      eyebrow: 'NEW CONCIERGE INQUIRY',
      title: inquiry.subject || 'New Contact Form Message',
      bodyHtml: `
        <p style="font-size:14px;margin:0 0 12px;">
          <strong>From:</strong> ${escapeHtml(inquiry.full_name)} (${escapeHtml(inquiry.email)})
          ${inquiry.phone ? `<br/><strong>Phone:</strong> ${escapeHtml(inquiry.phone)}` : ''}
        </p>
        <div style="background:#f7f5f0;border-left:3px solid #0e4d45;padding:14px;border-radius:4px;font-size:14px;line-height:1.6;">
          ${escapeHtml(inquiry.message).replace(/\n/g, '<br/>')}
        </div>
      `,
    });
    return await sendMail(db, {
      to: cfg.admin_notify_email,
      replyTo: inquiry.email,
      subject: `New Inquiry: ${inquiry.subject}`,
      html,
      text: `From: ${inquiry.full_name} (${inquiry.email})\n\n${inquiry.message}`,
    });
  } catch (err) {
    console.error('[SMTP] Contact admin alert failed:', err.message);
    return { sent: false, error: err.message };
  }
}

export async function sendContactReplyEmail(db, message) {
  try {
    const cfg = await getSmtpConfig(db);
    if (!cfg.enabled || !cfg.configured || !message?.email || !message?.admin_reply) {
      return { sent: false, skipped: true };
    }
    const html = wrapEmailShell({
      eyebrow: 'OPTICAL CONCIERGE RESPONSE',
      title: `Re: ${message.subject}`,
      bodyHtml: `
        <p style="font-size:14px;margin:0 0 12px;">Hello <strong>${escapeHtml(message.full_name)}</strong>,</p>
        <div style="background:#f3faf8;border-left:3px solid #0e4d45;padding:14px;border-radius:4px;font-size:14px;line-height:1.6;margin-bottom:16px;">
          ${escapeHtml(message.admin_reply).replace(/\n/g, '<br/>')}
        </div>
        <p style="font-size:12.5px;color:#64748b;margin:0;">
          Your original message:<br/><em>"${escapeHtml(message.message)}"</em>
        </p>
      `,
    });
    return await sendMail(db, {
      to: message.email,
      subject: `Re: ${message.subject} — EYEFINITY`,
      html,
      text: `Hello ${message.full_name},\n\n${message.admin_reply}\n\n— EYEFINITY Optical Atelier`,
    });
  } catch (err) {
    console.error('[SMTP] Contact reply email failed:', err.message);
    return { sent: false, error: err.message };
  }
}

export async function sendPasswordResetEmail(db, email, token, originUrl = '') {
  try {
    const cfg = await getSmtpConfig(db);
    if (!cfg.enabled || !cfg.configured) return { sent: false, skipped: true };
    const cleanOrigin = String(originUrl || '').replace(/\/+$/, '');
    const resetLink = cleanOrigin ? `${cleanOrigin}/forgot-password?token=${encodeURIComponent(token)}` : '';
    const html = wrapEmailShell({
      eyebrow: 'ACCOUNT SECURITY',
      title: 'Reset Your EYEFINITY Password',
      bodyHtml: `
        <p style="font-size:14px;line-height:1.6;margin:0 0 14px;">
          We received a request to reset the password for your EYEFINITY account. This code expires in 60 minutes.
        </p>
        <div style="background:#f7f5f0;border:1px solid #e4e1d8;border-radius:8px;padding:14px;font-family:monospace;font-size:14px;word-break:break-all;margin-bottom:16px;">
          ${escapeHtml(token)}
        </div>
        ${
          resetLink
            ? `<a href="${escapeHtml(resetLink)}" style="display:inline-block;padding:11px 20px;background:#0e4d45;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;font-size:13.5px;">Reset Password &rarr;</a>`
            : ''
        }
      `,
    });
    return await sendMail(db, {
      to: email,
      subject: 'EYEFINITY — Password Reset Instructions',
      html,
      text: `Use this reset code (expires in 60 minutes): ${token}${resetLink ? `\n\nOr open: ${resetLink}` : ''}`,
    });
  } catch (err) {
    console.error('[SMTP] Password reset email failed:', err.message);
    return { sent: false, error: err.message };
  }
}
