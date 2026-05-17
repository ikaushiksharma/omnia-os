var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var WatchlistService_1;
import { ConflictException, Injectable, InternalServerErrorException, Logger, NotFoundException, } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { PrismaService } from "../../prisma/prisma.service";
let WatchlistService = WatchlistService_1 = class WatchlistService {
    configService;
    prisma;
    tmdbBaseUrl = "https://api.themoviedb.org/3";
    tmdbImageBase = "https://image.tmdb.org/t/p/w400";
    logger = new Logger(WatchlistService_1.name);
    constructor(configService, prisma) {
        this.configService = configService;
        this.prisma = prisma;
    }
    async getTrending() {
        const token = this.configService.getOrThrow("TMDB_API_TOKEN");
        this.logger.log("Fetching trending items from TMDB");
        try {
            const response = await axios.get(`${this.tmdbBaseUrl}/trending/all/week`, {
                params: { language: "en-US" },
                headers: this.buildHeaders(token),
            });
            const items = response.data.results.map((item) => this.mapMediaItem(item));
            this.logger.log(`Fetched ${items.length} trending items`);
            return items;
        }
        catch (err) {
            this.handleTmdbError(err, "trending");
        }
    }
    async search(dto) {
        const token = this.configService.getOrThrow("TMDB_API_TOKEN");
        this.logger.log(`Searching TMDB for "${dto.query}" (media_type: ${dto.media_type ?? "all"})`);
        try {
            const response = await axios.get(`${this.tmdbBaseUrl}/search/multi`, {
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
            }
            else {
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
        }
        catch (err) {
            this.handleTmdbError(err, "search");
        }
    }
    async getWatchlist() {
        this.logger.log("Fetching watchlist from database");
        return this.prisma.watchlistItem.findMany({ orderBy: { createdAt: "desc" } });
    }
    async addToWatchlist(dto) {
        this.logger.log(`Adding tmdbId=${dto.tmdbId} (${dto.mediaType}) to watchlist`);
        const existing = await this.prisma.watchlistItem.findUnique({
            where: { tmdbId_mediaType: { tmdbId: dto.tmdbId, mediaType: dto.mediaType } },
        });
        if (existing) {
            throw new ConflictException(`"${dto.title}" is already in your watchlist`);
        }
        return this.prisma.watchlistItem.create({
            data: {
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
    async removeFromWatchlist(tmdbId, mediaType) {
        this.logger.log(`Removing tmdbId=${tmdbId} (${mediaType}) from watchlist`);
        const existing = await this.prisma.watchlistItem.findUnique({
            where: { tmdbId_mediaType: { tmdbId, mediaType } },
        });
        if (!existing) {
            throw new NotFoundException("Item not found in watchlist");
        }
        await this.prisma.watchlistItem.delete({
            where: { tmdbId_mediaType: { tmdbId, mediaType } },
        });
    }
    buildHeaders(token) {
        return {
            accept: "application/json",
            Authorization: `Bearer ${token}`,
        };
    }
    buildImageUrl(path) {
        return path ? `${this.tmdbImageBase}${path}` : null;
    }
    mapMediaItem(item) {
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
    handleTmdbError(err, context) {
        const axiosErr = err;
        const status = axiosErr.response?.status;
        this.logger.error(`TMDB ${context} request failed${status ? ` with status ${status}` : ""}`, axiosErr.stack);
        throw new InternalServerErrorException(`Failed to fetch ${context} content from TMDB`);
    }
};
WatchlistService = WatchlistService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService,
        PrismaService])
], WatchlistService);
export { WatchlistService };
//# sourceMappingURL=watchlist.service.js.map