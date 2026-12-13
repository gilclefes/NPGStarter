// ============================================================
// Next Path Ghana · Software Engineering · Session 21 starter
// CheckDuty Mini: the small staff-roster API from Session 9,
// made ready to deploy (Session 18 habits: PORT from the
// environment, a /health endpoint).
//
// Run locally:   npm install   then   npm start
// Then open:     http://localhost:3000/staff
// ============================================================
const express = require("express");

const app = express();
app.use(express.json()); // lets POST requests send JSON bodies

// The host (Render, Railway...) tells us which port to use.
// On your laptop there is no PORT variable, so we use 3000.
const PORT = process.env.PORT || 3000;

// Data lives in memory. It resets every time the server restarts,
// which is fine for today (Session 18: "ephemeral" storage).
const staff = [
  { id: 1, name: "Ama Mensah", onDuty: true },
  { id: 2, name: "Kofi Boateng", onDuty: false },
  { id: 3, name: "Esi Owusu", onDuty: true },
  { id: 4, name: "Kwame Asante", onDuty: false },
  { id: 5, name: "Abena Darko", onDuty: true },
];

app.get("/", (req, res) => {
  res.json({ message: "Akwaaba! CheckDuty Mini is live." });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/staff", (req, res) => {
  res.json(staff);
});

// ------------------------------------------------------------
// YOUR TICKET'S CODE GOES HERE.
// Senior-dev hint: put new /staff/... routes ABOVE /staff/:id.
// Express checks routes top to bottom, so /staff/:id would
// otherwise grab "/staff/count" and treat "count" as an id.
// ------------------------------------------------------------

// Ticket 0: on-duty list
app.get("/staff/onduty", (req, res) => {
  res.json(staff.filter((s) => s.onDuty));
});

app.get("/staffs/count", (req, res) => {
  res.json({
    total: staff.length,
    onDuty: staff.filter((s) => s.onDuty).length,
  });
});

app.get("/staff/:id", (req, res) => {
  const person = staff.find((s) => s.id === Number(req.params.id));
  if (!person) {
    return res.status(404).json({ error: "Staff member not found" });
  }
  res.json(person);
});

app.listen(PORT, () => {
  console.log(`CheckDuty Mini running on port ${PORT}`);
});
