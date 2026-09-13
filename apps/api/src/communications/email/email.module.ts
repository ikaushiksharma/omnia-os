import { Module } from '@nestjs/common'
import { HabitsModule } from '../../lifestyle/habits/habits.module'
import { AiTriageService } from './ai-triage.service'
import { DigestService } from './digest.service'
import { EmailController } from './email.controller'
import { EmailService } from './email.service'
import { GmailService } from './gmail.service'

@Module({
  imports: [HabitsModule],
  controllers: [EmailController],
  providers: [EmailService, GmailService, AiTriageService, DigestService],
  exports: [DigestService]
})
export class EmailModule {}
