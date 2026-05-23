import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosError } from "axios";
import { PrismaService } from "../../common/prisma/prisma.service";
import { WatchlistItem } from "../../generated/prisma/client";
import type { AddToWatchlistDto } from "./dto/add-to-watchlist.dto";
import type { SearchWatchlistDto } from "./dto/search-watchlist.dto";
import { MediaType } from "./dto/search-watchlist.dto";
import type {
  PaginatedMediaItems,
  TmdbMediaItem,
  TmdbPaginatedResponse,
  TrendingItem,
} from "./interfaces/watchlist.interface";

@Injectable()
export class WatchlistService {
  private readonly tmdbBaseUrl = "https://api.themoviedb.org/3";
  private readonly tmdbImageBase = "https://image.tmdb.org/t/p/w400";
  private readonly logger = new Logger(WatchlistService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async getTrending(): Promise<TrendingItem[]> {
    const token = this.configService.getOrThrow<string>("TMDB_API_TOKEN");

    this.logger.log("Fetching trending items from TMDB");

    try {
      const response = await axios.get<{ results: TmdbMediaItem[] }>(
        `${this.tmdbBaseUrl}/trending/all/week`,
        {
          params: { language: "en-US" },
          headers: this.buildHeaders(token),
        },
      );

      const items = response.data.results.map((item) => this.mapMediaItem(item));
      this.logger.log(`Fetched ${items.length} trending items`);
      return items;
    } catch (err) {
      this.handleTmdbError(err, "trending");
    }
  }

  async search(dto: SearchWatchlistDto): Promise<PaginatedMediaItems> {
    const token = this.configService.getOrThrow<string>("TMDB_API_TOKEN");

    this.logger.log(`Searching TMDB for "${dto.query}" (media_type: ${dto.media_type ?? "all"})`);

    try {
      const response = await axios.get<TmdbPaginatedResponse>(`${this.tmdbBaseUrl}/search/multi`, {
        params: {
          query: dto.query,
          include_adult: false,
          language: "en-US",
          page: dto.page,
        },
        headers: this.buildHeaders(token),
      });

      let results = response.data.results;

      if (dto.media_type) {
        results = results.filter((item) => item.media_type === dto.media_type);
      } else {
        results = results.filter((item) => item.media_type !== "person");
      }

      const mappedResults = results.map((item) => this.mapMediaItem(item));
      this.logger.log(`Search returned ${mappedResults.length} results`);

      return {
        page: response.data.page,
        total_pages: response.data.total_pages,
        total_results: response.data.total_results,
        results: mappedResults,
      };
    } catch (err) {
      this.handleTmdbError(err, "search");
    }
  }

  async getWatchlist(userId: string): Promise<WatchlistItem[]> {
    this.logger.log(`Fetching watchlist from database for user ${userId}`);
    return this.prisma.watchlistItem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  async addToWatchlist(userId: string, dto: AddToWatchlistDto): Promise<WatchlistItem> {
    this.logger.log(
      `Adding tmdbId=${dto.tmdbId} (${dto.mediaType}) to watchlist for user ${userId}`,
    );

    const existing = await this.prisma.watchlistItem.findUnique({
      where: { userId_tmdbId_mediaType: { userId, tmdbId: dto.tmdbId, mediaType: dto.mediaType } },
    });

    if (existing) {
      throw new ConflictException(`"${dto.title}" is already in your watchlist`);
    }

    return this.prisma.watchlistItem.create({
      data: {
        userId,
        tmdbId: dto.tmdbId,
        mediaType: dto.mediaType,
        title: dto.title,
        overview: dto.overview,
        posterUrl: dto.posterUrl ?? null,
        backdropUrl: dto.backdropUrl ?? null,
        voteAverage: dto.voteAverage,
        voteCount: dto.voteCount,
        popularity: dto.popularity,
        releaseDate: dto.releaseDate ?? null,
        originalLanguage: dto.originalLanguage,
        adult: dto.adult,
        genreIds: dto.genreIds,
      },
    });
  }

  async removeFromWatchlist(userId: string, tmdbId: number, mediaType: string): Promise<void> {
    this.logger.log(`Removing tmdbId=${tmdbId} (${mediaType}) from watchlist for user ${userId}`);

    const existing = await this.prisma.watchlistItem.findUnique({
      where: { userId_tmdbId_mediaType: { userId, tmdbId, mediaType } },
    });

    if (!existing) {
      throw new NotFoundException("Item not found in watchlist");
    }

    await this.prisma.watchlistItem.delete({
      where: { userId_tmdbId_mediaType: { userId, tmdbId, mediaType } },
    });
  }

  async importWatchlist(
    userId: string,
    titles: string[],
  ): Promise<{ imported: number; failed: string[]; alreadyExists: string[] }> {
    this.logger.log(`Importing ${titles.length} items to watchlist for user ${userId}`);

    const result = {
      imported: 0,
      failed: [] as string[],
      alreadyExists: [] as string[],
    };

    for (const title of titles) {
      try {
        const searchResult = await this.search({ query: title, page: "1" });

        if (searchResult.results && searchResult.results.length > 0) {
          const item = searchResult.results[0];

          await this.addToWatchlist(userId, {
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
          });

          result.imported++;
        } else {
          result.failed.push(title);
        }
      } catch (error) {
        if (error instanceof ConflictException) {
          result.alreadyExists.push(title);
        } else {
          this.logger.error(`Failed to import "${title}"`, error);
          result.failed.push(title);
        }
      }

      // 250ms delay to avoid TMDB rate limits
      await new Promise((resolve) => setTimeout(resolve, 250));
    }

    this.logger.log(
      `Import complete: ${result.imported} added, ${result.alreadyExists.length} already exist, ${result.failed.length} failed`,
    );
    return result;
  }

  private buildHeaders(token: string): Record<string, string> {
    return {
      accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
  }

  private buildImageUrl(path: string | null): string | null {
    return path ? `${this.tmdbImageBase}${path}` : null;
  }

  private mapMediaItem(item: TmdbMediaItem): TrendingItem {
    return {
      id: item.id,
      title: item.title ?? item.name ?? "",
      overview: item.overview,
      mediaType: item.media_type,
      adult: item.adult,
      originalLanguage: item.original_language,
      genreIds: item.genre_ids,
      popularity: item.popularity,
      releaseDate: item.release_date ?? item.first_air_date ?? null,
      voteAverage: item.vote_average,
      voteCount: item.vote_count,
      posterUrl: this.buildImageUrl(item.poster_path),
      backdropUrl: this.buildImageUrl(item.backdrop_path),
    };
  }

  private handleTmdbError(err: unknown, context: string): never {
    const axiosErr = err as AxiosError;
    const status = axiosErr.response?.status;
    this.logger.error(
      `TMDB ${context} request failed${status ? ` with status ${status}` : ""}`,
      axiosErr.stack,
    );
    throw new InternalServerErrorException(`Failed to fetch ${context} content from TMDB`);
  }
}
