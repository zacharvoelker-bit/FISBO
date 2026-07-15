const path = require('path');
const express = require('express');
const multer = require('multer');
const { getDb, uploadsDir } = require('./db');
const {
  FEATURED_PRICE,
  runCheckins,
  handleCheckinReply,
  expireFeatured,
} = require('./checkin');

const PORT = process.env.PORT || 8080;
const ADMIN_KEY = process.env.ADMIN_KEY || 'dev-admin';
const FEATURED_WEEK_DAYS = 7;
const rootDir = path.join(__dirname, '..');

const app = express();
const db = getDb();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image uploads are allowed'));
      return;
    }
    cb(null, true);
  },
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(rootDir, 'uploads')));
app.use(express.static(rootDir));

function isFeaturedActive(row) {
  if (!row.featured) return false;
  if (!row.featured_until) return true;
  return new Date(`${String(row.featured_until).replace(' ', 'T')}Z`) > new Date();
}

function publicListing(row) {
  const featured = isFeaturedActive(row);
  return {
    id: row.id,
    address: row.address,
    city: row.city,
    zip: row.zip,
    price: row.price,
    beds: row.beds,
    baths: row.baths,
    sqft: row.sqft,
    type: row.type,
    headline: row.headline,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    publishedAt: row.published_at,
    featured,
    featuredUntil: featured ? row.featured_until : null,
  };
}

function adminListing(row) {
  return {
    ...publicListing(row),
    name: row.name,
    phone: row.phone,
    email: row.email,
    featuredDeclined: Boolean(row.featured_declined),
    checkinStatus: row.checkin_status || 'none',
    checkinSentAt: row.checkin_sent_at,
    checkinFollowupSentAt: row.checkin_followup_sent_at,
  };
}

function attachPhotos(listings) {
  if (!listings.length) return listings;
  const ids = listings.map((item) => item.id);
  const placeholders = ids.map(() => '?').join(',');
  const photos = db.prepare(
    `SELECT listing_id, filename, sort_order FROM listing_photos WHERE listing_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`,
  ).all(...ids);

  const byListing = new Map();
  photos.forEach((photo) => {
    if (!byListing.has(photo.listing_id)) byListing.set(photo.listing_id, []);
    byListing.get(photo.listing_id).push(`/uploads/photos/${photo.filename}`);
  });

  return listings.map((listing) => ({
    ...listing,
    photos: byListing.get(listing.id) || [],
  }));
}

