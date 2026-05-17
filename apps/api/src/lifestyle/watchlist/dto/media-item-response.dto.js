var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Expose, Type } from "class-transformer";
export class MediaItemResponseDto {
}
__decorate([
    Expose(),
    __metadata("design:type", Number)
], MediaItemResponseDto.prototype, "id", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], MediaItemResponseDto.prototype, "title", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], MediaItemResponseDto.prototype, "overview", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], MediaItemResponseDto.prototype, "mediaType", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Boolean)
], MediaItemResponseDto.prototype, "adult", void 0);
__decorate([
    Expose(),
    __metadata("design:type", String)
], MediaItemResponseDto.prototype, "originalLanguage", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Array)
], MediaItemResponseDto.prototype, "genreIds", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], MediaItemResponseDto.prototype, "popularity", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Object)
], MediaItemResponseDto.prototype, "releaseDate", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], MediaItemResponseDto.prototype, "voteAverage", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], MediaItemResponseDto.prototype, "voteCount", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Object)
], MediaItemResponseDto.prototype, "posterUrl", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Object)
], MediaItemResponseDto.prototype, "backdropUrl", void 0);
export class PaginatedMediaItemsResponseDto {
}
__decorate([
    Expose(),
    __metadata("design:type", Number)
], PaginatedMediaItemsResponseDto.prototype, "page", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], PaginatedMediaItemsResponseDto.prototype, "total_pages", void 0);
__decorate([
    Expose(),
    __metadata("design:type", Number)
], PaginatedMediaItemsResponseDto.prototype, "total_results", void 0);
__decorate([
    Expose(),
    Type(() => MediaItemResponseDto),
    __metadata("design:type", Array)
], PaginatedMediaItemsResponseDto.prototype, "results", void 0);
//# sourceMappingURL=media-item-response.dto.js.map