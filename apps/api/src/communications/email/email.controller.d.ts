import { type UserSession } from "@thallesp/nestjs-better-auth";
import { EmailService } from "./email.service";
import { MarkReadDto, SendEmailDto, ToggleStarDto } from "./dto/email.dto";
export declare class EmailController {
    private readonly emailService;
    constructor(emailService: EmailService);
    list(session: UserSession, page?: string, pageSize?: string, urgency?: string): Promise<{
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
    sync(session: UserSession): Promise<{
        synced: number;
    }>;
    triage(session: UserSession): Promise<{
        triaged: number;
    }>;
    send(session: UserSession, dto: SendEmailDto): Promise<import("googleapis").gmail_v1.Schema$Message>;
    getThread(session: UserSession, threadId: string): Promise<{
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
    getMessage(session: UserSession, messageId: string): Promise<{
        messageId: string | null | undefined;
        threadId: string | null | undefined;
        subject: string;
        from: string;
        to: string;
        date: Date | null;
        body: string;
        labelIds: string[];
    }>;
    markRead(session: UserSession, messageId: string, dto: MarkReadDto): Promise<{
        isRead: boolean;
        messageId: string;
    }>;
    toggleStar(session: UserSession, messageId: string, dto: ToggleStarDto): Promise<{
        starred: boolean;
        messageId: string;
    }>;
}
//# sourceMappingURL=email.controller.d.ts.map