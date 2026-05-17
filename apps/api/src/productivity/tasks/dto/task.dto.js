var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, ValidateNested, } from "class-validator";
import { Type } from "class-transformer";
export class RecurrenceRuleDto {
    type;
    interval;
    daysOfWeek;
    dayOfMonth;
}
__decorate([
    IsIn(["daily", "weekly", "monthly"]),
    __metadata("design:type", String)
], RecurrenceRuleDto.prototype, "type", void 0);
__decorate([
    IsInt(),
    __metadata("design:type", Number)
], RecurrenceRuleDto.prototype, "interval", void 0);
__decorate([
    IsArray(),
    IsInt({ each: true }),
    IsOptional(),
    __metadata("design:type", Array)
], RecurrenceRuleDto.prototype, "daysOfWeek", void 0);
__decorate([
    IsInt(),
    IsOptional(),
    __metadata("design:type", Number)
], RecurrenceRuleDto.prototype, "dayOfMonth", void 0);
export class CreateQuickTaskDto {
    title;
    dueDate;
    isUrgent;
    isImportant;
}
__decorate([
    IsString(),
    __metadata("design:type", String)
], CreateQuickTaskDto.prototype, "title", void 0);
__decorate([
    IsDateString(),
    IsOptional(),
    __metadata("design:type", String)
], CreateQuickTaskDto.prototype, "dueDate", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], CreateQuickTaskDto.prototype, "isUrgent", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], CreateQuickTaskDto.prototype, "isImportant", void 0);
export class CreateColumnDto {
    name;
    color;
}
__decorate([
    IsString(),
    __metadata("design:type", String)
], CreateColumnDto.prototype, "name", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], CreateColumnDto.prototype, "color", void 0);
export class UpdateColumnDto {
    name;
    color;
}
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], UpdateColumnDto.prototype, "name", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], UpdateColumnDto.prototype, "color", void 0);
export class ReorderColumnsDto {
    columnIds;
}
__decorate([
    IsArray(),
    IsString({ each: true }),
    __metadata("design:type", Array)
], ReorderColumnsDto.prototype, "columnIds", void 0);
export class CreateTaskDto {
    columnId;
    title;
    description;
    priority;
    dueDate;
    labels;
    notes;
    isUrgent;
    isImportant;
    isRecurring;
    recurrenceRule;
}
__decorate([
    IsString(),
    __metadata("design:type", String)
], CreateTaskDto.prototype, "columnId", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], CreateTaskDto.prototype, "title", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], CreateTaskDto.prototype, "description", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], CreateTaskDto.prototype, "priority", void 0);
__decorate([
    IsDateString(),
    IsOptional(),
    __metadata("design:type", String)
], CreateTaskDto.prototype, "dueDate", void 0);
__decorate([
    IsArray(),
    IsString({ each: true }),
    IsOptional(),
    __metadata("design:type", Array)
], CreateTaskDto.prototype, "labels", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], CreateTaskDto.prototype, "notes", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], CreateTaskDto.prototype, "isUrgent", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], CreateTaskDto.prototype, "isImportant", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], CreateTaskDto.prototype, "isRecurring", void 0);
__decorate([
    ValidateNested(),
    Type(() => RecurrenceRuleDto),
    IsOptional(),
    __metadata("design:type", RecurrenceRuleDto)
], CreateTaskDto.prototype, "recurrenceRule", void 0);
export class UpdateTaskDto {
    title;
    description;
    priority;
    dueDate;
    labels;
    notes;
    isUrgent;
    isImportant;
    myDayDate;
    completedAt;
    isRecurring;
    recurrenceRule;
}
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], UpdateTaskDto.prototype, "title", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], UpdateTaskDto.prototype, "description", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", String)
], UpdateTaskDto.prototype, "priority", void 0);
__decorate([
    IsDateString(),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateTaskDto.prototype, "dueDate", void 0);
__decorate([
    IsArray(),
    IsString({ each: true }),
    IsOptional(),
    __metadata("design:type", Array)
], UpdateTaskDto.prototype, "labels", void 0);
__decorate([
    IsString(),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateTaskDto.prototype, "notes", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], UpdateTaskDto.prototype, "isUrgent", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], UpdateTaskDto.prototype, "isImportant", void 0);
__decorate([
    IsDateString(),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateTaskDto.prototype, "myDayDate", void 0);
__decorate([
    IsDateString(),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateTaskDto.prototype, "completedAt", void 0);
__decorate([
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], UpdateTaskDto.prototype, "isRecurring", void 0);
__decorate([
    ValidateNested(),
    Type(() => RecurrenceRuleDto),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateTaskDto.prototype, "recurrenceRule", void 0);
export class MoveTaskDto {
    columnId;
    position;
}
__decorate([
    IsString(),
    __metadata("design:type", String)
], MoveTaskDto.prototype, "columnId", void 0);
__decorate([
    IsNumber(),
    __metadata("design:type", Number)
], MoveTaskDto.prototype, "position", void 0);
//# sourceMappingURL=task.dto.js.map