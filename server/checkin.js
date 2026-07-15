/** 14-day check-in copy and scheduler helpers. SMS/email providers can swap in later. */

const CHECKIN_DAYS = 14;
const FOLLOWUP_DAYS = 7;
const FEATURED_PRICE = '$49/week';

function addressLine(listing) {
  return `${listing.address}, ${listing.city}${listing.zip ? ` ${listing.zip}` : ''}`;
}

function templates(listing) {
  const where = addressLine(listing);
  const firstName = String(listing.name || 'there').trim().split(/\s+/)[0] || 'there';

  return {
    initial: {
      kind: 'checkin_initial',
      subject: `Quick check-in on ${where}`,
      body: [
        `Hi ${firstName},`,
        '',
        `Your listing at ${where} has been live for about two weeks.`,
        '',
        'Any bites so far — showings, texts, or serious interest?',
        '',
        'Just reply YES or NO. We only check in once (and maybe once more if we don’t hear back).',
        '',
        '— Gulf Coast FSBO',
      ].join('\n'),
    },
    yes: {
      kind: 'checkin_yes',
      subject: `Glad to hear it — ${where}`,
      body: [
        `That’s great news, ${firstName}.`,
        '',
        'Keep doing what you’re doing. If you want tips on pricing photos, messages to buyers, or closing next steps, just reply anytime.',
        '',
        'We’re rooting for you.',
        '',
        '— Gulf Coast FSBO',
      ].join('\n'),
    },
    tipsAndFeatured: {
      kind: 'checkin_no_tips',
      subject: `A few ideas for ${where}`,
      body: [
        `Thanks for the update, ${firstName}. Slow weeks happen — here are free things that often help:`,
        '',
        '• Fresh exterior photo at golden hour',
        '• Reply to every inquiry within a few hours',
        '• Mention “owner-listed, no commission” in your messages',
        '• Host an open house this weekend if you’re able',
        '',
        `If you’d rather get more eyes on the homepage and town results, Featured Listing is optional (${FEATURED_PRICE}) — always labeled “Featured,” never hidden.`,
        '',
        'Reply FEATURE to learn more, or DECLINE if you’d rather we not mention it again.',
        '',
        '— Gulf Coast FSBO',
      ].join('\n'),
    },
    followup: {
      kind: 'checkin_followup',
      subject: `Following up on ${where}`,
      body: [
        `Hi ${firstName} — just a gentle follow-up on your listing at ${where}.`,
        '',
        'Any bites since we last reached out? Reply YES or NO when you have a second.',
        '',
        'If you’d rather we stop checking in, reply STOP.',
        '',
        '— Gulf Coast FSBO',
      ].join('\n'),
    },
    declineAck: {
      kind: 'featured_declined',
      subject: `Got it — no Featured pitch`,
      body: [
        `Understood, ${firstName}. We won’t auto-pitch Featured again.`,
        '',
        'You can always turn it on later from your listing tools if you change your mind.',
        '',
        '— Gulf Coast FSBO',
      ].join('\n'),
    },
  };
}

function enqueueMessage(db, listing, message) {
  const channel = listing.email ? 'email' : 'sms';
  const info = db.prepare(`
    INSERT INTO checkin_outbox (listing_id, kind, channel, subject, body, status)
    VALUES (?, ?, ?, ?, ?, 'queued')
  `).run(listing.id, message.kind, channel, message.subject, message.body);

  const id = Number(info.lastInsertRowid);
  // Demo: mark as sent so the admin outbox shows what would go out.
  // Swap this for Twilio / Resend when credentials exist.
  db.prepare("UPDATE checkin_outbox SET status = 'sent' WHERE id = ?").run(id);

  console.log(`[check-in] ${message.kind} → listing #${listing.id} (${channel})`);
  return id;
}

function daysBetween(fromIso, toIso = null) {
  if (!fromIso) return 0;
  const start = new Date(`${String(fromIso).replace(' ', 'T')}Z`);
  const end = toIso ? new Date(`${String(toIso).replace(' ', 'T')}Z`) : new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
}

function expireFeatured(db) {
  db.prepare(`
    UPDATE listings
    SET featured = 0
    WHERE featured = 1
      AND featured_until IS NOT NULL
      AND datetime(featured_until) < datetime('now')
  `).run();
}

function runCheckins(db) {
  expireFeatured(db);

  const live = db.prepare(`
    SELECT * FROM listings
    WHERE status = 'live'
      AND published_at IS NOT NULL
  `).all();

  const results = { initial: 0, followup: 0, skipped: 0 };

  for (const listing of live) {
    const age = daysBetween(listing.published_at);
    const status = listing.checkin_status || 'none';
    const msgs = templates(listing);

    if (status === 'none' && age >= CHECKIN_DAYS && !listing.featured) {
      enqueueMessage(db, listing, msgs.initial);
      db.prepare(`
        UPDATE listings
        SET checkin_status = 'awaiting_reply', checkin_sent_at = datetime('now')
        WHERE id = ?
      `).run(listing.id);
      results.initial += 1;
      continue;
    }

    if (
      status === 'awaiting_reply'
      && listing.checkin_sent_at
      && daysBetween(listing.checkin_sent_at) >= FOLLOWUP_DAYS
      && !listing.checkin_followup_sent_at
    ) {
      enqueueMessage(db, listing, msgs.followup);
      db.prepare(`
        UPDATE listings
        SET checkin_status = 'followed_up',
            checkin_followup_sent_at = datetime('now')
        WHERE id = ?
      `).run(listing.id);
      results.followup += 1;
      continue;
    }

    results.skipped += 1;
  }

  return results;
}

function handleCheckinReply(db, listing, reply) {
  const normalized = String(reply || '').trim().toLowerCase();
  const msgs = templates(listing);

  if (normalized === 'yes') {
    enqueueMessage(db, listing, msgs.yes);
    db.prepare(`UPDATE listings SET checkin_status = 'yes' WHERE id = ?`).run(listing.id);
    return { ok: true, status: 'yes' };
  }

  if (normalized === 'no') {
    enqueueMessage(db, listing, msgs.tipsAndFeatured);
    db.prepare(`UPDATE listings SET checkin_status = 'featured_offered' WHERE id = ?`).run(listing.id);
    return { ok: true, status: 'featured_offered' };
  }

  if (normalized === 'decline' || normalized === 'decline_featured') {
    enqueueMessage(db, listing, msgs.declineAck);
    db.prepare(`
      UPDATE listings
      SET featured_declined = 1, checkin_status = 'declined'
      WHERE id = ?
    `).run(listing.id);
    return { ok: true, status: 'declined' };
  }

  if (normalized === 'stop') {
    db.prepare(`UPDATE listings SET checkin_status = 'stopped' WHERE id = ?`).run(listing.id);
    return { ok: true, status: 'stopped' };
  }

  return { ok: false, error: 'Reply must be yes, no, decline, or stop.' };
}

module.exports = {
  CHECKIN_DAYS,
  FOLLOWUP_DAYS,
  FEATURED_PRICE,
  runCheckins,
  handleCheckinReply,
  expireFeatured,
  templates,
};
