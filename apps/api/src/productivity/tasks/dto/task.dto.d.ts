export declare class RecurrenceRuleDto {
    type: "daily" | "weekly" | "monthly";
    interval: number;
    daysOfWeek?: number[];
    dayOfMonth?: number;
}
export declare class CreateQuickTaskDto {
    title: string;
    dueDate?: string;
    isUrgent?: boolean;
    isImportant?: boolean;
}
export declare class CreateColumnDto {
    name: string;
    color?: string;
}
export declare class UpdateColumnDto {
    name?: string;
    color?: string;
}
export declare class ReorderColumnsDto {
    columnIds: string[];
}
export declare class CreateTaskDto {
    columnId: string;
    title: string;
    description?: string;
    priority?: string;
    dueDate?: string;
    labels?: string[];
    notes?: string;
    isUrgent?: boolean;
    isImportant?: boolean;
    isRecurring?: boolean;
    recurrenceRule?: RecurrenceRuleDto;
}
export declare class UpdateTaskDto {
    title?: string;
    description?: string;
    priority?: string;
    dueDate?: string | null;
    labels?: string[];
    notes?: string | null;
    isUrgent?: boolean;
    isImportant?: boolean;
    myDayDate?: string | null;
    completedAt?: string | null;
    isRecurring?: boolean;
    recurrenceRule?: RecurrenceRuleDto | null;
}
export declare class MoveTaskDto {
    columnId: string;
    position: number;
}
//# sourceMappingURL=task.dto.d.ts.map