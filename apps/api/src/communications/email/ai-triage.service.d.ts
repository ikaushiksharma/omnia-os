export interface TriageInput {
    messageId: string;
    subject: string;
    fromEmail: string;
    snippet: string;
}
export interface TriageResult {
    messageId: string;
    urgency: "urgent" | "normal" | "low";
    aiCategory: string;
    aiReason: string;
}
export declare class AiTriageService {
    private readonly logger;
    triage(emails: TriageInput[]): Promise<TriageResult[]>;
}
//# sourceMappingURL=ai-triage.service.d.ts.map