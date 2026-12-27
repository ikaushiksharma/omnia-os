import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import axios, { AxiosError } from 'axios'
import { PrismaService } from '../../common/prisma/prisma.service'
import {
  InvitationStatus,
  WatchItemStatus,
  Watchlist,
  WatchlistItem
} from '../../generated/prisma/client'
import type { AddToWatchlistDto } from './dto/add-to-watchlist.dto'
import type { BulkRemoveDto, BulkUpdateStatusDto } from './dto/bulk-watchlist-items.dto'
import type { CreateWatchlistDto } from './dto/create-watchlist.dto'
import type { GetWatchlistQueryDto } from './dto/get-watchlist-query.dto'
import type { RenameWatchlistDto } from './dto/rename-watchlist.dto'
import type { SearchWatchlistDto } from './dto/search-watchlist.dto'
import { MediaType } from './dto/search-watchlist.dto'
import type { SetItemListsDto } from './dto/set-item-lists.dto'
import type { ShareWatchlistDto } from './dto/share-watchlist.dto'
import type {
  PaginatedMediaItems,
  TmdbCollectionDetails,
  TmdbMediaItem,
  TmdbPaginatedResponse,
  TmdbSeasonDetails,
  TmdbTitleDetails,
  TrendingItem
} from './interfaces/watchlist.interface'

