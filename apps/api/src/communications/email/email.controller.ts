import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UnauthorizedException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AllowAnonymous, Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { clampInt } from '../../common/utils/numbers'
import { MarkReadDto, SendEmailDto, ToggleStarDto } from './dto/email.dto'
import { EmailService } from './email.service'

@Controller('communications/emails')
export class EmailController {
  constructor(
    private readonly emailService: EmailService,
    private readonly configService: ConfigService
  ) {}

  @Get()
  list(
    @Session() session: UserSession,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
    @Query('urgency') urgency?: string
  ) {
    return this.emailService.listEmails(
      session.user.id,
      clampInt(page, 1, Number.MAX_SAFE_INTEGER, 1),
      clampInt(pageSize, 1, 100, 20),
      urgency
    )
  }

  @Post('sync')
  sync(@Session() session: UserSession) {
    return this.emailService.syncInbox(session.user.id)
  }

  // Cron calls carry no session cookie; the bearer secret below is the auth.
  @AllowAnonymous()
  @Get('cron/sync')
  async triggerSync(@Headers('authorization') auth: string) {
    const secret = this.configService.get<string>('CRON_SECRET')
    const expected = secret ? `Bearer ${secret}` : null

    if (!expected || auth !== expected) {
      throw new UnauthorizedException('Invalid cron secret')
    }

    return this.emailService.syncAllUsers()
  }

  @Post('triage')
  triage(@Session() session: UserSession) {
    return this.emailService.triageInbox(session.user.id)
  }

  @Post('send')
  send(@Session() session: UserSession, @Body() dto: SendEmailDto) {
    return this.emailService.sendEmail(session.user.id, dto)
  }

  @Get('thread/:threadId')
  getThread(@Session() session: UserSession, @Param('threadId') threadId: string) {
    return this.emailService.getThread(session.user.id, threadId)
  }

  @Get(':messageId')
  getMessage(@Session() session: UserSession, @Param('messageId') messageId: string) {
    return this.emailService.getMessageBody(session.user.id, messageId)
  }

  @Patch(':messageId/read')
  markRead(
    @Session() session: UserSession,
    @Param('messageId') messageId: string,
    @Body() dto: MarkReadDto
  ) {
    return this.emailService.markRead(session.user.id, messageId, dto.isRead)
  }

  @Patch(':messageId/star')
  toggleStar(
    @Session() session: UserSession,
    @Param('messageId') messageId: string,
    @Body() dto: ToggleStarDto
  ) {
    return this.emailService.toggleStar(session.user.id, messageId, dto.starred)
  }
}
