import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query
} from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CreateFolderDto, ReorderFoldersDto, UpdateFolderDto } from './dto/folder.dto'
import {
  BulkNotesDto,
  CreateNoteDto,
  DailyNoteQueryDto,
  ImportNotesDto,
  ListNotesQueryDto,
  RenameTagDto,
  SearchNotesQueryDto,
  UpdateNoteDto
} from './dto/note.dto'
import { NoteFoldersService } from './note-folders.service'
import { NotesService } from './notes.service'
import { NotesSearchService } from './notes-search.service'

/** Static segments are declared before `:id`; `ParseIntPipe` turns a bad id into a 400, not a 500. */
@Controller('productivity/notes')
export class NotesController {
  constructor(
    private readonly notes: NotesService,
    private readonly search: NotesSearchService,
    private readonly folders: NoteFoldersService
  ) {}

  @Get()
  list(@Session() s: UserSession, @Query() q: ListNotesQueryDto) {
    return this.notes.list(s.user.id, q)
  }

  @Post()
  create(@Session() s: UserSession, @Body() dto: CreateNoteDto) {
    return this.notes.create(s.user.id, dto)
  }

  @Get('counts')
  counts(@Session() s: UserSession) {
    return this.notes.counts(s.user.id)
  }

  @Get('search')
  searchNotes(@Session() s: UserSession, @Query() q: SearchNotesQueryDto) {
    return this.search.search(s.user.id, q.q, q.limit ? Number(q.limit) : undefined)
  }

  @Get('daily')
  daily(@Session() s: UserSession, @Query() q: DailyNoteQueryDto) {
    return this.notes.daily(s.user.id, q)
  }

  @Get('refs')
  refs(@Session() s: UserSession, @Query('ids') ids = '') {
    const parsed = ids
      .split(',')
      .map((x) => Number(x))
      .filter((n) => Number.isInteger(n) && n > 0)
    return this.notes.refs(s.user.id, parsed)
  }

  @Get('graph')
  graph(@Session() s: UserSession) {
    return this.notes.graph(s.user.id)
  }

  @Get('tags')
  tags(@Session() s: UserSession) {
    return this.notes.tags(s.user.id)
  }

  @Patch('tags')
  renameTag(@Session() s: UserSession, @Body() dto: RenameTagDto) {
    return this.notes.renameTag(s.user.id, dto.from, dto.to)
  }

  @Get('export')
  exportAll(@Session() s: UserSession) {
    return this.notes.exportAll(s.user.id)
  }

  @Post('import')
  importMany(@Session() s: UserSession, @Body() dto: ImportNotesDto) {
    return this.notes.importMany(s.user.id, dto)
  }

  @Post('bulk')
  bulk(@Session() s: UserSession, @Body() dto: BulkNotesDto) {
    return this.notes.bulk(s.user.id, dto)
  }

  @Post('trash/empty')
  emptyTrash(@Session() s: UserSession) {
    return this.notes.emptyTrash(s.user.id)
  }

  // ── Folders ─────────────────────────────────────────────────────────────────

  @Get('folders')
  listFolders(@Session() s: UserSession) {
    return this.folders.list(s.user.id)
  }

  @Post('folders')
  createFolder(@Session() s: UserSession, @Body() dto: CreateFolderDto) {
    return this.folders.create(s.user.id, dto)
  }

  @Patch('folders/reorder')
  reorderFolders(@Session() s: UserSession, @Body() dto: ReorderFoldersDto) {
    return this.folders.reorder(s.user.id, dto.ids)
  }

  @Patch('folders/:folderId')
  updateFolder(
    @Session() s: UserSession,
    @Param('folderId') folderId: string,
    @Body() dto: UpdateFolderDto
  ) {
    return this.folders.update(s.user.id, folderId, dto)
  }

  @Delete('folders/:folderId')
  removeFolder(@Session() s: UserSession, @Param('folderId') folderId: string) {
    return this.folders.remove(s.user.id, folderId)
  }

  // ── One note ────────────────────────────────────────────────────────────────

  @Get(':id')
  findOne(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.findOne(s.user.id, id)
  }

  @Patch(':id')
  update(
    @Session() s: UserSession,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNoteDto
  ) {
    return this.notes.update(s.user.id, id, dto)
  }

  /** Moves to the trash. */
  @Delete(':id')
  trash(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.trash(s.user.id, id)
  }

  @Post(':id/restore')
  restore(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.restore(s.user.id, id)
  }

  @Delete(':id/purge')
  purge(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.purge(s.user.id, id)
  }

  @Post(':id/archive')
  archive(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.setArchived(s.user.id, id, true)
  }

  @Post(':id/unarchive')
  unarchive(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.setArchived(s.user.id, id, false)
  }

  @Post(':id/duplicate')
  duplicate(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.duplicate(s.user.id, id)
  }

  @Get(':id/backlinks')
  backlinks(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.backlinks(s.user.id, id)
  }

  @Get(':id/versions')
  versions(@Session() s: UserSession, @Param('id', ParseIntPipe) id: number) {
    return this.notes.versions(s.user.id, id)
  }

  @Get(':id/versions/:version')
  version(
    @Session() s: UserSession,
    @Param('id', ParseIntPipe) id: number,
    @Param('version', ParseIntPipe) version: number
  ) {
    return this.notes.version(s.user.id, id, version)
  }

  @Put(':id/versions/:version/restore')
  restoreVersion(
    @Session() s: UserSession,
    @Param('id', ParseIntPipe) id: number,
    @Param('version', ParseIntPipe) version: number
  ) {
    return this.notes.restoreVersion(s.user.id, id, version)
  }
}
