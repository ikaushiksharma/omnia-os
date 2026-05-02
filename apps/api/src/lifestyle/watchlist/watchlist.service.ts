import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosError } from "axios";
import type {
  TmdbMediaItem,
  TmdbPaginatedResponse,
  TrendingItem,
  PaginatedMediaItems,
} from "./interfaces/watchlist.interface";
import type { SearchWatchlistDto } from "./dto/search-watchlist.dto";

@Injectable()
export class WatchlistService {
  private readonly tmdbBaseUrl = "https://api.themoviedb.org/3";
  private readonly tmdbImageBase = "https://image.tmdb.org/t/p/w400";
  private readonly logger = new Logger(WatchlistService.name);

  constructor(private readonly configService: ConfigService) {}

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
          page: dto.page ?? 1,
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
    const { poster_path, backdrop_path, ...rest } = item;
    return {
      ...rest,
      poster_url: this.buildImageUrl(poster_path),
      backdrop_url: this.buildImageUrl(backdrop_path),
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
