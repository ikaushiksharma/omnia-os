import { NestFactory } from '@nestjs/core'
import { AppModule } from '../src/app.module'
import { MediaType } from '../src/lifestyle/watchlist/dto/search-watchlist.dto'
import { WatchlistService } from '../src/lifestyle/watchlist/watchlist.service'
import data from './movie_dump'

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule)

  const watchlistService = app.get(WatchlistService)

  const userId = 'bxNCDuwHxpfPcuUvMYjr1QnMdLHfRs4I'
  const watchlists = ['cmpn3ac5500003zxoiq3fr20p']
  console.log(`👤 Using user: Kaushik (${userId})`)

  const titlesToImport: string[] = data

  if (titlesToImport.length === 0) {
    console.log('⚠️ No titles to import.')
    console.log(
      "👉 Add titles to the 'titlesToImport' array in the script, OR pass a JSON file path as an argument."
    )
    console.log('   Example: npx ts-node scripts/import-watchlist.ts my-watchlist.json')
    await app.close()
    return
  }

  console.log(`🎬 Starting import of ${titlesToImport.length} items...`)

  for (const title of titlesToImport) {
    try {
      // 1. Search TMDB
      const searchResult = await watchlistService.search({ query: title, page: '1' })

      if (searchResult.results && searchResult.results.length > 0) {
        // Take the top result (most relevant)
        const item = searchResult.results[0]

        // 2. Add to Watchlist
        await watchlistService.addToWatchlist(userId, {
          tmdbId: item.id,
          mediaType: item.mediaType as MediaType,
          title: item.title,
          overview: item.overview,
          posterUrl: item.posterUrl ?? undefined,
          backdropUrl: item.backdropUrl ?? undefined,
          voteAverage: item.voteAverage,
          voteCount: item.voteCount,
          popularity: item.popularity,
          releaseDate: item.releaseDate ?? undefined,
          originalLanguage: item.originalLanguage,
          adult: item.adult,
          genreIds: item.genreIds,
          watchlistIds: watchlists
        })

        console.log(`✅ Added: ${item.title} (${item.mediaType})`)
      } else {
        console.log(`❓ Not found on TMDB: ${title}`)
      }
      // biome-ignore lint/suspicious/noExplicitAny: error type
    } catch (error: any) {
      if (error.status === 409) {
        console.log(`⏭️  Already in watchlist: ${title}`)
      } else {
        console.error(`❌ Failed to add "${title}":`, error.message)
      }
    }

    // Add a small delay to avoid hitting TMDB rate limits
    await new Promise((resolve) => setTimeout(resolve, 250))
  }

  console.log('🎉 Import completed!')
  await app.close()
}

bootstrap().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
