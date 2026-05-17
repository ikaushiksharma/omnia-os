export interface RecurrenceRule {
    type: "daily" | "weekly" | "monthly";
    interval: number;
    daysOfWeek?: number[];
    dayOfMonth?: number;
}
export declare function calculateNextOccurrence(from: Date, rule: RecurrenceRule): Date;
//# sourceMappingURL=recurrence.d.ts.map