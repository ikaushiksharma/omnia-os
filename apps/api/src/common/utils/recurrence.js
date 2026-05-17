export function calculateNextOccurrence(from, rule) {
    const next = new Date(from);
    switch (rule.type) {
        case "daily": {
            next.setDate(next.getDate() + rule.interval);
            break;
        }
        case "weekly": {
            const days = rule.daysOfWeek?.length
                ? [...rule.daysOfWeek].sort((a, b) => a - b)
                : [from.getDay()];
            const minDaysAhead = Math.max(1, (rule.interval - 1) * 7 + 1);
            const candidate = new Date(from);
            candidate.setDate(candidate.getDate() + minDaysAhead);
            for (let i = 0; i < 14; i++) {
                if (days.includes(candidate.getDay()))
                    return candidate;
                candidate.setDate(candidate.getDate() + 1);
            }
            next.setDate(next.getDate() + 7 * rule.interval);
            break;
        }
        case "monthly": {
            const targetDay = rule.dayOfMonth ?? from.getDate();
            next.setMonth(next.getMonth() + rule.interval);
            const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
            next.setDate(Math.min(targetDay, lastDay));
            break;
        }
    }
    return next;
}
//# sourceMappingURL=recurrence.js.map