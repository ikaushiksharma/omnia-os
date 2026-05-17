var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsEnum, IsNotEmpty, IsNumberString, IsOptional, IsString } from "class-validator";
export var MediaType;
(function (MediaType) {
    MediaType["MOVIE"] = "movie";
    MediaType["TV"] = "tv";
})(MediaType || (MediaType = {}));
export class SearchWatchlistDto {
    media_type;
    page = "1";
}
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], SearchWatchlistDto.prototype, "query", void 0);
__decorate([
    IsOptional(),
    IsEnum(MediaType),
    __metadata("design:type", String)
], SearchWatchlistDto.prototype, "media_type", void 0);
__decorate([
    IsOptional(),
    IsNumberString(),
    __metadata("design:type", String)
], SearchWatchlistDto.prototype, "page", void 0);
//# sourceMappingURL=search-watchlist.dto.js.map