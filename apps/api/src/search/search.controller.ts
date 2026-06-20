import { Body, Controller, Post } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { AskSearchQueryDto } from './dto/search.dto'
import { SearchService } from './search.service'

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post('ask')
  ask(@Session() session: UserSession, @Body() dto: AskSearchQueryDto) {
    return this.searchService.ask(session.user.id, dto.query, dto.category)
  }
}
