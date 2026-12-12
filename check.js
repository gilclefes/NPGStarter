#!/usr/bin/env node
// ============================================================
// Next Path Ghana · Session 21 · Practice acceptance check
//
// Runs your ticket's acceptance test against your app, the same
// way the eval-platform checker does. It does NOT give the flag:
// when it passes, submit your live URL on the eval platform.
//
//   node check.js A https://your-app.onrender.com
//   node check.js C http://localhost:3000
//
// Needs Node 18 or newer (it uses the built-in fetch).
// ============================================================

const [, , rawTicket, rawBase] = process.argv;
const ticket = (rawTicket || '').toUpperCase();
const TICKETS = ['A', 'B', 'C', 'D', 'E'];

if (!TICKETS.includes(ticket) || !rawBase) {
  console.log('usage: node check.js <A|B|C|D|E> <your app address>');
  console.log('   eg: node check.js A https://checkduty-ama.onrender.com');
  process.exit(2);
}
const base = rawBase.replace(/\/+$/, '');

let failures = 0;
const pass = (msg) => console.log(`  PASS  ${msg}`);
const fail = (msg, hint) => {
  failures += 1;
  console.log(`  FAIL  ${msg}`);
  if (hint) console.log(`        hint: ${hint}`);
};
const stretch = (ok, msg) => console.log(`  ${ok ? 'BONUS' : 'skip '} stretch: ${msg}`);

// The first call can take ~1 minute: free hosts "sleep" when idle.
let firstCall = true;
async function call(path, options = {}) {
  const timeoutMs = firstCall ? 90000 : 15000;
  firstCall = false;
  const res = await fetch(base + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    signal: AbortSignal.timeout(timeoutMs)
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = undefined; }
  return { status: res.status, json, text };
}

function describe(r) {
  if (r.json === undefined) {
    const snippet = r.text.slice(0, 80).replace(/\s+/g, ' ');
    return `status ${r.status}, not JSON: "${snippet}"`;
  }
  return `status ${r.status}, body ${JSON.stringify(r.json).slice(0, 160)}`;
}

function keyHint(obj, expected) {
  if (!obj || typeof obj !== 'object') return undefined;
  const near = Object.keys(obj).find(k => k.toLowerCase() === expected.toLowerCase() && k !== expected);
  return near ? `you sent "${near}", the ticket says "${expected}". Casing matters.` : undefined;
}

async function getStaff() {
  const r = await call('/staff');
  if (r.status !== 200 || !Array.isArray(r.json)) {
    fail('GET /staff returns a JSON list', `got ${describe(r)}. The ticket builds on /staff, so fix that first.`);
    return null;
  }
  if (r.json.length === 0) {
    fail('GET /staff has at least one staff member', 'add a few people to your staff list so there is something to test.');
    return null;
  }
  return r.json;
}

