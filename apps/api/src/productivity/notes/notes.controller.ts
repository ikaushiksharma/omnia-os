import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CreateNoteDto } from './dto/create-note.dto'
import { UpdateNoteDto } from './dto/update-note.dto'
import { NotesService } from './notes.service'

@Controller('productivity/notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  create(@Session() session: UserSession, @Body() createNoteDto: CreateNoteDto) {
    return this.notesService.create(session.user.id, createNoteDto)
  }

  @Get('graph')
  getGraph(@Session() session: UserSession) {
    return this.notesService.getGraph(session.user.id)
  }

  @Get()
  findAll(@Session() session: UserSession) {
    return this.notesService.findAll(session.user.id)
  }

  @Get(':id')
  findOne(@Session() session: UserSession, @Param('id') id: string) {
    return this.notesService.findOne(session.user.id, +id)
  }

  @Patch(':id')
  update(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() updateNoteDto: UpdateNoteDto
  ) {
    return this.notesService.update(session.user.id, +id, updateNoteDto)
  }

  @Delete(':id')
  remove(@Session() session: UserSession, @Param('id') id: string) {
    return this.notesService.remove(session.user.id, +id)
  }

  @Put(':id/links')
  syncLinks(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body('targetIds') targetIds: number[]
  ) {
    return this.notesService.syncLinks(session.user.id, +id, targetIds)
  }

  @Get(':id/backlinks')
  getBacklinks(@Session() session: UserSession, @Param('id') id: string) {
    return this.notesService.getBacklinks(session.user.id, +id)
  }
}
