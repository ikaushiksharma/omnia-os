import { Module } from "@nestjs/common";
import { EmailController } from "./email.controller";
import { EmailService } from "./email.service";
import { GmailService } from "./gmail.service";
import { AiTriageService } from "./ai-triage.service";
import { PrismaService } from "../../common/prisma/prisma.service";

@Module({
  controllers: [EmailController],
  providers: [EmailService, GmailService, AiTriageService, PrismaService],
})
export class EmailModule {}
