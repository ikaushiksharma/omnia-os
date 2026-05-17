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
import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { Session } from "@thallesp/nestjs-better-auth";
import { ProjectsService } from "./projects.service";
import { CreateProjectDto, UpdateProjectDto } from "./dto/project.dto";
import { CreateColumnDto, UpdateColumnDto, ReorderColumnsDto, CreateTaskDto, UpdateTaskDto, MoveTaskDto, } from "./dto/task.dto";
let ProjectsController = class ProjectsController {
    projectsService;
    constructor(projectsService) {
        this.projectsService = projectsService;
    }
    listProjects(session) {
        return this.projectsService.findAllProjects(session.user.id);
    }
    createProject(session, dto) {
        return this.projectsService.createProject(session.user.id, dto);
    }
    getProject(session, projectId) {
        return this.projectsService.findProject(session.user.id, projectId);
    }
    updateProject(session, projectId, dto) {
        return this.projectsService.updateProject(session.user.id, projectId, dto);
    }
    removeProject(session, projectId) {
        return this.projectsService.removeProject(session.user.id, projectId);
    }
    createColumn(session, projectId, dto) {
        return this.projectsService.createColumn(session.user.id, projectId, dto);
    }
    reorderColumns(session, projectId, dto) {
        return this.projectsService.reorderColumns(session.user.id, projectId, dto);
    }
    updateColumn(session, projectId, columnId, dto) {
        return this.projectsService.updateColumn(session.user.id, projectId, columnId, dto);
    }
    removeColumn(session, projectId, columnId) {
        return this.projectsService.removeColumn(session.user.id, projectId, columnId);
    }
    createTask(session, projectId, dto) {
        return this.projectsService.createTask(session.user.id, projectId, dto);
    }
    moveTask(session, projectId, taskId, dto) {
        return this.projectsService.moveTask(session.user.id, projectId, taskId, dto);
    }
    updateTask(session, projectId, taskId, dto) {
        return this.projectsService.updateTask(session.user.id, projectId, taskId, dto);
    }
    removeTask(session, projectId, taskId) {
        return this.projectsService.removeTask(session.user.id, projectId, taskId);
    }
};
__decorate([
    Get(),
    __param(0, Session()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "listProjects", null);
__decorate([
    Post(),
    __param(0, Session()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateProjectDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "createProject", null);
__decorate([
    Get(":projectId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "getProject", null);
__decorate([
    Patch(":projectId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, UpdateProjectDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "updateProject", null);
__decorate([
    Delete(":projectId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "removeProject", null);
__decorate([
    Post(":projectId/columns"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, CreateColumnDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "createColumn", null);
__decorate([
    Post(":projectId/columns/reorder"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, ReorderColumnsDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "reorderColumns", null);
__decorate([
    Patch(":projectId/columns/:columnId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Param("columnId")),
    __param(3, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, UpdateColumnDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "updateColumn", null);
__decorate([
    Delete(":projectId/columns/:columnId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Param("columnId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "removeColumn", null);
__decorate([
    Post(":projectId/tasks"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, CreateTaskDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "createTask", null);
__decorate([
    Patch(":projectId/tasks/:taskId/move"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Param("taskId")),
    __param(3, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, MoveTaskDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "moveTask", null);
__decorate([
    Patch(":projectId/tasks/:taskId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Param("taskId")),
    __param(3, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, UpdateTaskDto]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "updateTask", null);
__decorate([
    Delete(":projectId/tasks/:taskId"),
    __param(0, Session()),
    __param(1, Param("projectId")),
    __param(2, Param("taskId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "removeTask", null);
ProjectsController = __decorate([
    Controller("productivity/projects"),
    __metadata("design:paramtypes", [ProjectsService])
], ProjectsController);
export { ProjectsController };
//# sourceMappingURL=projects.controller.js.map