@Injectable()
export class WatchlistService {
  private readonly tmdbBaseUrl = 'https://api.themoviedb.org/3'
  private readonly logger = new Logger(WatchlistService.name)

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService
  ) {}

  async getTrending(): Promise<TrendingItem[]> {
    const token = this.configService.getOrThrow<string>('TMDB_API_TOKEN')

    this.logger.log('Fetching trending items from TMDB')

    try {
      const response = await axios.get<{ results: TmdbMediaItem[] }>(
        `${this.tmdbBaseUrl}/trending/all/week`,
        {
          params: { language: 'en-IN' },
          headers: this.buildHeaders(token)
        }
      )

      const items = response.data.results.map((item) => this.mapMediaItem(item))
      this.logger.log(`Fetched ${items.length} trending items`)
      return items
    } catch (err) {
      this.handleTmdbError(err, 'trending')
    }
  }

  async search(dto: SearchWatchlistDto): Promise<PaginatedMediaItems> {
    const token = this.configService.getOrThrow<string>('TMDB_API_TOKEN')

    this.logger.log(`Searching TMDB for "${dto.query}" (media_type: ${dto.media_type ?? 'all'})`)

    try {
      const response = await axios.get<TmdbPaginatedResponse>(`${this.tmdbBaseUrl}/search/multi`, {
        params: {
          query: dto.query,
          include_adult: false,
          language: 'en-US',
          page: dto.page
        },
        headers: this.buildHeaders(token)
      })

      let results = response.data.results

      if (dto.media_type) {
        results = results.filter((item) => item.media_type === dto.media_type)
      } else {
        results = results.filter((item) => item.media_type !== 'person')
      }

      const mappedResults = results.map((item) => this.mapMediaItem(item))
      this.logger.log(`Search returned ${mappedResults.length} results`)

      return {
        page: response.data.page,
        total_pages: response.data.total_pages,
        total_results: response.data.total_results,
        results: mappedResults
      }
    } catch (err) {
      this.handleTmdbError(err, 'search')
    }
  }

  /** Shared parsing of the pagination/sort/filter query used by both list views. */
  private parseListQuery(query: GetWatchlistQueryDto) {
    const page = Math.max(1, parseInt(query.page ?? '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? '20', 10)))
    const sortBy = query.sortBy ?? 'createdAt'
    const order = (query.order ?? 'desc') as 'asc' | 'desc'
    const genres = query.genres
      ? query.genres
          .split(',')
          .map(Number)
          .filter((n) => !Number.isNaN(n) && n > 0)
      : []

    // PostgreSQL LIKE treats these characters as wildcards or escape markers.
    const title = query.query?.trim().replace(/[\\%_]/g, '\\$&')
    // The counts describe matches across all watch statuses.
    const scopeWhere = {
      ...(genres.length ? { genreIds: { hasSome: genres } } : {}),
      ...(query.mediaType ? { mediaType: query.mediaType } : {}),
      ...(title ? { title: { contains: title, mode: 'insensitive' as const } } : {})
    }

    return {
      page,
      limit,
      orderBy: { [sortBy]: order },
      scopeWhere,
      statusWhere: query.status ? { status: query.status } : {}
    }
  }

  private async countByStatus(
    where: Record<string, unknown>
  ): Promise<{ wantToWatch: number; watched: number }> {
    const groups = await this.prisma.watchlistItem.groupBy({
      by: ['status'],
      where,
      _count: { _all: true }
    })
    const counts = { wantToWatch: 0, watched: 0 }
    for (const group of groups) {
      if (group.status === WatchItemStatus.WATCHED) counts.watched = group._count._all
      else counts.wantToWatch = group._count._all
    }
    return counts
  }

  async getWatchlist(userId: string, query: GetWatchlistQueryDto) {
    this.logger.log(`Fetching paginated watchlist for user ${userId}`)
    const { page, limit, orderBy, scopeWhere, statusWhere } = this.parseListQuery(query)

    const scoped = { userId, ...scopeWhere }
    const where = { ...scoped, ...statusWhere }

    const [items, total, statusCounts] = await Promise.all([
      this.prisma.watchlistItem.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.watchlistItem.count({ where }),
      this.countByStatus(scoped)
    ])

    return { items, total, page, limit, hasNextPage: page * limit < total, statusCounts }
  }

  async getWatchlistKeys(userId: string): Promise<
    {
      tmdbId: number
      mediaType: string
      status: WatchItemStatus
      listIds: string[]
    }[]
  > {
    const rows = await this.prisma.watchlistItem.findMany({
      where: { userId },
      select: { tmdbId: true, mediaType: true, status: true, watchlistId: true }
    })

    // A title can sit in several of the user's lists, which would emit one key
    // per row and let the client resolve an arbitrary row's status. Collapse to
    // one key per title, carrying every list it belongs to so the UI can show
    // membership and scope a removal to a single list. WATCHED wins if rows
    // ever disagree.
    const byKey = new Map<
      string,
      { tmdbId: number; mediaType: string; status: WatchItemStatus; listIds: string[] }
    >()
    for (const row of rows) {
      const key = `${row.tmdbId}-${row.mediaType}`
      const seen = byKey.get(key)
      if (!seen) {
        byKey.set(key, {
          tmdbId: row.tmdbId,
          mediaType: row.mediaType,
          status: row.status,
          listIds: [row.watchlistId]
        })
      } else {
        seen.listIds.push(row.watchlistId)
        if (row.status === WatchItemStatus.WATCHED) seen.status = WatchItemStatus.WATCHED
      }
    }
    return [...byKey.values()]
  }

  async getWatchlistById(
    watchlistId: string,
    requestingUserId: string,
    query: GetWatchlistQueryDto
  ) {
    this.logger.log(`Fetching watchlist ${watchlistId} for user ${requestingUserId}`)
    const watchlist = await this.prisma.watchlist.findUnique({
      where: { id: watchlistId },
      include: { user: true }
    })

    if (!watchlist) {
      throw new NotFoundException('Watchlist not found')
    }

    if (watchlist.userId !== requestingUserId) {
      const accepted = await this.prisma.watchlistInvitation.findFirst({
        where: {
          watchlistId,
          receiverId: requestingUserId,
          status: InvitationStatus.ACCEPTED
        }
      })
      if (!accepted) {
        throw new ForbiddenException('You do not have access to this watchlist')
      }
    }

    const { page, limit, orderBy, scopeWhere, statusWhere } = this.parseListQuery(query)

    const scoped = { watchlistId, ...scopeWhere }
    const itemWhere = { ...scoped, ...statusWhere }

    const [items, total, statusCounts] = await Promise.all([
      this.prisma.watchlistItem.findMany({
        where: itemWhere,
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.watchlistItem.count({ where: itemWhere }),
      this.countByStatus(scoped)
    ])

    return {
      id: watchlist.id,
      name: watchlist.name,
      userId: watchlist.userId,
      createdAt: watchlist.createdAt,
      updatedAt: watchlist.updatedAt,
      user: watchlist.user,
      items,
      total,
      page,
      limit,
      hasNextPage: page * limit < total,
      statusCounts
    }
  }

  async getSharedWatchlists(userId: string) {
    this.logger.log(`Fetching shared watchlist metadata for user ${userId}`)
    const invitations = await this.prisma.watchlistInvitation.findMany({
      where: { receiverId: userId, status: InvitationStatus.ACCEPTED },
      include: {
        watchlist: {
          include: {
            user: { select: { id: true, name: true, email: true, image: true } },
            _count: { select: { items: true } }
          }
        }
      }
    })
    return invitations.map((inv) => ({
      id: inv.watchlist.id,
      name: inv.watchlist.name,
      userId: inv.watchlist.userId,
      createdAt: inv.watchlist.createdAt,
      updatedAt: inv.watchlist.updatedAt,
      user: inv.watchlist.user,
      totalItems: inv.watchlist._count.items
    }))
  }

  async shareWatchlist(watchlistId: string, senderId: string, dto: ShareWatchlistDto) {
    this.logger.log(`User ${senderId} sharing watchlist ${watchlistId} with ${dto.email}`)

    const watchlist = await this.prisma.watchlist.findUnique({ where: { id: watchlistId } })
    if (!watchlist) {
      throw new NotFoundException('Watchlist not found')
    }
    if (watchlist.userId !== senderId) {
      throw new ForbiddenException('You do not own this watchlist')
    }

    const receiver = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (!receiver) {
      throw new NotFoundException('No user found with that email address')
    }
    if (receiver.id === senderId) {
      throw new BadRequestException('You cannot share a watchlist with yourself')
    }

    const existing = await this.prisma.watchlistInvitation.findUnique({
      where: { watchlistId_receiverId: { watchlistId, receiverId: receiver.id } }
    })
    if (existing) {
      throw new ConflictException('An invitation has already been sent to this user')
    }

    return this.prisma.watchlistInvitation.create({
      data: { watchlistId, senderId, receiverId: receiver.id, status: InvitationStatus.PENDING }
    })
  }

  async getMyWatchlistInfo(userId: string): Promise<{ id: string; name: string }> {
    const watchlist = await this.getOrCreateDefaultWatchlist(userId)
    return { id: watchlist.id, name: watchlist.name }
  }

  async getUserWatchlists(userId: string) {
    this.logger.log(`Fetching all watchlists for user ${userId}`)
    const [watchlists, groups] = await Promise.all([
      this.prisma.watchlist.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        include: { _count: { select: { items: true } } }
      }),
      // One grouped query rather than two counts per list, so the rail stays
      // cheap however many lists the user keeps.
      this.prisma.watchlistItem.groupBy({
        by: ['watchlistId', 'status'],
        where: { userId },
        _count: { _all: true }
      })
    ])

    const countsByList = new Map<string, { wantToWatch: number; watched: number }>()
    for (const group of groups) {
      const counts = countsByList.get(group.watchlistId) ?? { wantToWatch: 0, watched: 0 }
      if (group.status === WatchItemStatus.WATCHED) counts.watched = group._count._all
      else counts.wantToWatch = group._count._all
      countsByList.set(group.watchlistId, counts)
    }

    return watchlists.map((w) => ({
      id: w.id,
      name: w.name,
      userId: w.userId,
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
      totalItems: w._count.items,
      statusCounts: countsByList.get(w.id) ?? { wantToWatch: 0, watched: 0 }
    }))
  }

  async createWatchlist(userId: string, dto: CreateWatchlistDto) {
    this.logger.log(`Creating watchlist "${dto.name}" for user ${userId}`)
    return this.prisma.watchlist.create({ data: { userId, name: dto.name } })
  }

  async renameWatchlist(watchlistId: string, userId: string, dto: RenameWatchlistDto) {
    this.logger.log(`Renaming watchlist ${watchlistId} to "${dto.name}"`)
    const watchlist = await this.prisma.watchlist.findUnique({ where: { id: watchlistId } })
    if (!watchlist) throw new NotFoundException('Watchlist not found')
    if (watchlist.userId !== userId) throw new ForbiddenException('You do not own this watchlist')
    return this.prisma.watchlist.update({ where: { id: watchlistId }, data: { name: dto.name } })
  }

  async deleteWatchlist(watchlistId: string, userId: string) {
    this.logger.log(`Deleting watchlist ${watchlistId} for user ${userId}`)
    const watchlist = await this.prisma.watchlist.findUnique({ where: { id: watchlistId } })
    if (!watchlist) throw new NotFoundException('Watchlist not found')
    if (watchlist.userId !== userId) throw new ForbiddenException('You do not own this watchlist')
    await this.prisma.watchlist.delete({ where: { id: watchlistId } })
  }

  private async getOrCreateDefaultWatchlist(userId: string): Promise<Watchlist> {
    const existing = await this.prisma.watchlist.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' }
    })
    if (existing) return existing
    return this.prisma.watchlist.create({ data: { userId, name: 'My Watchlist' } })
  }

  async addToWatchlist(userId: string, dto: AddToWatchlistDto): Promise<WatchlistItem[]> {
    this.logger.log(
      `Adding tmdbId=${dto.tmdbId} (${dto.mediaType}) to watchlist(s) for user ${userId}`
    )

    let targetWatchlistIds: string[]

    if (dto.watchlistIds && dto.watchlistIds.length > 0) {
      const unique = [...new Set(dto.watchlistIds)]
      const owned = await this.prisma.watchlist.findMany({
        where: { id: { in: unique }, userId },
        select: { id: true }
      })
      if (owned.length !== unique.length) {
        throw new ForbiddenException('One or more watchlists not found or not owned by you')
      }
      targetWatchlistIds = owned.map((w) => w.id)
    } else {
      const defaultWatchlist = await this.getOrCreateDefaultWatchlist(userId)
      targetWatchlistIds = [defaultWatchlist.id]
    }

    // Status belongs to the title, not to the list it sits in. Adding a title
    // the user has already watched to another list must not reset it to the
    // WANT_TO_WATCH column default, so inherit the status already on record.
    const status = dto.status ?? (await this.resolveStatusForTitle(userId, dto))

    // Keeps every list holding this title in agreement, including lists that
    // are not part of this request.
    await this.prisma.watchlistItem.updateMany({
      where: { userId, tmdbId: dto.tmdbId, mediaType: dto.mediaType, status: { not: status } },
      data: { status }
    })

    const results: WatchlistItem[] = []

    for (const watchlistId of targetWatchlistIds) {
      const existing = await this.prisma.watchlistItem.findUnique({
        where: {
          watchlistId_tmdbId_mediaType: {
            watchlistId,
            tmdbId: dto.tmdbId,
            mediaType: dto.mediaType
          }
        }
      })
      if (existing) {
        results.push(existing)
        continue
      }
      const item = await this.prisma.watchlistItem.create({
        data: {
          watchlistId,
          userId,
          tmdbId: dto.tmdbId,
          mediaType: dto.mediaType,
          title: dto.title,
          overview: dto.overview,
          posterUrl: dto.posterUrl ?? null,
          backdropUrl: dto.backdropUrl ?? null,
          voteAverage: dto.voteAverage,
          voteCount: dto.voteCount,
          popularity: dto.popularity,
          releaseDate: dto.releaseDate ?? null,
          originalLanguage: dto.originalLanguage,
          adult: dto.adult,
          genreIds: dto.genreIds,
          status
        }
      })
      results.push(item)
    }

    return results
  }

  /**
   * Makes `dto.watchlistIds` the exact set of lists holding this title: lists
   * newly checked gain a row, lists unchecked lose theirs, and an empty array
   * drops the title entirely. One call keeps the picker's add and remove halves
   * from racing each other.
   */
  async setItemLists(userId: string, dto: SetItemListsDto): Promise<WatchlistItem[]> {
    const targetIds = dto.watchlistIds
    if (!Array.isArray(targetIds)) {
      throw new BadRequestException('watchlistIds is required')
    }

    const unique = [...new Set(targetIds)]
    if (unique.length > 0) {
      const owned = await this.prisma.watchlist.findMany({
        where: { id: { in: unique }, userId },
        select: { id: true }
      })
      if (owned.length !== unique.length) {
        throw new ForbiddenException('One or more watchlists not found or not owned by you')
      }
    }

    const existing = await this.prisma.watchlistItem.findMany({
      where: { userId, tmdbId: dto.tmdbId, mediaType: dto.mediaType }
    })
    const existingIds = new Set(existing.map((row) => row.watchlistId))
    const targetSet = new Set(unique)

    const toAdd = unique.filter((id) => !existingIds.has(id))
    const toRemove = existing.filter((row) => !targetSet.has(row.watchlistId))

    // Status belongs to the title, so a title already on record keeps its state
    // unless the caller explicitly passes a new one.
    const status =
      dto.status ??
      existing.find((row) => row.status === WatchItemStatus.WATCHED)?.status ??
      WatchItemStatus.WANT_TO_WATCH

    this.logger.log(
      `Setting lists for tmdbId=${dto.tmdbId} (${dto.mediaType}): +${toAdd.length} -${toRemove.length} for user ${userId}`
    )

    await this.prisma.$transaction([
      ...(toRemove.length
        ? [
            this.prisma.watchlistItem.deleteMany({
              where: { id: { in: toRemove.map((row) => row.id) } }
            })
          ]
        : []),
      ...(toAdd.length
        ? [
            this.prisma.watchlistItem.createMany({
              data: toAdd.map((watchlistId) => ({
                watchlistId,
                userId,
                tmdbId: dto.tmdbId,
                mediaType: dto.mediaType,
                title: dto.title,
                overview: dto.overview,
                posterUrl: dto.posterUrl ?? null,
                backdropUrl: dto.backdropUrl ?? null,
                voteAverage: dto.voteAverage,
                voteCount: dto.voteCount,
                popularity: dto.popularity,
                releaseDate: dto.releaseDate ?? null,
                originalLanguage: dto.originalLanguage,
                adult: dto.adult,
                genreIds: dto.genreIds,
                status
              })),
              skipDuplicates: true
            })
          ]
        : []),
      // Keeps every surviving row in agreement, including lists untouched by
      // this request.
      this.prisma.watchlistItem.updateMany({
        where: { userId, tmdbId: dto.tmdbId, mediaType: dto.mediaType, status: { not: status } },
        data: { status }
      })
    ])

    return this.prisma.watchlistItem.findMany({
      where: { userId, tmdbId: dto.tmdbId, mediaType: dto.mediaType }
    })
  }

  /** Groups titles by media type so a movie and a show sharing a tmdbId stay apart. */
  private groupIdsByMediaType(
    items: { tmdbId: number; mediaType: string }[]
  ): Map<string, number[]> {
    const idsByMediaType = new Map<string, number[]>()
    for (const { tmdbId, mediaType } of items) {
      const ids = idsByMediaType.get(mediaType)
      if (ids) ids.push(tmdbId)
      else idsByMediaType.set(mediaType, [tmdbId])
    }
    return idsByMediaType
  }

  /** Applies one status to a hand-picked set of titles. */
  async bulkUpdateStatus(userId: string, dto: BulkUpdateStatusDto): Promise<{ updated: number }> {
    this.logger.log(`Setting ${dto.items.length} title(s) to ${dto.status} for user ${userId}`)

    let updated = 0
    for (const [mediaType, tmdbIds] of this.groupIdsByMediaType(dto.items)) {
      // Scoped to userId rather than one list: status belongs to the title, so
      // a title also held elsewhere moves with it.
      const { count } = await this.prisma.watchlistItem.updateMany({
        where: { userId, mediaType, tmdbId: { in: tmdbIds }, status: { not: dto.status } },
        data: { status: dto.status }
      })
      updated += count
    }
    return { updated }
  }

  /** Removes a hand-picked set of titles, from one list or from every list. */
  async bulkRemove(userId: string, dto: BulkRemoveDto): Promise<{ removed: number }> {
    let watchlistIds: string[]

    if (dto.watchlistId) {
      const watchlist = await this.prisma.watchlist.findUnique({ where: { id: dto.watchlistId } })
      if (!watchlist || watchlist.userId !== userId) {
        throw new ForbiddenException('Watchlist not found or not owned by you')
      }
      watchlistIds = [dto.watchlistId]
    } else {
      const owned = await this.prisma.watchlist.findMany({
        where: { userId },
        select: { id: true }
      })
      watchlistIds = owned.map((w) => w.id)
    }

    this.logger.log(
      `Removing ${dto.items.length} title(s) from ${dto.watchlistId ?? 'all lists'} for user ${userId}`
    )

    let removed = 0
    for (const [mediaType, tmdbIds] of this.groupIdsByMediaType(dto.items)) {
      const { count } = await this.prisma.watchlistItem.deleteMany({
        where: { watchlistId: { in: watchlistIds }, mediaType, tmdbId: { in: tmdbIds } }
      })
      removed += count
    }
    return { removed }
  }

  /** The status this title already carries in any of the user's lists. */
  private async resolveStatusForTitle(
    userId: string,
    { tmdbId, mediaType }: { tmdbId: number; mediaType: string }
  ): Promise<WatchItemStatus> {
    const watched = await this.prisma.watchlistItem.findFirst({
      where: { userId, tmdbId, mediaType, status: WatchItemStatus.WATCHED },
      select: { id: true }
    })
    return watched ? WatchItemStatus.WATCHED : WatchItemStatus.WANT_TO_WATCH
  }

  async updateItemStatus(
    userId: string,
    tmdbId: number,
    mediaType: string,
    status: WatchItemStatus
  ): Promise<WatchlistItem> {
    this.logger.log(
      `Updating status of tmdbId=${tmdbId} (${mediaType}) to ${status} for user ${userId}`
    )
    const items = await this.prisma.watchlistItem.findMany({
      where: { userId, tmdbId, mediaType }
    })
    if (items.length === 0) throw new NotFoundException('Item not found in your watchlist')

    // The same title can live in several of the user's lists — keep them in sync.
    await this.prisma.watchlistItem.updateMany({
      where: { userId, tmdbId, mediaType },
      data: { status }
    })

    return { ...items[0]!, status }
  }

  /**
   * Applies one status to every title in a list. Lists are often used as status
   * buckets ("Already Watched"), which leaves each item's own status untouched
   * at the WANT_TO_WATCH default; this reconciles a whole list in one go.
   */
  async setListItemsStatus(
    watchlistId: string,
    userId: string,
    status: WatchItemStatus
  ): Promise<{ updated: number }> {
    this.logger.log(`Setting all items in watchlist ${watchlistId} to ${status}`)

    const watchlist = await this.prisma.watchlist.findUnique({ where: { id: watchlistId } })
    if (!watchlist) throw new NotFoundException('Watchlist not found')
    if (watchlist.userId !== userId) throw new ForbiddenException('You do not own this watchlist')

    const items = await this.prisma.watchlistItem.findMany({
      where: { watchlistId },
      select: { tmdbId: true, mediaType: true }
    })
    if (items.length === 0) return { updated: 0 }

    let updated = 0
    for (const [mediaType, tmdbIds] of this.groupIdsByMediaType(items)) {
      // Scoped to userId rather than watchlistId: status belongs to the title,
      // so a title also held in the user's other lists moves with it.
      const { count } = await this.prisma.watchlistItem.updateMany({
        where: { userId, mediaType, tmdbId: { in: tmdbIds }, status: { not: status } },
        data: { status }
      })
      updated += count
    }

    this.logger.log(`Updated ${updated} item(s) to ${status}`)
    return { updated }
  }

  async removeFromWatchlist(
    userId: string,
    tmdbId: number,
    mediaType: string,
    watchlistId?: string
  ): Promise<void> {
    this.logger.log(`Removing tmdbId=${tmdbId} (${mediaType}) from watchlist(s) for user ${userId}`)

    if (watchlistId) {
      const watchlist = await this.prisma.watchlist.findUnique({ where: { id: watchlistId } })
      if (!watchlist || watchlist.userId !== userId) {
        throw new ForbiddenException('Watchlist not found or not owned by you')
      }
      await this.prisma.watchlistItem.deleteMany({ where: { watchlistId, tmdbId, mediaType } })
    } else {
      const userWatchlists = await this.prisma.watchlist.findMany({
        where: { userId },
        select: { id: true }
      })
      const ids = userWatchlists.map((w) => w.id)
      await this.prisma.watchlistItem.deleteMany({
        where: { watchlistId: { in: ids }, tmdbId, mediaType }
      })
    }
  }

  async importWatchlist(
    userId: string,
    titles: string[]
  ): Promise<{ imported: number; failed: string[]; alreadyExists: string[] }> {
    this.logger.log(`Importing ${titles.length} items to watchlist for user ${userId}`)

    const result = {
      imported: 0,
      failed: [] as string[],
      alreadyExists: [] as string[]
    }

    for (const title of titles) {
      try {
        const searchResult = await this.search({ query: title, page: '1' })

        if (searchResult.results && searchResult.results.length > 0) {
          const item = searchResult.results[0]

          const existing = await this.prisma.watchlistItem.findFirst({
            where: { userId, tmdbId: item.id, mediaType: item.mediaType },
            select: { id: true }
          })
          if (existing) {
            result.alreadyExists.push(title)
            continue
          }

          await this.addToWatchlist(userId, {
            tmdbId: item.id,
            mediaType: item.mediaType as MediaType,
            title: item.title,
            overview: item.overview,
            posterUrl: item.posterUrl ?? undefined,
            backdropUrl: item.backdropUrl ?? undefined,
            voteAverage: item.voteAverage,
            voteCount: item.voteCount,
            popularity: item.popularity,
            releaseDate: item.releaseDate ?? undefined,
            originalLanguage: item.originalLanguage,
            adult: item.adult,
            genreIds: item.genreIds
          })

          result.imported++
        } else {
          result.failed.push(title)
        }
      } catch (error) {
        this.logger.error(`Failed to import "${title}"`, error)
        result.failed.push(title)
      } finally {
        // 250ms delay to avoid TMDB rate limits
        await new Promise((resolve) => setTimeout(resolve, 250))
      }
    }

    this.logger.log(
      `Import complete: ${result.imported} added, ${result.alreadyExists.length} already exist, ${result.failed.length} failed`
    )
    return result
  }

  async getTitleDetails(mediaType: string, id: number) {
    if (mediaType !== 'movie' && mediaType !== 'tv') {
      throw new BadRequestException('Media type must be movie or tv')
    }

    this.validateTmdbId(id)
    const ratingsEndpoint = mediaType === 'movie' ? 'release_dates' : 'content_ratings'
    const details = await this.fetchTmdbDetails<TmdbTitleDetails>(`/${mediaType}/${id}`, {
      append_to_response: `credits,images,videos,${ratingsEndpoint}`,
      include_image_language: 'en,null'
    })
    const trailers = details.videos?.results.filter(
      (video) =>
        video.site === 'YouTube' && video.type === 'Trailer' && /^[\w-]{11}$/.test(video.key)
    )
    const movieRatings = details.release_dates?.results.find((region) => region.iso_3166_1 === 'US')
    const tvRating = details.content_ratings?.results.find((region) => region.iso_3166_1 === 'US')

    return {
      overview: details.overview,
      backdropUrl: this.buildImageUrl(details.backdrop_path, 'w1280'),
      logoUrl: this.buildImageUrl(details.images?.logos[0]?.file_path, 'w500'),
      genres: details.genres.map((genre) => genre.name),
      voteAverage: details.vote_average,
      voteCount: details.vote_count,
      runtime: details.runtime ?? null,
      status: details.status ?? null,
      certification:
        movieRatings?.release_dates.find((entry) => entry.certification)?.certification ||
        tvRating?.rating ||
        null,
      trailerKey: (trailers?.find((video) => video.official) ?? trailers?.[0])?.key ?? null,
      cast: (details.credits?.cast ?? []).slice(0, 16).map((person) => ({
        id: person.credit_id,
        name: person.name,
        character: person.character,
        profileUrl: this.buildImageUrl(person.profile_path, 'w185')
      })),
      seasons: (details.seasons ?? []).map((season) => ({
        number: season.season_number,
        name: season.name
      })),
      collection: details.belongs_to_collection ?? null
    }
  }

  async getSeasonDetails(id: number, season: number) {
    this.validateTmdbId(id)
    if (!Number.isSafeInteger(season) || season < 0) {
      throw new BadRequestException('Invalid season number')
    }
    const details = await this.fetchTmdbDetails<TmdbSeasonDetails>(`/tv/${id}/season/${season}`)
    return details.episodes.map((episode) => ({
      id: episode.id,
      number: episode.episode_number,
      season: episode.season_number,
      title: episode.name,
      overview: episode.overview,
      airDate: episode.air_date,
      runtime: episode.runtime,
      stillUrl: this.buildImageUrl(episode.still_path, 'w300')
    }))
  }

  async getCollectionDetails(id: number) {
    this.validateTmdbId(id)
    const collection = await this.fetchTmdbDetails<TmdbCollectionDetails>(`/collection/${id}`)
    return {
      name: collection.name,
      parts: collection.parts.map((part) => ({
        id: part.id,
        title: part.title,
        releaseDate: part.release_date,
        posterUrl: this.buildImageUrl(part.poster_path, 'w185')
      }))
    }
  }

  private validateTmdbId(id: number) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new BadRequestException('Invalid TMDB ID')
    }
  }

  private async fetchTmdbDetails<T>(path: string, params?: Record<string, string>): Promise<T> {
    const token = this.configService.getOrThrow<string>('TMDB_API_TOKEN')
    try {
      const response = await axios.get<T>(`${this.tmdbBaseUrl}${path}`, {
        params: { language: 'en-US', ...params },
        headers: this.buildHeaders(token),
        timeout: 8000
      })
      return response.data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new NotFoundException('TMDB details were not found')
      }
      this.handleTmdbError(error, 'details')
    }
  }

  private buildHeaders(token: string): Record<string, string> {
    return {
      accept: 'application/json',
      Authorization: `Bearer ${token}`
    }
  }

  private buildImageUrl(path: string | null | undefined, size = 'w400'): string | null {
    return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
  }

  private mapMediaItem(item: TmdbMediaItem): TrendingItem {
    return {
      id: item.id,
      title: item.title ?? item.name ?? '',
      overview: item.overview,
      mediaType: item.media_type,
      adult: item.adult,
      originalLanguage: item.original_language,
      genreIds: item.genre_ids,
      popularity: item.popularity,
      releaseDate: item.release_date ?? item.first_air_date ?? null,
      voteAverage: item.vote_average,
      voteCount: item.vote_count,
      posterUrl: this.buildImageUrl(item.poster_path),
      backdropUrl: this.buildImageUrl(item.backdrop_path)
    }
  }

  private handleTmdbError(err: unknown, context: string): never {
    const axiosErr = err as AxiosError
    const status = axiosErr.response?.status
    this.logger.error(
      `TMDB ${context} request failed${status ? ` with status ${status}` : ''}`,
      axiosErr.stack
    )
    throw new InternalServerErrorException(`Failed to fetch ${context} content from TMDB`)
  }
}
