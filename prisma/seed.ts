/* Seeds fictional demo data (BUILD_PLAN §10). Run with `npm run db:seed` or `npm run db:reset`. */
process.env.MOCK_STREAM_DELAY_MS = "0";

import { db } from "../lib/db";
import { seedAll } from "../lib/seed/seedAll";

seedAll()
  .then(async () => {
    const [u, r, e] = await Promise.all([db.user.count(), db.review.count(), db.usageEvent.count()]);
    console.log(`Seeded ${u} users, ${r} reviews, ${e} usage events.`);
    await db.$disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    await db.$disconnect();
    process.exit(1);
    });