const checks = {
  // ---------------- Ticket A: on-duty count ----------------
  async A() {
    const staff = await getStaff();
    if (!staff) return;
    const r = await call('/staff/count');
    if (r.status !== 200 || !r.json) {
      const hint = r.status === 404
        ? 'is /staff/count declared ABOVE /staff/:id? Otherwise Express treats "count" as an id.'
        : undefined;
      return fail('GET /staff/count returns 200 with JSON', hint || describe(r));
    }
    const want = { total: staff.length, onDuty: staff.filter(s => s.onDuty === true).length };
    for (const key of ['total', 'onDuty']) {
      const got = r.json[key];
      if (got === undefined) fail(`"${key}" is in the response`, keyHint(r.json, key) || describe(r));
      else if (typeof got !== 'number') fail(`"${key}" is a number`, `you sent ${JSON.stringify(got)} (${typeof got}). Send 3, not "3".`);
      else if (got !== want[key]) fail(`"${key}" is correct`, `expected ${want[key]} (counted from GET /staff), got ${got}.`);
      else pass(`"${key}" is ${got}`);
    }
    const f = await call('/staff?onDuty=true');
    const filtered = Array.isArray(f.json) && f.json.length === want.onDuty && f.json.every(s => s.onDuty === true);
    stretch(filtered, 'GET /staff?onDuty=true returns only on-duty staff');
  },

  // ---------------- Ticket B: add a staff member ----------------
  async B() {
    const name = `Checker ${Math.floor(Math.random() * 100000)}`;
    const r = await call('/staff', { method: 'POST', body: JSON.stringify({ name, onDuty: false }) });
    if (r.status !== 201) {
      const hint = r.status === 200 ? 'it worked, but "created" is 201: res.status(201).json(...)'
        : r.status === 404 ? 'is there an app.post(\'/staff\', ...) route?'
        : describe(r);
      fail('POST /staff returns 201', hint);
    } else pass('POST /staff returns 201');
    if (!r.json || r.json.id === undefined) {
      return fail('the response includes the new member with an id', describe(r));
    }
    if (r.json.name !== name) fail('the response echoes the name sent', `sent "${name}", got ${JSON.stringify(r.json.name)}. Is app.use(express.json()) present?`);
    else pass(`created "${name}" with id ${r.json.id}`);
    const list = await getStaff();
    if (list && list.some(s => String(s.id) === String(r.json.id))) pass('the new member appears in GET /staff');
    else if (list) fail('the new member appears in GET /staff', 'did you push the new object into the same staff array?');
    const bad = await call('/staff', { method: 'POST', body: JSON.stringify({ onDuty: true }) });
    stretch(bad.status === 400, 'missing name is rejected with 400');
  },

  // ---------------- Ticket C: toggle duty status ----------------
  async C() {
    const staff = await getStaff();
    if (!staff) return;
    const person = staff[0];
    const r = await call(`/staff/${person.id}/toggle`, { method: 'POST' });
    if (r.status !== 200 || !r.json) {
      const hint = r.status === 404 && r.json === undefined
        ? 'Express says there is no such route. Is there an app.post(\'/staff/:id/toggle\', ...)? (POST, not GET)'
        : r.status === 404
          ? `id ${person.id} exists in /staff. Are you comparing a number with a string? req.params.id is always text: use Number(req.params.id).`
          : describe(r);
      return fail(`POST /staff/${person.id}/toggle returns 200 with the member`, hint);
    }
    if (r.json.onDuty === !person.onDuty) pass(`onDuty flipped from ${person.onDuty} to ${r.json.onDuty}`);
    else fail('onDuty is flipped', `was ${person.onDuty}, response says ${JSON.stringify(r.json.onDuty)}.` + (keyHint(r.json, 'onDuty') ? ' ' + keyHint(r.json, 'onDuty') : ''));
    stretch(Boolean(r.json.lastChanged), 'response has a lastChanged timestamp');
    await call(`/staff/${person.id}/toggle`, { method: 'POST' }); // put it back the way we found it
    const missing = await call('/staff/987654/toggle', { method: 'POST' });
    if (missing.status === 404) pass('unknown id returns 404');
    else fail('unknown id returns 404', `got ${describe(missing)}. What does .find() return when nobody matches?`);
  },

  // ---------------- Ticket D: search by name ----------------
  async D() {
    const staff = await getStaff();
    if (!staff) return;
    const sample = String(staff[0].name || '');
    if (sample.length < 2) return fail('staff have names', 'the first staff member has no usable name.');
    // Take two letters from a real name and flip their case, to test case-insensitivity.
    const piece = sample.slice(1, 3);
    const q = piece === piece.toLowerCase() ? piece.toUpperCase() : piece.toLowerCase();
    const want = staff.filter(s => String(s.name).toLowerCase().includes(q.toLowerCase())).map(s => String(s.id)).sort();
    const r = await call(`/staff/search?q=${encodeURIComponent(q)}`);
    if (r.status !== 200 || !Array.isArray(r.json)) {
      const hint = r.status === 404
        ? 'is /staff/search declared ABOVE /staff/:id?'
        : `return a JSON list, even when it is empty. Got ${describe(r)}`;
      return fail(`GET /staff/search?q=${q} returns a JSON list`, hint);
    }
    const got = r.json.map(s => String(s.id)).sort();
    if (JSON.stringify(got) === JSON.stringify(want)) pass(`q=${q} found ${got.length} match(es), case-insensitive`);
    else fail(`q=${q} finds the right people`, `expected ids [${want}], got [${got}]. Did you lower-case BOTH the name and q?`);
    const none = await call('/staff/search?q=zzqxv');
    if (Array.isArray(none.json) && none.json.length === 0) pass('no match returns an empty list []');
    else fail('no match returns an empty list []', describe(none));
    const empty = await call('/staff/search?q=');
    stretch(empty.status === 400, 'empty q is rejected with 400');
  },

  // ---------------- Ticket E: health check ----------------
  async E() {
    const r = await call('/health');
    if (r.status !== 200 || !r.json) return fail('GET /health returns 200 with JSON', describe(r));
    if (r.json.status === 'ok') pass('status is "ok"');
    else fail('status is "ok"', keyHint(r.json, 'status') || `got ${JSON.stringify(r.json.status)}`);
    if (typeof r.json.uptime === 'number' && r.json.uptime >= 0) pass(`uptime is ${r.json.uptime} seconds`);
    else fail('uptime is a number of seconds', keyHint(r.json, 'uptime') || `got ${JSON.stringify(r.json.uptime)}. Try process.uptime().`);
    if (typeof r.json.name === 'string' && r.json.name.trim()) pass(`name is "${r.json.name}"`);
    else fail('name is your name', keyHint(r.json, 'name') || `got ${JSON.stringify(r.json.name)}`);
    stretch(typeof r.json.staffCount === 'number', 'staffCount is included');
  }
};

(async () => {
  console.log(`\nTicket ${ticket} · checking ${base}`);
  if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(base)) {
    console.log('  note  this is your laptop. The real checker only accepts your live https URL.');
  }
  console.log('  (the first request can take up to a minute if a free host is waking up)\n');
  try {
    await checks[ticket]();
  } catch (err) {
    const why = err.name === 'TimeoutError' ? 'it took too long to answer. Is the app running? Check your host\'s logs.'
      : `could not reach it (${err.cause?.code || err.message}). Check the address and that the app is running.`;
    fail(`reaching ${base}`, why);
  }
  console.log('');
  if (failures === 0) {
    console.log('GREEN: core acceptance passed. Submit your live URL on the eval platform for the flag.');
    process.exit(0);
  }
  console.log(`RED: ${failures} check(s) failed. Fix one thing, redeploy, run me again. This is a test suite, not an exam.`);
  process.exit(1);
})();
