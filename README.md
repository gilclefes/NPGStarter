# CheckDuty Mini: Session 21 starter

A tiny staff-roster API (the one you met in Session 9) that you will **deploy before the session** and **extend during it**.

| Endpoint | What it returns |
|---|---|
| `GET /` | A welcome message |
| `GET /health` | `{ "status": "ok" }` |
| `GET /staff` | The list of staff |
| `GET /staff/:id` | One staff member, or `404` |

---

## Before Saturday: get it live (about 15 minutes)

You need: a GitHub account and a Render account (sign up to Render **with GitHub**). Render's free plan did not ask for a card when these notes were written; if it asks you, tell Eli and use the backup plan below.

1. **Copy the template.** Open the template repo link Eli shares, then click **Use this template → Create a new repository**. Name it `checkduty-<yourname>`, set it to **Public**.
2. **Create the web service.** On [render.com](https://render.com): **New → Web Service → connect your repo**, then set:
   - Runtime: **Node**
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: **Free**
3. **Deploy.** Wait for "Your service is live" in the logs (2–5 minutes).
4. **Check it.** Open `https://checkduty-<yourname>.onrender.com/staff` on your **phone, using mobile data**. You should see the staff list.
5. **Send your live URL** to Eli on WhatsApp before Friday 20:00.

> **Free hosts sleep.** If nobody calls your app for 15 minutes, Render puts it to sleep. The next call takes up to a minute to wake it. That is normal, not a bug.

**Backup plan:** if Render won't work for you, try [Railway](https://railway.com) (same steps: new project → deploy from GitHub repo). If neither works, come early on Saturday: Eli has a 10-minute rescue table.

---

## During the session: the developer loop

```bash
npm install          # once, on your laptop
npm run dev          # runs the app and restarts it when you save
```

Then open `http://localhost:3000/staff` in your browser or Hoppscotch.

When your ticket works locally:

```bash
git add .
git commit -m "Ticket A: add GET /staff/count"
git push             # Render sees the push and redeploys automatically
```

Watch Render's **Logs** tab until it says live, then run the practice check against your **live** URL:

```bash
node check.js A https://checkduty-<yourname>.onrender.com
```

- `GREEN` → submit your live URL on the eval platform to earn the flag.
- `RED` → read the hint, fix **one** thing, push, run again.

`check.js` is the same test the eval platform runs. It does not give you the flag itself.
