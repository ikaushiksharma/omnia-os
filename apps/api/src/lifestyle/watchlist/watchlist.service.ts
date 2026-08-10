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
import type { CreateWatchlistDto } from './dto/create-watchlist.dto'
import type { GetWatchlistQueryDto } from './dto/get-watchlist-query.dto'
import type { RenameWatchlistDto } from './dto/rename-watchlist.dto'
import type { SearchWatchlistDto } from './dto/search-watchlist.dto'
import { MediaType } from './dto/search-watchlist.dto'
import type { ShareWatchlistDto } from './dto/share-watchlist.dto'
import type {
  PaginatedMediaItems,
  TmdbMediaItem,
  TmdbPaginatedResponse,
  TrendingItem
} from './interfaces/watchlist.interface'

@Injectable()
export class WatchlistService {
  private readonly tmdbBaseUrl = 'https://api.themoviedb.org/3'
  private readonly tmdbImageBase = 'https://image.tmdb.org/t/p/w400'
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

  async getWatchlist(userId: string, query: GetWatchlistQueryDto) {
    this.logger.log(`Fetching paginated watchlist for user ${userId}`)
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

    const where = {
      userId,
      ...(genres.length ? { genreIds: { hasSome: genres } } : {}),
      ...(query.mediaType ? { mediaType: query.mediaType } : {})
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.watchlistItem.findMany({
        where,
        orderBy: { [sortBy]: order },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.watchlistItem.count({ where })
    ])

    return { items, total, page, limit, hasNextPage: page * limit < total }
  }

  async getWatchlistKeys(
    userId: string
  ): Promise<{ tmdbId: number; mediaType: string; status: WatchItemStatus }[]> {
    const rows = await this.prisma.watchlistItem.findMany({
      where: { userId },
      select: { tmdbId: true, mediaType: true, status: true }
    })

    // A title can sit in several of the user's lists, which would emit one key
    // per row and let the client resolve an arbitrary row's status. Collapse to
    // one key per title; WATCHED wins if rows ever disagree.
    const byKey = new Map<string, { tmdbId: number; mediaType: string; status: WatchItemStatus }>()
    for (const row of rows) {
      const key = `${row.tmdbId}-${row.mediaType}`
      const seen = byKey.get(key)
      if (!seen) {
        byKey.set(key, row)
      } else if (row.status === WatchItemStatus.WATCHED) {
        seen.status = WatchItemStatus.WATCHED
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

    const itemWhere = {
      watchlistId,
      ...(genres.length ? { genreIds: { hasSome: genres } } : {}),
      ...(query.mediaType ? { mediaType: query.mediaType } : {})
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.watchlistItem.findMany({
        where: itemWhere,
        orderBy: { [sortBy]: order },
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.watchlistItem.count({ where: itemWhere })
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
      hasNextPage: page * limit < total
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
    const watchlists = await this.prisma.watchlist.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { items: true } } }
    })
    return watchlists.map((w) => ({
      id: w.id,
      name: w.name,
      userId: w.userId,
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
      totalItems: w._count.items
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
      const owned = await this.prisma.watchlist.findMany({
        where: { id: { in: dto.watchlistIds }, userId },
        select: { id: true }
      })
      if (owned.length !== dto.watchlistIds.length) {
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

    // Grouped by media type so a movie and a show sharing a tmdbId cannot be
    // caught by the same id filter.
    const idsByMediaType = new Map<string, number[]>()
    for (const { tmdbId, mediaType } of items) {
      const ids = idsByMediaType.get(mediaType)
      if (ids) ids.push(tmdbId)
      else idsByMediaType.set(mediaType, [tmdbId])
    }

    let updated = 0
    for (const [mediaType, tmdbIds] of idsByMediaType) {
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
        if (error instanceof ConflictException) {
          result.alreadyExists.push(title)
        } else {
          this.logger.error(`Failed to import "${title}"`, error)
          result.failed.push(title)
        }
      }

      // 250ms delay to avoid TMDB rate limits
      await new Promise((resolve) => setTimeout(resolve, 250))
    }

    this.logger.log(
      `Import complete: ${result.imported} added, ${result.alreadyExists.length} already exist, ${result.failed.length} failed`
    )
    return result
  }

  private buildHeaders(token: string): Record<string, string> {
    return {
      accept: 'application/json',
      Authorization: `Bearer ${token}`
    }
  }

  private buildImageUrl(path: string | null): string | null {
    return path ? `${this.tmdbImageBase}${path}` : null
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
