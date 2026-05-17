var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Query, } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { WatchlistService } from "./watchlist.service";
import { SearchWatchlistDto } from "./dto/search-watchlist.dto";
import { AddToWatchlistDto } from "./dto/add-to-watchlist.dto";
import { WatchlistItemResponseDto } from "./dto/watchlist-item-response.dto";
import { MediaItemResponseDto, PaginatedMediaItemsResponseDto, } from "./dto/media-item-response.dto";
let WatchlistController = class WatchlistController {
    watchlistService;
    constructor(watchlistService) {
        this.watchlistService = watchlistService;
    }
    async getWatchlist() {
        const items = await this.watchlistService.getWatchlist();
        return plainToInstance(WatchlistItemResponseDto, items, { excludeExtraneousValues: true });
    }
    async addToWatchlist(dto) {
        const item = await this.watchlistService.addToWatchlist(dto);
        return plainToInstance(WatchlistItemResponseDto, item, { excludeExtraneousValues: true });
    }
    removeFromWatchlist(tmdbId, mediaType) {
        return this.watchlistService.removeFromWatchlist(tmdbId, mediaType);
    }
    async getTrending() {
        const items = await this.watchlistService.getTrending();
        return plainToInstance(MediaItemResponseDto, items, { excludeExtraneousValues: true });
    }
    async search(query) {
        const result = await this.watchlistService.search(query);
        return plainToInstance(PaginatedMediaItemsResponseDto, result, {
            excludeExtraneousValues: true,
        });
    }
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WatchlistController.prototype, "getWatchlist", null);
__decorate([
    Post(),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [AddToWatchlistDto]),
    __metadata("design:returntype", Promise)
], WatchlistController.prototype, "addToWatchlist", null);
__decorate([
    Delete(":tmdbId/:mediaType"),
    HttpCode(HttpStatus.NO_CONTENT),
    __param(0, Param("tmdbId", ParseIntPipe)),
    __param(1, Param("mediaType")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, String]),
    __metadata("design:returntype", Promise)
], WatchlistController.prototype, "removeFromWatchlist", null);
__decorate([
    Get("trending"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WatchlistController.prototype, "getTrending", null);
__decorate([
    Get("search"),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SearchWatchlistDto]),
    __metadata("design:returntype", Promise)
], WatchlistController.prototype, "search", null);
WatchlistController = __decorate([
    Controller("lifestyle/watchlist"),
    __metadata("design:paramtypes", [WatchlistService])
], WatchlistController);
export { WatchlistController };
//# sourceMappingURL=watchlist.controller.js.map