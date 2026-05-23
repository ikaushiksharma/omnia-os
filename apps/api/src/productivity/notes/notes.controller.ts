import { Controller, Get, Post, Body, Patch, Param, Delete } from "@nestjs/common";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { NotesService } from "./notes.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";

@Controller("productivity/notes")
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  create(@Session() session: UserSession, @Body() createNoteDto: CreateNoteDto) {
    return this.notesService.create(session.user.id, createNoteDto);
  }

  @Get()
  findAll(@Session() session: UserSession) {
    return this.notesService.findAll(session.user.id);
  }

  @Get(":id")
  findOne(@Session() session: UserSession, @Param("id") id: string) {
    return this.notesService.findOne(session.user.id, +id);
  }

  @Patch(":id")
  update(
    @Session() session: UserSession,
    @Param("id") id: string,
    @Body() updateNoteDto: UpdateNoteDto,
  ) {
    return this.notesService.update(session.user.id, +id, updateNoteDto);
  }

  @Delete(":id")
  remove(@Session() session: UserSession, @Param("id") id: string) {
    return this.notesService.remove(session.user.id, +id);
  }
}
