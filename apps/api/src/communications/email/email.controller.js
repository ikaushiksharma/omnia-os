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
import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Session } from "@thallesp/nestjs-better-auth";
import { EmailService } from "./email.service";
import { MarkReadDto, SendEmailDto, ToggleStarDto } from "./dto/email.dto";
let EmailController = class EmailController {
    emailService;
    constructor(emailService) {
        this.emailService = emailService;
    }
    list(session, page = "1", pageSize = "20", urgency) {
        return this.emailService.listEmails(session.user.id, Number(page), Number(pageSize), urgency);
    }
    sync(session) {
        return this.emailService.syncInbox(session.user.id);
    }
    triage(session) {
        return this.emailService.triageInbox(session.user.id);
    }
    send(session, dto) {
        return this.emailService.sendEmail(session.user.id, dto);
    }
    getThread(session, threadId) {
        return this.emailService.getThread(session.user.id, threadId);
    }
    getMessage(session, messageId) {
        return this.emailService.getMessageBody(session.user.id, messageId);
    }
    markRead(session, messageId, dto) {
        return this.emailService.markRead(session.user.id, messageId, dto.isRead);
    }
    toggleStar(session, messageId, dto) {
        return this.emailService.toggleStar(session.user.id, messageId, dto.starred);
    }
};
__decorate([
    Get(),
    __param(0, Session()),
    __param(1, Query("page")),
    __param(2, Query("pageSize")),
    __param(3, Query("urgency")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "list", null);
__decorate([
    Post("sync"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "sync", null);
__decorate([
    Post("triage"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "triage", null);
__decorate([
    Post("send"),
    __param(0, Session()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, SendEmailDto]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "send", null);
__decorate([
    Get("thread/:threadId"),
    __param(0, Session()),
    __param(1, Param("threadId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "getThread", null);
__decorate([
    Get(":messageId"),
    __param(0, Session()),
    __param(1, Param("messageId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "getMessage", null);
__decorate([
    Patch(":messageId/read"),
    __param(0, Session()),
    __param(1, Param("messageId")),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, MarkReadDto]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "markRead", null);
__decorate([
    Patch(":messageId/star"),
    __param(0, Session()),
    __param(1, Param("messageId")),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, ToggleStarDto]),
    __metadata("design:returntype", void 0)
], EmailController.prototype, "toggleStar", null);
EmailController = __decorate([
    Controller("communications/emails"),
    __metadata("design:paramtypes", [EmailService])
], EmailController);
export { EmailController };
//# sourceMappingURL=email.controller.js.map