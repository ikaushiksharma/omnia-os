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
import { Body, Controller, Get, Post } from "@nestjs/common";
import { Session } from "@thallesp/nestjs-better-auth";
import { ProjectsService } from "./projects.service";
import { CreateQuickTaskDto } from "./dto/task.dto";
let TodoController = class TodoController {
    projectsService;
    constructor(projectsService) {
        this.projectsService = projectsService;
    }
    getMyDay(session) {
        return this.projectsService.getMyDayTasks(session.user.id);
    }
    getMyDaySuggestions(session) {
        return this.projectsService.getMyDaySuggestions(session.user.id);
    }
    getEisenhowerTasks(session) {
        return this.projectsService.getEisenhowerTasks(session.user.id);
    }
    createQuickTask(session, dto) {
        return this.projectsService.createQuickTask(session.user.id, dto);
    }
    getInboxTasks(session) {
        return this.projectsService.getInboxTasks(session.user.id);
    }
    getCompletedTasks(session) {
        return this.projectsService.getRecentlyCompletedTasks(session.user.id);
    }
};
__decorate([
    Get("my-day"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TodoController.prototype, "getMyDay", null);
__decorate([
    Get("my-day/suggestions"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TodoController.prototype, "getMyDaySuggestions", null);
__decorate([
    Get("matrix"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TodoController.prototype, "getEisenhowerTasks", null);
__decorate([
    Post("tasks"),
    __param(0, Session()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateQuickTaskDto]),
    __metadata("design:returntype", void 0)
], TodoController.prototype, "createQuickTask", null);
__decorate([
    Get("tasks"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TodoController.prototype, "getInboxTasks", null);
__decorate([
    Get("completed"),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TodoController.prototype, "getCompletedTasks", null);
TodoController = __decorate([
    Controller("productivity/todo"),
    __metadata("design:paramtypes", [ProjectsService])
], TodoController);
export { TodoController };
//# sourceMappingURL=todo.controller.js.map