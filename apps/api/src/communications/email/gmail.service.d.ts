import { type gmail_v1 } from "googleapis";
import { PrismaService } from "../../prisma/prisma.service";
export declare class GmailService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    getAuth(userId: string): Promise<import("google-auth-library").OAuth2Client>;
    listMessages(userId: string, maxResults?: number, pageToken?: string): Promise<gmail_v1.Schema$ListMessagesResponse>;
    getMessage(userId: string, messageId: string): Promise<gmail_v1.Schema$Message>;
    getThread(userId: string, threadId: string): Promise<gmail_v1.Schema$Thread>;
    sendMessage(userId: string, raw: string, threadId?: string): Promise<gmail_v1.Schema$Message>;
    modifyMessage(userId: string, messageId: string, addLabels: string[], removeLabels: string[]): Promise<gmail_v1.Schema$Message>;
    parseHeader(headers: gmail_v1.Schema$MessagePartHeader[], name: string): string;
    decodeBody(message: gmail_v1.Schema$Message): string;
    parseFrom(raw: string): {
        name: string | null;
        email: string;
    };
}
//# sourceMappingURL=gmail.service.d.ts.map