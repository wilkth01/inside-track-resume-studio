# Staff beta on Render with OpenAI

A hosted copy of the app for Career Design & Development staff to try. **Not for students, and not for real student resumes.**

What this setup gives you:
- One shared password (`SITE_PASSWORD`) in front of every page and API route. The staff area still has its own `ADMIN_PASSWORD`.
- A "Test Data Only" notice on the Review and Build upload screens, with links to the six fictional sample resumes (`public/samples/`).
- Real AI feedback from OpenAI, with contact details removed before text is sent (as in local mode).
- SQLite on a Render persistent disk, so data survives restarts and redeploys. The first start seeds the fictional demo data with the mock AI (no API cost); later starts skip seeding.
- LibreOffice in the image, so Word uploads show as the original document.

## Expected cost

| Item | Cost |
|---|---|
| Render Starter instance (0.5 CPU, 512 MB) + 1 GB disk | About $7.10 a month ($0.0094 an hour plus $0.25 for the disk). Your workspace is on Render's free Hobby plan, so nothing else is added. |
| OpenAI, `gpt-6-luna` ($0.10 in / $0.50 out per million tokens) | Roughly a tenth of a cent per review. 500 reviews is well under $1. |

Prices checked 2026-12-10. Both services can be capped; the steps below do that.

## 1. OpenAI (about 10 minutes)

1. Go to https://platform.openai.com and sign up or sign in.
2. **Settings > Billing**: add a card and buy the smallest credit amount offered. Leave **auto recharge off**. With no auto recharge, the credit balance is a hard ceiling.
3. **Settings > Organization > Limits**: under Spend, choose **Edit spend limit**, enter `10`, turn on **Enforce a hard limit**, and save. When the limit is hit, the app shows "the monthly spending limit was reached" instead of feedback.
4. **API keys > Create new secret key**. Name it `inside-track-beta`. Copy the key (it starts with `sk-`) somewhere safe for step 2.5. You can't see it again after closing the dialog.

## 2. Render (about 10 minutes)

The repo has a `render.yaml` Blueprint that creates the service, the disk and most settings.

1. In the Render dashboard, choose **New > Blueprint**.
2. Pick `wilkth01/inside-track-resume-studio`. If it isn't listed, choose **Configure account** and give Render access to that repository.
3. Branch: `main` once PR 1 and PR 2 are merged. Before that, `claude/project-thread-7n9297` works too; switch it to `main` later under **Settings > Build & Deploy**.
4. Render lists one web service, `inside-track-beta`, on the Starter plan with a 1 GB disk. It asks for three values:
   - `OPENAI_API_KEY`: the key from step 1.4.
   - `SITE_PASSWORD`: a password to share with staff.
   - `ADMIN_PASSWORD`: a different password for the staff area.
   `SESSION_SECRET` is generated for you. Choose **Deploy Blueprint**.
5. The first build takes about 5 to 10 minutes (it installs LibreOffice). The first start also seeds the fictional demo data. Wait for **Live**, then open the `onrender.com` URL at the top of the service page.

## 3. Check it works

1. Open the Render URL. You should see **Staff Beta** and a password box. Enter `SITE_PASSWORD`.
2. Go to **Review**. The yellow **Test Data Only** box should be at the top. Download a sample (Word), upload it, and run a General review.
3. Go to `/admin`, sign in with `ADMIN_PASSWORD`, and open **Settings**. Provider should say `openai`, the key should say present, and the usage table should show the calls you just made, with cost.

If reviews fail with a model error, change `LLM_MODEL` to `gpt-5-mini` and add `OPENAI_REASONING_EFFORT=minimal`. Change it under the service's **Environment** tab and choose **Save, rebuild, and deploy**.

## Sharing with staff

Send colleagues the URL and `SITE_PASSWORD`. Only give `ADMIN_PASSWORD` to people who should edit the rubric and keyword lists. To lock everyone out, change `SITE_PASSWORD`; old sign-ins stop working at once.

## Things to know

- **Quality vs cost.** `gpt-6-luna` is OpenAI's cheapest current tier. If its feedback is thin or generic, try `LLM_MODEL=gpt-6.1-terra` (about 10 times the cost, still around a cent per review). Compare the same sample resume on both before deciding.
- **Redeploys cause a short outage** (under a minute), because a service with a disk can't run two copies at once.
- **Memory is tight.** Starter has 512 MB. Next.js plus a LibreOffice conversion should fit, but if the service restarts with an out-of-memory error, move it to the next size up ($25) or set `DOCX_TO_PDF=off` to show Word uploads as text.
- **Render has no spending cap for services**, but the price is flat, so the risk is only the OpenAI bill, which step 1.3 caps.
- **Reset Demo Data** in Admin > Settings wipes everything staff created on the beta and reseeds the fictional data.
- **Backups:** Render snapshots disks daily. If the service is deleted, the data is gone. For a beta with fictional data that is acceptable.
- **Word conversion** uses LibreOffice on the server, not Microsoft Word, so unusual layouts can look slightly different from Word.

## Railway instead

`railway.json` is also in the repo. On Railway: deploy from GitHub, add a volume at `/data`, paste the same variables plus `PORT=3000` and a `SESSION_SECRET`, generate a domain, and set a usage hard limit. About $5 a month.