function requireAdmin(req, res, next) {
  const key = req.get('x-admin-key') || req.query.key;
  if (key !== ADMIN_KEY) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

function setFeatured(id, on, weeks = 1) {
  if (on) {
    const days = Math.max(1, Number(weeks) || 1) * FEATURED_WEEK_DAYS;
    db.prepare(`
      UPDATE listings
      SET featured = 1,
          featured_until = datetime('now', ?),
          featured_declined = 0
      WHERE id = ?
    `).run(`+${days} days`, id);
  } else {
    db.prepare(`
      UPDATE listings
      SET featured = 0, featured_until = NULL
      WHERE id = ?
    `).run(id);
  }
}

app.post('/api/listings', upload.array('photos', 20), (req, res) => {
  try {
    const body = req.body || {};
    const address = String(body.address || '').trim();
    const city = String(body.city || '').trim();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();

    if (!address || !city) {
      res.status(400).json({ error: 'Street address and town are required.' });
      return;
    }
    if (!name || (!phone && !email)) {
      res.status(400).json({ error: 'Name and at least one contact method are required.' });
      return;
    }

    const insert = db.prepare(`
      INSERT INTO listings (
        address, city, zip, price, beds, baths, sqft, type,
        headline, description, name, phone, email, status
      ) VALUES (
        @address, @city, @zip, @price, @beds, @baths, @sqft, @type,
        @headline, @description, @name, @phone, @email, 'pending'
      )
    `);

    const info = insert.run({
      address,
      city,
      zip: String(body.zip || '').trim(),
      price: String(body.price || '').trim(),
      beds: body.beds === '' || body.beds == null ? null : Number(body.beds),
      baths: body.baths === '' || body.baths == null ? null : Number(body.baths),
      sqft: body.sqft === '' || body.sqft == null ? null : Number(body.sqft),
      type: String(body.type || '').trim(),
      headline: String(body.headline || '').trim(),
      description: String(body.description || '').trim(),
      name,
      phone,
      email,
    });

    const listingId = Number(info.lastInsertRowid);
    const insertPhoto = db.prepare(
      'INSERT INTO listing_photos (listing_id, filename, sort_order) VALUES (?, ?, ?)',
    );

    const files = req.files || [];
    for (let index = 0; index < files.length; index += 1) {
      insertPhoto.run(listingId, files[index].filename, index);
    }

    res.status(201).json({ id: listingId, status: 'pending' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to save listing.' });
  }
});

app.get('/api/listings', (req, res) => {
  expireFeatured(db);

  const status = String(req.query.status || 'live').toLowerCase();
  const allowed = new Set(['live', 'pending', 'all']);
  if (!allowed.has(status)) {
    res.status(400).json({ error: 'Invalid status filter.' });
    return;
  }

  if (status === 'pending' || status === 'all') {
    const key = req.get('x-admin-key') || req.query.key;
    if (key !== ADMIN_KEY) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
  }

  let rows;
  if (status === 'all') {
    rows = db.prepare(`
      SELECT * FROM listings
      ORDER BY featured DESC, COALESCE(published_at, created_at) DESC, id DESC
    `).all();
  } else if (status === 'live') {
    rows = db.prepare(`
      SELECT * FROM listings
      WHERE status = 'live'
      ORDER BY
        CASE WHEN featured = 1 AND (featured_until IS NULL OR datetime(featured_until) >= datetime('now')) THEN 1 ELSE 0 END DESC,
        COALESCE(published_at, created_at) DESC,
        id DESC
    `).all();
  } else {
    rows = db.prepare('SELECT * FROM listings WHERE status = ? ORDER BY created_at DESC').all(status);
  }

  const isAdminView = status === 'pending' || status === 'all';
  const mapped = rows.map((row) => (isAdminView ? adminListing(row) : publicListing(row)));

  res.json({ listings: attachPhotos(mapped), featuredPrice: FEATURED_PRICE });
});

app.patch('/api/listings/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'Invalid listing id.' });
    return;
  }

  const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
  if (!row) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  const body = req.body || {};

  if (body.status != null) {
    const nextStatus = String(body.status).toLowerCase();
    if (!['pending', 'live'].includes(nextStatus)) {
      res.status(400).json({ error: 'Status must be pending or live.' });
      return;
    }
    if (nextStatus === 'live') {
      db.prepare(`
        UPDATE listings
        SET status = 'live',
            published_at = COALESCE(published_at, datetime('now'))
        WHERE id = ?
      `).run(id);
    } else {
      db.prepare(`UPDATE listings SET status = 'pending' WHERE id = ?`).run(id);
    }
  }

  if (body.featured != null) {
    setFeatured(id, Boolean(body.featured), body.featuredWeeks ?? 1);
  }

  if (body.featuredDeclined != null) {
    db.prepare(`UPDATE listings SET featured_declined = ? WHERE id = ?`).run(
      body.featuredDeclined ? 1 : 0,
      id,
    );
  }

  if (body.backdateDays != null) {
    const days = Math.max(0, Number(body.backdateDays) || 0);
    db.prepare(`
      UPDATE listings
      SET published_at = datetime('now', ?),
          status = 'live'
      WHERE id = ?
    `).run(`-${days} days`, id);
  }

  if (body.checkinReply != null) {
    const current = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
    const result = handleCheckinReply(db, current, body.checkinReply);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
  }

  if (body.checkinStatus != null) {
    const allowed = new Set([
      'none', 'awaiting_reply', 'yes', 'featured_offered',
      'declined', 'followed_up', 'stopped',
    ]);
    const next = String(body.checkinStatus).toLowerCase();
    if (!allowed.has(next)) {
      res.status(400).json({ error: 'Invalid checkinStatus.' });
      return;
    }
    db.prepare(`UPDATE listings SET checkin_status = ? WHERE id = ?`).run(next, id);
  }

  const updated = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
  res.json({
    listing: {
      ...adminListing(updated),
      photos: attachPhotos([adminListing(updated)])[0].photos,
    },
  });
});

app.post('/api/admin/run-checkins', requireAdmin, (_req, res) => {
  const results = runCheckins(db);
  res.json({ ok: true, ...results, featuredPrice: FEATURED_PRICE });
});

app.get('/api/admin/checkin-outbox', requireAdmin, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));
  const rows = db.prepare(`
    SELECT o.*, l.address, l.city, l.name, l.email, l.phone
    FROM checkin_outbox o
    JOIN listings l ON l.id = o.listing_id
    ORDER BY o.id DESC
    LIMIT ?
  `).all(limit);

  res.json({
    messages: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      kind: row.kind,
      channel: row.channel,
      subject: row.subject,
      body: row.body,
      status: row.status,
      createdAt: row.created_at,
      address: row.address,
      city: row.city,
      name: row.name,
      email: row.email,
      phone: row.phone,
    })),
  });
});

app.post('/api/feature-requests', (req, res) => {
  const listingId = Number(req.body?.listingId);
  const email = String(req.body?.email || '').trim().toLowerCase();

  if (!Number.isInteger(listingId) || listingId < 1 || !email) {
    res.status(400).json({ error: 'Listing ID and email are required.' });
    return;
  }

  const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(listingId);
  if (!row || row.status !== 'live') {
    res.status(404).json({ error: 'Live listing not found for that ID.' });
    return;
  }

  if (String(row.email || '').trim().toLowerCase() !== email) {
    res.status(403).json({ error: 'Email does not match this listing.' });
    return;
  }

  if (row.featured_declined) {
    // Seller previously declined auto-pitch; manual request still allowed.
  }

  const subject = `Featured request · listing #${listingId}`;
  const body = [
    `${row.name} requested Featured Listing (${FEATURED_PRICE}).`,
    `Property: ${row.address}, ${row.city}`,
    `Contact: ${row.email || '—'} · ${row.phone || '—'}`,
    '',
    'Activate from Admin → Live → Feature.',
  ].join('\n');

  db.prepare(`
    INSERT INTO checkin_outbox (listing_id, kind, channel, subject, body, status)
    VALUES (?, 'feature_request', 'email', ?, ?, 'sent')
  `).run(listingId, subject, body);

  res.status(201).json({
    ok: true,
    message: `Thanks — we logged your Featured request (${FEATURED_PRICE}). We’ll follow up at ${email}.`,
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: err.message || 'Request failed.' });
});

app.listen(PORT, () => {
  console.log(`Gulf Coast FSBO running at http://localhost:${PORT}`);
  console.log(`Admin key: ${ADMIN_KEY}`);
  console.log(`Featured Listing: ${FEATURED_PRICE}`);

  // Hourly check-in sweep (also runnable manually from admin).
  runCheckins(db);
  setInterval(() => {
    try {
      runCheckins(db);
    } catch (err) {
      console.error('[check-in] scheduler error', err);
    }
  }, 60 * 60 * 1000);
});
