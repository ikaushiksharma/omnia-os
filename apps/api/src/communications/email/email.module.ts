import { Module } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { AiTriageService } from './ai-triage.service'
import { DigestService } from './digest.service'
import { EmailController } from './email.controller'
import { EmailService } from './email.service'
import { GmailService } from './gmail.service'

@Module({
  controllers: [EmailController],
  providers: [EmailService, GmailService, AiTriageService, DigestService, PrismaService],
  exports: [DigestService]
})
export class EmailModule {}
