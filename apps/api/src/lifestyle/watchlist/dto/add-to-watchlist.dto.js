var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsArray, IsBoolean, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, } from "class-validator";
import { MediaType } from "./search-watchlist.dto";
export class AddToWatchlistDto {
    posterUrl;
    backdropUrl;
    releaseDate;
}
__decorate([
    IsInt(),
    __metadata("design:type", Number)
], AddToWatchlistDto.prototype, "tmdbId", void 0);
__decorate([
    IsEnum(MediaType),
    __metadata("design:type", String)
], AddToWatchlistDto.prototype, "mediaType", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], AddToWatchlistDto.prototype, "title", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], AddToWatchlistDto.prototype, "overview", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", Object)
], AddToWatchlistDto.prototype, "posterUrl", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", Object)
], AddToWatchlistDto.prototype, "backdropUrl", void 0);
__decorate([
    IsNumber(),
    __metadata("design:type", Number)
], AddToWatchlistDto.prototype, "voteAverage", void 0);
__decorate([
    IsInt(),
    __metadata("design:type", Number)
], AddToWatchlistDto.prototype, "voteCount", void 0);
__decorate([
    IsNumber(),
    __metadata("design:type", Number)
], AddToWatchlistDto.prototype, "popularity", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", Object)
], AddToWatchlistDto.prototype, "releaseDate", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], AddToWatchlistDto.prototype, "originalLanguage", void 0);
__decorate([
    IsBoolean(),
    __metadata("design:type", Boolean)
], AddToWatchlistDto.prototype, "adult", void 0);
__decorate([
    IsArray(),
    IsInt({ each: true }),
    __metadata("design:type", Array)
], AddToWatchlistDto.prototype, "genreIds", void 0);
//# sourceMappingURL=add-to-watchlist.dto.js.map