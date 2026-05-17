var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EmailService_1;
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { GmailService } from "./gmail.service";
import { AiTriageService } from "./ai-triage.service";
let EmailService = EmailService_1 = class EmailService {
    prisma;
    gmail;
    aiTriage;
    logger = new Logger(EmailService_1.name);
    constructor(prisma, gmail, aiTriage) {
        this.prisma = prisma;
        this.gmail = gmail;
        this.aiTriage = aiTriage;
    }
    async syncInbox(userId, maxResults = 50) {
        this.logger.log(`Syncing inbox for user ${userId}`);
        const listRes = await this.gmail.listMessages(userId, maxResults);
        const messages = listRes.messages ?? [];
        if (messages.length === 0)
            return { synced: 0 };
        const fetched = await Promise.all(messages.filter((m) => m.id).map((m) => this.gmail.getMessage(userId, m.id)));
        for (const msg of fetched) {
            if (!msg.id || !msg.threadId)
                continue;
            const headers = msg.payload?.headers ?? [];
            const from = this.gmail.parseFrom(this.gmail.parseHeader(headers, "From"));
            await this.prisma.emailCache.upsert({
                where: { messageId: msg.id },
                update: {
                    isRead: !(msg.labelIds?.includes("UNREAD") ?? false),
                    isStarred: msg.labelIds?.includes("STARRED") ?? false,
                    labels: msg.labelIds ?? [],
                },
                create: {
                    userId,
                    threadId: msg.threadId,
                    messageId: msg.id,
                    subject: this.gmail.parseHeader(headers, "Subject") || "(no subject)",
                    fromEmail: from.email,
                    fromName: from.name,
                    toEmail: this.gmail.parseHeader(headers, "To") || null,
                    snippet: msg.snippet ?? "",
                    date: new Date(Number(msg.internalDate)),
                    isRead: !(msg.labelIds?.includes("UNREAD") ?? false),
                    isStarred: msg.labelIds?.includes("STARRED") ?? false,
                    labels: msg.labelIds ?? [],
                },
            });
        }
        return { synced: fetched.length };
    }
    async listEmails(userId, page = 1, pageSize = 20, urgency) {
        const where = {
            userId,
            ...(urgency ? { urgency } : {}),
        };
        const [total, items] = await Promise.all([
            this.prisma.emailCache.count({ where }),
            this.prisma.emailCache.findMany({
                where,
                orderBy: { date: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
                select: {
                    id: true,
                    messageId: true,
                    threadId: true,
                    subject: true,
                    fromEmail: true,
                    fromName: true,
                    snippet: true,
                    date: true,
                    isRead: true,
                    isStarred: true,
                    labels: true,
                    urgency: true,
                    aiCategory: true,
                    aiReason: true,
                },
            }),
        ]);
        return { total, page, pageSize, items };
    }
    async getMessageBody(userId, messageId) {
        const msg = await this.gmail.getMessage(userId, messageId);
        const headers = msg.payload?.headers ?? [];
        return {
            messageId: msg.id,
            threadId: msg.threadId,
            subject: this.gmail.parseHeader(headers, "Subject"),
            from: this.gmail.parseHeader(headers, "From"),
            to: this.gmail.parseHeader(headers, "To"),
            date: msg.internalDate ? new Date(Number(msg.internalDate)) : null,
            body: this.gmail.decodeBody(msg),
            labelIds: msg.labelIds ?? [],
        };
    }
    async getThread(userId, threadId) {
        const thread = await this.gmail.getThread(userId, threadId);
        return {
            threadId: thread.id,
            historyId: thread.historyId,
            messages: thread.messages?.map((m) => {
                const headers = m.payload?.headers ?? [];
                return {
                    messageId: m.id,
                    subject: this.gmail.parseHeader(headers, "Subject"),
                    from: this.gmail.parseHeader(headers, "From"),
                    to: this.gmail.parseHeader(headers, "To"),
                    date: m.internalDate ? new Date(Number(m.internalDate)) : null,
                    snippet: m.snippet,
                    labelIds: m.labelIds ?? [],
                    body: this.gmail.decodeBody(m),
                };
            }),
        };
    }
    async sendEmail(userId, dto) {
        const raw = this.buildRaw(dto);
        return this.gmail.sendMessage(userId, raw, dto.threadId);
    }
    async triageInbox(userId) {
        const untriaged = await this.prisma.emailCache.findMany({
            where: { userId, urgency: null },
            orderBy: { date: "desc" },
            take: 50,
            select: { messageId: true, subject: true, fromEmail: true, snippet: true },
        });
        if (untriaged.length === 0)
            return { triaged: 0 };
        const results = await this.aiTriage.triage(untriaged);
        await Promise.all(results.map((r) => this.prisma.emailCache.update({
            where: { messageId: r.messageId },
            data: {
                urgency: r.urgency,
                aiCategory: r.aiCategory,
                aiReason: r.aiReason,
            },
        })));
        return { triaged: results.length };
    }
    async markRead(userId, messageId, isRead) {
        await this.gmail.modifyMessage(userId, messageId, isRead ? [] : ["UNREAD"], isRead ? ["UNREAD"] : []);
        await this.prisma.emailCache.updateMany({
            where: { messageId, userId },
            data: { isRead },
        });
        return { isRead, messageId };
    }
    async toggleStar(userId, messageId, starred) {
        await this.gmail.modifyMessage(userId, messageId, starred ? ["STARRED"] : [], starred ? [] : ["STARRED"]);
        this.prisma.emailCache.updateMany({
            where: { messageId, userId },
            data: { isStarred: starred },
        });
        return { starred, messageId };
    }
    buildRaw(dto) {
        const lines = [];
        lines.push(`To: ${dto.to}`);
        lines.push(`Subject: ${dto.subject}`);
        lines.push("MIME-Version: 1.0");
        lines.push("Content-Type: text/html; charset=utf-8");
        if (dto.inReplyTo) {
            lines.push(`In-Reply-To: ${dto.inReplyTo}`);
            lines.push(`References: ${dto.inReplyTo}`);
        }
        lines.push("");
        lines.push(dto.body);
        return Buffer.from(lines.join("\r\n")).toString("base64url");
    }
};
EmailService = EmailService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        GmailService,
        AiTriageService])
], EmailService);
export { EmailService };
//# sourceMappingURL=email.service.js.map