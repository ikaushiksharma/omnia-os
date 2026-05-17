var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Expose } from "class-transformer";
import { MediaType } from "./search-watchlist.dto";
export class WatchlistItemResponseDto {
}
__decorate([
    Expose(),
    __metadata("design:type", Number)
], WatchlistItemResponseDto.prototype, "id", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], WatchlistItemResponseDto.prototype, "tmdbId", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], WatchlistItemResponseDto.prototype, "mediaType", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], WatchlistItemResponseDto.prototype, "title", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], WatchlistItemResponseDto.prototype, "overview", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Object)
], WatchlistItemResponseDto.prototype, "posterUrl", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Object)
], WatchlistItemResponseDto.prototype, "backdropUrl", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], WatchlistItemResponseDto.prototype, "voteAverage", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], WatchlistItemResponseDto.prototype, "voteCount", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], WatchlistItemResponseDto.prototype, "popularity", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Object)
], WatchlistItemResponseDto.prototype, "releaseDate", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], WatchlistItemResponseDto.prototype, "originalLanguage", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Boolean)
], WatchlistItemResponseDto.prototype, "adult", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Array)
], WatchlistItemResponseDto.prototype, "genreIds", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Date)
], WatchlistItemResponseDto.prototype, "createdAt", void 0);
//# sourceMappingURL=watchlist-item-response.dto.js.map