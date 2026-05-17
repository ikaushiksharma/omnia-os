var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AiTriageService_1;
import { Injectable, Logger } from "@nestjs/common";
import { GoogleGenerativeAI } from "@google/generative-ai";
let AiTriageService = AiTriageService_1 = class AiTriageService {
    logger = new Logger(AiTriageService_1.name);
    async triage(emails) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            this.logger.warn("GEMINI_API_KEY not set — skipping AI triage");
            return emails.map((e) => ({
                messageId: e.messageId,
                urgency: "normal",
                aiCategory: "other",
                aiReason: "AI triage not configured",
            }));
        }
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const prompt = `You are an email triage assistant. Categorize each of the following emails.

For each email return a JSON array where every element has these exact fields:
- "messageId": string (copy from input)
- "urgency": "urgent" | "normal" | "low"
- "aiCategory": "work" | "personal" | "newsletter" | "notification" | "promotional" | "other"
- "aiReason": string (max 15 words explaining why)

Urgency rules:
- urgent: requires action within 24 h, time-sensitive, from a real person about an important matter
- low: newsletters, promotions, automated notifications with no required action
- normal: everything else

Emails:
${emails
            .map((e, i) => `${i + 1}. ID: ${e.messageId}\n   From: ${e.fromEmail}\n   Subject: ${e.subject}\n   Preview: ${e.snippet.slice(0, 200)}`)
            .join("\n\n")}

Return ONLY a valid JSON array. No markdown, no code fences, no extra text.`;
        try {
            const result = await model.generateContent(prompt);
            const text = result.response.text().trim();
            console.log("BEFORE PARSE", text);
            const parsed = JSON.parse(text);
            return parsed;
        }
        catch (err) {
            this.logger.error("AI triage failed, returning defaults", err);
            return emails.map((e) => ({
                messageId: e.messageId,
                urgency: "normal",
                aiCategory: "other",
                aiReason: "Triage unavailable",
            }));
        }
    }
};
AiTriageService = AiTriageService_1 = __decorate([
    Injectable()
], AiTriageService);
export { AiTriageService };
//# sourceMappingURL=ai-triage.service.js.map