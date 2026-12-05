import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query
} from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { plainToInstance } from 'class-transformer'
import { AddToWatchlistDto } from './dto/add-to-watchlist.dto'
import { BulkRemoveDto, BulkUpdateStatusDto } from './dto/bulk-watchlist-items.dto'
import { CreateWatchlistDto } from './dto/create-watchlist.dto'
import { GetWatchlistQueryDto } from './dto/get-watchlist-query.dto'
import { ImportWatchlistDto } from './dto/import-watchlist.dto'
import { InvitationResponseDto } from './dto/invitation-response.dto'
import { MediaItemResponseDto, PaginatedMediaItemsResponseDto } from './dto/media-item-response.dto'
import {
  PaginatedWatchlistDetailResponseDto,
  PaginatedWatchlistItemsResponseDto,
  SharedWatchlistMetaResponseDto,
  WatchlistListItemResponseDto
} from './dto/paginated-watchlist-response.dto'
import { RenameWatchlistDto } from './dto/rename-watchlist.dto'
import { SearchWatchlistDto } from './dto/search-watchlist.dto'
import { SetItemListsDto } from './dto/set-item-lists.dto'
import { ShareWatchlistDto } from './dto/share-watchlist.dto'
import { UpdateWatchlistItemStatusDto } from './dto/update-watchlist-item-status.dto'
import { WatchlistItemResponseDto } from './dto/watchlist-item-response.dto'
import { WatchlistService } from './watchlist.service'

