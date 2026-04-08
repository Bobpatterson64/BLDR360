const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const WAITLIST_FILE = path.join(__dirname, 'waitlist.json');

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── Initialize waitlist file if it doesn't exist ─────────────────────────────
if (!fs.existsSync(WAITLIST_FILE)) {
  fs.writeFileSync(WAITLIST_FILE, JSON.stringify({ emails: [] }, null, 2));
  console.log('Created fresh waitlist.json');
}

// ─── POST /waitlist — capture email sign-ups ───────────────────────────────────
app.post('/waitlist', (req, res) => {
  const { email } = req.body;

  if (!email || !email.includes('@') || !email.includes('.')) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.'
    });
  }

  try {
    const data = JSON.parse(fs.readFileSync(WAITLIST_FILE, 'utf8'));
    const normalizedEmail = email.toLowerCase().trim();

    // Check for duplicate
    if (data.emails.find(e => e.email === normalizedEmail)) {
      return res.json({
        success: true,
        message: "You're already on the list! We'll reach out at launch."
      });
    }

    // Add new entry
    data.emails.push({
      email: normalizedEmail,
      signedUp: new Date().toISOString(),
      source: req.headers.referer || 'direct'
    });

    fs.writeFileSync(WAITLIST_FILE, JSON.stringify(data, null, 2));
    console.log(`New waitlist signup: ${normalizedEmail} (Total: ${data.emails.length})`);

    return res.json({
      success: true,
      message: "You're on the list! We'll notify you the moment we launch."
    });

  } catch (err) {
    console.error('Waitlist write error:', err);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again in a moment.'
    });
  }
});

// ─── GET /waitlist-count — returns current signup count ───────────────────────
// Useful for displaying a live counter on the page later
app.get('/waitlist-count', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(WAITLIST_FILE, 'utf8'));
    res.json({ count: data.emails.length });
  } catch (err) {
    res.json({ count: 0 });
  }
});

// ─── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🔨 BLDR360.ai is running at http://localhost:${PORT}\n`);
});
