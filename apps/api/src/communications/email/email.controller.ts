import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Session } from "@thallesp/nestjs-better-auth";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { EmailService } from "./email.service";
import { MarkReadDto, SendEmailDto, ToggleStarDto } from "./dto/email.dto";

@Controller("communications/emails")
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Get()
  list(
    @Session() session: UserSession,
    @Query("page") page = "1",
    @Query("pageSize") pageSize = "20",
    @Query("urgency") urgency?: string,
  ) {
    return this.emailService.listEmails(session.user.id, Number(page), Number(pageSize), urgency);
  }

  @Post("sync")
  sync(@Session() session: UserSession) {
    return this.emailService.syncInbox(session.user.id);
  }

  @Post("triage")
  triage(@Session() session: UserSession) {
    return this.emailService.triageInbox(session.user.id);
  }

  @Post("send")
  send(@Session() session: UserSession, @Body() dto: SendEmailDto) {
    return this.emailService.sendEmail(session.user.id, dto);
  }

  @Get("thread/:threadId")
  getThread(@Session() session: UserSession, @Param("threadId") threadId: string) {
    return this.emailService.getThread(session.user.id, threadId);
  }

  @Get(":messageId")
  getMessage(@Session() session: UserSession, @Param("messageId") messageId: string) {
    return this.emailService.getMessageBody(session.user.id, messageId);
  }

  @Patch(":messageId/read")
  markRead(
    @Session() session: UserSession,
    @Param("messageId") messageId: string,
    @Body() dto: MarkReadDto,
  ) {
    return this.emailService.markRead(session.user.id, messageId, dto.isRead);
  }

  @Patch(":messageId/star")
  toggleStar(
    @Session() session: UserSession,
    @Param("messageId") messageId: string,
    @Body() dto: ToggleStarDto,
  ) {
    return this.emailService.toggleStar(session.user.id, messageId, dto.starred);
  }
}
