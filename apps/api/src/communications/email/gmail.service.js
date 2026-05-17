var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var GmailService_1;
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { google } from "googleapis";
import { PrismaService } from "../../prisma/prisma.service";
let GmailService = GmailService_1 = class GmailService {
    prisma;
    logger = new Logger(GmailService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getAuth(userId) {
        const account = await this.prisma.account.findFirst({
            where: { userId, providerId: "google" },
        });
        if (!account?.accessToken) {
            throw new NotFoundException("Google account not linked. Sign in with Google to enable email.");
        }
        const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
        oauth2Client.setCredentials({
            access_token: account.accessToken,
            refresh_token: account.refreshToken ?? undefined,
        });
        oauth2Client.on("tokens", async (tokens) => {
            if (tokens.access_token) {
                await this.prisma.account.updateMany({
                    where: { userId, providerId: "google" },
                    data: {
                        accessToken: tokens.access_token,
                        accessTokenExpiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
                    },
                });
            }
        });
        return oauth2Client;
    }
    async listMessages(userId, maxResults = 50, pageToken) {
        const auth = await this.getAuth(userId);
        const gmail = google.gmail({ version: "v1", auth });
        const res = await gmail.users.messages.list({
            userId: "me",
            q: "in:inbox",
            maxResults,
            pageToken,
        });
        return res.data;
    }
    async getMessage(userId, messageId) {
        const auth = await this.getAuth(userId);
        const gmail = google.gmail({ version: "v1", auth });
        const res = await gmail.users.messages.get({
            userId: "me",
            id: messageId,
            format: "full",
        });
        return res.data;
    }
    async getThread(userId, threadId) {
        const auth = await this.getAuth(userId);
        const gmail = google.gmail({ version: "v1", auth });
        const res = await gmail.users.threads.get({
            userId: "me",
            id: threadId,
            format: "full",
        });
        return res.data;
    }
    async sendMessage(userId, raw, threadId) {
        const auth = await this.getAuth(userId);
        const gmail = google.gmail({ version: "v1", auth });
        const res = await gmail.users.messages.send({
            userId: "me",
            requestBody: { raw, ...(threadId ? { threadId } : {}) },
        });
        return res.data;
    }
    async modifyMessage(userId, messageId, addLabels, removeLabels) {
        const auth = await this.getAuth(userId);
        const gmail = google.gmail({ version: "v1", auth });
        const res = await gmail.users.messages.modify({
            userId: "me",
            id: messageId,
            requestBody: { addLabelIds: addLabels, removeLabelIds: removeLabels },
        });
        return res.data;
    }
    parseHeader(headers, name) {
        return headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";
    }
    decodeBody(message) {
        const parts = message.payload?.parts ?? [];
        const findBody = (parts, mime) => {
            for (const part of parts) {
                if (part.mimeType === mime && part.body?.data) {
                    return Buffer.from(part.body.data, "base64url").toString("utf-8");
                }
                if (part.parts) {
                    const found = findBody(part.parts, mime);
                    if (found)
                        return found;
                }
            }
            return null;
        };
        if (message.payload?.mimeType === "text/html" && message.payload.body?.data) {
            return Buffer.from(message.payload.body.data, "base64url").toString("utf-8");
        }
        if (message.payload?.mimeType === "text/plain" && message.payload.body?.data) {
            return Buffer.from(message.payload.body.data, "base64url").toString("utf-8");
        }
        return findBody(parts, "text/html") ?? findBody(parts, "text/plain") ?? message.snippet ?? "";
    }
    parseFrom(raw) {
        const match = raw.match(/^(?:"?(.+?)"?\s+)?<?([^>@\s]+@[^>@\s]+)>?$/);
        return {
            name: match?.[1]?.replace(/"/g, "").trim() ?? null,
            email: match?.[2]?.trim() ?? raw,
        };
    }
};
GmailService = GmailService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], GmailService);
export { GmailService };
//# sourceMappingURL=gmail.service.js.map