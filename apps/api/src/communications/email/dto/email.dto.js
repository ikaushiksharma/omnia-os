var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsString, IsEmail, IsOptional, IsBoolean } from "class-validator";
export class SendEmailDto {
    to;
    subject;
    body;
    threadId;
    inReplyTo;
}
__decorate([
    IsEmail(),
    __metadata("design:type", String)
], SendEmailDto.prototype, "to", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], SendEmailDto.prototype, "subject", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], SendEmailDto.prototype, "body", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendEmailDto.prototype, "threadId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendEmailDto.prototype, "inReplyTo", void 0);
export class MarkReadDto {
    isRead;
}
__decorate([
    IsBoolean(),
    __metadata("design:type", Boolean)
], MarkReadDto.prototype, "isRead", void 0);
export class ToggleStarDto {
    starred;
}
__decorate([
    IsBoolean(),
    __metadata("design:type", Boolean)
], ToggleStarDto.prototype, "starred", void 0);
//# sourceMappingURL=email.dto.js.map