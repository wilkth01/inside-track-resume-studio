# Staff beta on Railway with OpenAI

A hosted copy of the app for Career Design & Development staff to try. **Not for students, and not for real student resumes.**

What this setup gives you:
- One shared password (`SITE_PASSWORD`) in front of every page and API route. The staff area still has its own `ADMIN_PASSWORD`.
- A "Test Data Only" notice on the Review and Build upload screens, with links to the six fictional sample resumes (`public/samples/`).
- Real AI feedback from OpenAI, with contact details removed before text is sent (as in local mode).
- SQLite on a Railway volume, so data survives restarts and redeploys. The first start seeds the fictional demo data with the mock AI (no API cost); later starts skip seeding.
- LibreOffice in the image, so Word uploads show as the original document.

## Expected cost

| Item | Cost |
|---|---|
| Railway Hobby plan | $5 a month, which includes $5 of usage. This app idles at roughly 0.25 GB of RAM, so it should stay inside that. |
| OpenAI, `gpt-6-luna` ($0.10 in / $0.50 out per million tokens) | Roughly a tenth of a cent per review. 500 reviews is well under $1. |

Prices checked 2026-12-10. Both services can be capped; the steps below do that.

## 1. OpenAI (about 10 minutes)

1. Go to https://platform.openai.com and sign up or sign in.
2. **Settings > Billing**: add a card and buy the smallest credit amount offered. Leave **auto recharge off**. With no auto recharge, the credit balance is a hard ceiling.
3. **Settings > Organization > Limits**: under Spend, choose **Edit spend limit**, enter `10`, turn on **Enforce a hard limit**, and save. When the limit is hit, the app shows "the monthly spending limit was reached" instead of feedback.
4. **API keys > Create new secret key**. Name it `inside-track-beta`. Copy the key (it starts with `sk-`) somewhere safe for step 2.5. You can't see it again after closing the dialog.

## 2. Railway (about 15 minutes)

1. Go to https://railway.com and sign in with GitHub.
2. Upgrade to the **Hobby** plan ($5 a month). The free trial works for a first look, but it expires.
3. **New Project > Deploy from GitHub repo**, then pick `wilkth01/inside-track-resume-studio`. If it isn't listed, choose **Configure GitHub App** and give Railway access to that repository. Railway finds `railway.json` and builds from the `Dockerfile`. The first build takes about 5 minutes. It's fine if the first deploy fails before the steps below are done.
4. **Add the volume:** right-click the empty canvas, choose **Volume**, attach it to the app service, and set the mount path to `/data`.
5. **Variables:** open the service, go to **Variables > Raw Editor**, paste this, fill in the three passwords and the key, and choose **Update Variables**:

   ```
   LLM_PROVIDER=openai
   LLM_MODEL=gpt-6-luna
   OPENAI_API_KEY=sk-paste-your-key
   SITE_PASSWORD=pick-a-password-to-share-with-staff
   ADMIN_PASSWORD=pick-a-different-password-for-the-staff-area
   SESSION_SECRET=paste-a-long-random-string
   STAFF_BETA=1
   PORT=3000
   ```

   For `SESSION_SECRET`, run this in cmd.exe and paste the output:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

6. **Settings > Networking > Generate Domain.** If it asks for a port, enter `3000`.
7. **Cap Railway spending:** open https://railway.com/workspace/usage, choose **Set Usage Limits**, and set a compute **Hard limit** of `10`. If it is reached, Railway takes the app offline until the next month.
8. Wait for the deploy to show **Active**, then open the domain.

## 3. Check it works

1. Open the Railway URL. You should see **Staff Beta** and a password box. Enter `SITE_PASSWORD`.
2. Go to **Review**. The yellow **Test Data Only** box should be at the top. Download a sample (Word), upload it, and run a General review.
3. Go to `/admin`, sign in with `ADMIN_PASSWORD`, and open **Settings**. Provider should say `openai`, the key should say present, and the usage table should show the calls you just made, with cost.

If reviews fail with a model error, change `LLM_MODEL` to `gpt-5-mini` and add `OPENAI_REASONING_EFFORT=minimal`. Railway redeploys automatically when variables change.

## Sharing with staff

Send colleagues the URL and `SITE_PASSWORD`. Only give `ADMIN_PASSWORD` to people who should edit the rubric and keyword lists. To lock everyone out, change `SITE_PASSWORD`; old sign-ins stop working at once.

## Things to know

- **Quality vs cost.** `gpt-6-luna` is OpenAI's cheapest current tier. If its feedback is thin or generic, try `LLM_MODEL=gpt-6.1-terra` (about 10 times the cost, still around a cent per review). Compare the same sample resume on both before deciding.
- **Redeploys cause a short outage** (under a minute) because the volume can only attach to one copy of the app at a time.
- **Reset Demo Data** in Admin > Settings wipes everything staff created on the beta and reseeds the fictional data.
- **Backups:** none. If the volume is deleted, the data is gone. For a beta with fictional data that is acceptable.
- **Word conversion** uses LibreOffice on the server, not Microsoft Word, so unusual layouts can look slightly different from Word.