@Controller('lifestyle/watchlist')
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Get('details/:mediaType/:id')
  getTitleDetails(@Param('mediaType') mediaType: string, @Param('id', ParseIntPipe) id: number) {
    return this.watchlistService.getTitleDetails(mediaType, id)
  }

  @Get('details/tv/:id/season/:season')
  getSeasonDetails(
    @Param('id', ParseIntPipe) id: number,
    @Param('season', ParseIntPipe) season: number
  ) {
    return this.watchlistService.getSeasonDetails(id, season)
  }

  @Get('collections/:id')
  getCollectionDetails(@Param('id', ParseIntPipe) id: number) {
    return this.watchlistService.getCollectionDetails(id)
  }

  @Get()
  async getWatchlist(
    @Session() session: UserSession,
    @Query() query: GetWatchlistQueryDto
  ): Promise<PaginatedWatchlistItemsResponseDto> {
    const result = await this.watchlistService.getWatchlist(session.user.id, query)
    return plainToInstance(PaginatedWatchlistItemsResponseDto, result, {
      excludeExtraneousValues: true
    })
  }

  @Post()
  async addToWatchlist(
    @Session() session: UserSession,
    @Body() dto: AddToWatchlistDto
  ): Promise<WatchlistItemResponseDto[]> {
    const items = await this.watchlistService.addToWatchlist(session.user.id, dto)
    return plainToInstance(WatchlistItemResponseDto, items, { excludeExtraneousValues: true })
  }

  @Post('import')
  async importWatchlist(@Session() session: UserSession, @Body() dto: ImportWatchlistDto) {
    return this.watchlistService.importWatchlist(session.user.id, dto.titles)
  }

  /** Bulk routes are literal-prefixed, so they cannot be swallowed by `:tmdbId`. */
  @Patch('items/status')
  bulkUpdateStatus(
    @Session() session: UserSession,
    @Body() dto: BulkUpdateStatusDto
  ): Promise<{ updated: number }> {
    return this.watchlistService.bulkUpdateStatus(session.user.id, dto)
  }

  @Post('items/remove')
  @HttpCode(HttpStatus.OK)
  bulkRemove(
    @Session() session: UserSession,
    @Body() dto: BulkRemoveDto
  ): Promise<{ removed: number }> {
    return this.watchlistService.bulkRemove(session.user.id, dto)
  }

  @Put(':tmdbId/:mediaType/lists')
  async setItemLists(
    @Session() session: UserSession,
    @Param('tmdbId', ParseIntPipe) tmdbId: number,
    @Param('mediaType') mediaType: string,
    @Body() dto: SetItemListsDto
  ): Promise<WatchlistItemResponseDto[]> {
    // The path is the source of truth for which title is being edited.
    const items = await this.watchlistService.setItemLists(session.user.id, {
      ...dto,
      tmdbId,
      mediaType: mediaType as SetItemListsDto['mediaType']
    })
    return plainToInstance(WatchlistItemResponseDto, items, { excludeExtraneousValues: true })
  }

  @Delete('lists/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteWatchlist(@Session() session: UserSession, @Param('id') id: string): Promise<void> {
    return this.watchlistService.deleteWatchlist(id, session.user.id)
  }

  @Delete(':tmdbId/:mediaType')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeFromWatchlist(
    @Session() session: UserSession,
    @Param('tmdbId', ParseIntPipe) tmdbId: number,
    @Param('mediaType') mediaType: string,
    @Query('watchlistId') watchlistId?: string
  ): Promise<void> {
    return this.watchlistService.removeFromWatchlist(
      session.user.id,
      tmdbId,
      mediaType,
      watchlistId
    )
  }

  @Get('trending')
  async getTrending(): Promise<MediaItemResponseDto[]> {
    const items = await this.watchlistService.getTrending()
    return plainToInstance(MediaItemResponseDto, items, { excludeExtraneousValues: true })
  }

  @Get('search')
  async search(@Query() query: SearchWatchlistDto): Promise<PaginatedMediaItemsResponseDto> {
    const result = await this.watchlistService.search(query)
    return plainToInstance(PaginatedMediaItemsResponseDto, result, {
      excludeExtraneousValues: true
    })
  }

  // Must come before :id to avoid route conflicts
  @Get('mine')
  async getMyWatchlistInfo(@Session() session: UserSession): Promise<{ id: string; name: string }> {
    return this.watchlistService.getMyWatchlistInfo(session.user.id)
  }

  @Get('lists')
  async getUserWatchlists(
    @Session() session: UserSession
  ): Promise<WatchlistListItemResponseDto[]> {
    const lists = await this.watchlistService.getUserWatchlists(session.user.id)
    return plainToInstance(WatchlistListItemResponseDto, lists, { excludeExtraneousValues: true })
  }

  @Post('lists')
  @HttpCode(HttpStatus.CREATED)
  async createWatchlist(
    @Session() session: UserSession,
    @Body() dto: CreateWatchlistDto
  ): Promise<WatchlistListItemResponseDto> {
    const watchlist = await this.watchlistService.createWatchlist(session.user.id, dto)
    return plainToInstance(
      WatchlistListItemResponseDto,
      { ...watchlist, totalItems: 0, statusCounts: { wantToWatch: 0, watched: 0 } },
      { excludeExtraneousValues: true }
    )
  }

  @Patch('lists/:id')
  async renameWatchlist(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: RenameWatchlistDto
  ): Promise<WatchlistListItemResponseDto> {
    const watchlist = await this.watchlistService.renameWatchlist(id, session.user.id, dto)
    return plainToInstance(
      WatchlistListItemResponseDto,
      { ...watchlist, totalItems: 0, statusCounts: { wantToWatch: 0, watched: 0 } },
      { excludeExtraneousValues: true }
    )
  }

  @Patch('lists/:id/status')
  setListItemsStatus(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: UpdateWatchlistItemStatusDto
  ): Promise<{ updated: number }> {
    return this.watchlistService.setListItemsStatus(id, session.user.id, dto.status)
  }

  @Get('keys')
  async getWatchlistKeys(
    @Session() session: UserSession
  ): Promise<{ tmdbId: number; mediaType: string; status: string; listIds: string[] }[]> {
    return this.watchlistService.getWatchlistKeys(session.user.id)
  }

  @Get('shared')
  async getSharedWatchlists(
    @Session() session: UserSession
  ): Promise<SharedWatchlistMetaResponseDto[]> {
    const watchlists = await this.watchlistService.getSharedWatchlists(session.user.id)
    return plainToInstance(SharedWatchlistMetaResponseDto, watchlists, {
      excludeExtraneousValues: true
    })
  }

  @Patch(':tmdbId/:mediaType/status')
  async updateItemStatus(
    @Session() session: UserSession,
    @Param('tmdbId', ParseIntPipe) tmdbId: number,
    @Param('mediaType') mediaType: string,
    @Body() dto: UpdateWatchlistItemStatusDto
  ): Promise<WatchlistItemResponseDto> {
    const item = await this.watchlistService.updateItemStatus(
      session.user.id,
      tmdbId,
      mediaType,
      dto.status
    )
    return plainToInstance(WatchlistItemResponseDto, item, { excludeExtraneousValues: true })
  }

  @Get(':id')
  async getWatchlistById(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Query() query: GetWatchlistQueryDto
  ): Promise<PaginatedWatchlistDetailResponseDto> {
    const watchlist = await this.watchlistService.getWatchlistById(id, session.user.id, query)
    return plainToInstance(PaginatedWatchlistDetailResponseDto, watchlist, {
      excludeExtraneousValues: true
    })
  }

  @Post(':id/share')
  @HttpCode(HttpStatus.CREATED)
  async shareWatchlist(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: ShareWatchlistDto
  ): Promise<InvitationResponseDto> {
    const invitation = await this.watchlistService.shareWatchlist(id, session.user.id, dto)
    return plainToInstance(InvitationResponseDto, invitation, { excludeExtraneousValues: true })
  }
}
