import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { WatchlistService } from "../src/lifestyle/watchlist/watchlist.service";
import data from "./movie_dump";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const watchlistService = app.get(WatchlistService);

  const userId = "ADD_ID_HERE";
  console.log(`👤 Using user: Kaushik (${userId})`);

  const titlesToImport: string[] = data;

  if (titlesToImport.length === 0) {
    console.log("⚠️ No titles to check.");
    await app.close();
    return;
  }

  console.log(`🎬 Checking ${titlesToImport.length} items against the database...`);

  const watchlist = await watchlistService.getWatchlist(userId, {});

  // Create a set of lowercased titles for easier comparison
  const existingTitles = new Set(watchlist.items.map((item) => item.title.toLowerCase()));

  const missingTitles: string[] = [];

  for (const title of titlesToImport) {
    if (!existingTitles.has(title.toLowerCase())) {
      missingTitles.push(title);
    }
  }

  console.log(`\n📊 Results:`);
  console.log(`- Total titles in dump: ${titlesToImport.length}`);
  console.log(
    `- Titles already in watchlist (exact match): ${titlesToImport.length - missingTitles.length}`,
  );
  console.log(`- Missing titles: ${missingTitles.length}\n`);

  if (missingTitles.length > 0) {
    console.log("❌ The following titles do not exist in the watchlist table:");
    missingTitles.forEach((title, index) => {
      console.log(`  ${index + 1}. ${title}`);
    });
  } else {
    console.log("✅ All titles from the dump exist in the watchlist table.");
  }

  await app.close();
}

bootstrap().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
