import { PrismaService } from "../../prisma/prisma.service";
import { GmailService } from "./gmail.service";
import { AiTriageService } from "./ai-triage.service";
import type { SendEmailDto } from "./dto/email.dto";
export declare class EmailService {
    private readonly prisma;
    private readonly gmail;
    private readonly aiTriage;
    private readonly logger;
    constructor(prisma: PrismaService, gmail: GmailService, aiTriage: AiTriageService);
    syncInbox(userId: string, maxResults?: number): Promise<{
        synced: number;
    }>;
    listEmails(userId: string, page?: number, pageSize?: number, urgency?: string): Promise<{
        total: number;
        page: number;
        pageSize: number;
        items: {
            id: string;
            threadId: string;
            messageId: string;
            subject: string;
            fromEmail: string;
            fromName: string | null;
            snippet: string;
            date: Date;
            isRead: boolean;
            isStarred: boolean;
            labels: string[];
            urgency: string | null;
            aiCategory: string | null;
            aiReason: string | null;
        }[];
    }>;
    getMessageBody(userId: string, messageId: string): Promise<{
        messageId: string | null | undefined;
        threadId: string | null | undefined;
        subject: string;
        from: string;
        to: string;
        date: Date | null;
        body: string;
        labelIds: string[];
    }>;
    getThread(userId: string, threadId: string): Promise<{
        threadId: string | null | undefined;
        historyId: string | null | undefined;
        messages: {
            messageId: string | null | undefined;
            subject: string;
            from: string;
            to: string;
            date: Date | null;
            snippet: string | null | undefined;
            labelIds: string[];
            body: string;
        }[] | undefined;
    }>;
    sendEmail(userId: string, dto: SendEmailDto): Promise<import("googleapis").gmail_v1.Schema$Message>;
    triageInbox(userId: string): Promise<{
        triaged: number;
    }>;
    markRead(userId: string, messageId: string, isRead: boolean): Promise<{
        isRead: boolean;
        messageId: string;
    }>;
    toggleStar(userId: string, messageId: string, starred: boolean): Promise<{
        starred: boolean;
        messageId: string;
    }>;
    private buildRaw;
}
//# sourceMappingURL=email.service.d.ts.map