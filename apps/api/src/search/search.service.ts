import {
  type Content,
  GoogleGenerativeAI,
  type Part,
  SchemaType,
  type Tool
} from '@google/generative-ai'
import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { addDaysKey, completionRate, currentStreak, indexLogs, isDayKey } from '@repo/core'
import axios from 'axios'
import { ClockService } from '../common/clock/clock.service'
import { PrismaService } from '../common/prisma/prisma.service'
import { toLogLike, toSchedule } from '../lifestyle/habits/habits.mapper'
import type { SearchCategory, SearchReference, SearchResponse } from './dto/search.dto'

// ──────────────────────────────────────────────────────────────────────────
// Tool definitions exposed to the LLM
// ──────────────────────────────────────────────────────────────────────────

const TOOLS: Tool[] = [
  {
    functionDeclarations: [
      {
        name: 'queryTasks',
        description:
          "Retrieve the user's tasks from the database. Use this when the user asks about tasks, to-dos, projects, or work items.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            status: {
              type: SchemaType.STRING,
              format: 'enum',
              enum: ['active', 'completed', 'all'],
              description: 'Filter tasks by completion status. Defaults to "active".'
            },
            priority: {
              type: SchemaType.STRING,
              format: 'enum',
              enum: ['low', 'medium', 'high'],
              description: 'Filter by task priority.'
            },
            query: {
              type: SchemaType.STRING,
              description: 'Fuzzy keyword to filter task titles by.'
            }
          }
        }
      },
      {
        name: 'queryNotes',
        description:
          "Retrieve the user's notes. Use when the user asks about notes, documents, or written content.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: {
              type: SchemaType.STRING,
              description: 'Keyword to match against note titles or tags.'
            }
          }
        }
      },
      {
        name: 'queryEmails',
        description:
          "Retrieve the user's cached emails. Use when the user asks about emails, messages, inbox, or communications.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            urgency: {
              type: SchemaType.STRING,
              format: 'enum',
              enum: ['urgent', 'normal', 'low'],
              description: 'Filter emails by AI-assigned urgency level.'
            },
            category: {
              type: SchemaType.STRING,
              format: 'enum',
              enum: ['work', 'personal', 'newsletter', 'notification', 'promotional', 'other'],
              description: 'Filter emails by AI category.'
            },
            query: {
              type: SchemaType.STRING,
              description: 'Keyword to match against email subjects or senders.'
            }
          }
        }
      },
      {
        name: 'queryWatchlist',
        description:
          "Retrieve the user's movie and TV show watchlist. Use when the user asks about movies, shows, watchlist, or media they want to watch.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            mediaType: {
              type: SchemaType.STRING,
              format: 'enum',
              enum: ['movie', 'tv'],
              description: 'Filter by media type.'
            }
          }
        }
      },
      {
        name: 'queryHabitsAndLogs',
        description:
          "Retrieve the user's active habits with their current streak, completion rate over the range, and logs. Log status is one of completed, partial (numeric habit below target), skipped (excused), or missed. Use when the user asks about habits, streaks, daily routines, or personal tracking.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            startDate: {
              type: SchemaType.STRING,
              description: 'Start date (YYYY-MM-DD) for habit log range. Defaults to 7 days ago.'
            },
            endDate: {
              type: SchemaType.STRING,
              description: 'End date (YYYY-MM-DD) for habit log range. Defaults to today.'
            }
          }
        }
      },
      {
        name: 'searchMoviesAndTv',
        description:
          'Search for movies and TV shows on TMDB. Use when the user asks for recommendations or wants details about specific titles.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: {
              type: SchemaType.STRING,
              description: 'The movie or TV show title to search for.'
            }
          },
          required: ['query']
        }
      }
    ]
  }
]

// ──────────────────────────────────────────────────────────────────────────
// Service
// ──────────────────────────────────────────────────────────────────────────

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name)
  private readonly tmdbBase = 'https://api.themoviedb.org/3'
  private readonly tmdbImageBase = 'https://image.tmdb.org/t/p/w400'

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly clock: ClockService
  ) {}

  async ask(userId: string, query: string, category?: SearchCategory): Promise<SearchResponse> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY')
    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY not set — returning fallback')
      return { answer: 'AI search is not configured. Please set GEMINI_API_KEY.', references: [] }
    }

    // The user's date, not the server's — "today" and "this week" questions depend on it.
    const today = await this.clock.todayOf(userId)
    const systemPrompt = `You are an intelligent personal assistant integrated into Omnia OS — a productivity and lifestyle app.
Today's date is ${today}.
You have access to the user's tasks, notes, emails, watchlist, and habits via function calls.
When answering, ALWAYS call the relevant functions first to gather real data before responding.
After calling functions, synthesize the data into a clear, helpful, friendly answer in markdown.
Be concise but complete. Use bullet points or short paragraphs. Reference specific items by name when possible.`

    const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
      model: 'gemini-3.8-flash',
      tools: this.filterTools(category),
      systemInstruction: systemPrompt
    })

    const contents: Content[] = [{ role: 'user', parts: [{ text: query }] }]
    const references: SearchReference[] = []

    let result = await model.generateContent({ contents })

    // Agentic loop: keep calling functions until model produces final text
    while (true) {
      const { response } = result
      const functionCalls = response.functionCalls()
      const modelContent = response.candidates?.[0]?.content
      if (!functionCalls?.length || !modelContent) break

      // Execute each requested tool call
      const toolResultParts: Part[] = []

      for (const fc of functionCalls) {
        this.logger.log(`Tool call: ${fc.name}(${JSON.stringify(fc.args)})`)
        let toolResult: unknown

        try {
          toolResult = await this.executeTool(userId, fc.name, fc.args as Record<string, unknown>)

          // Extract references from tool results
          this.extractReferences(fc.name, toolResult, references)
        } catch (err) {
          this.logger.error(`Tool ${fc.name} failed`, err)
          toolResult = { error: 'Tool call failed, no data available.' }
        }

        const functionResponse = {
          id: 'id' in fc && typeof fc.id === 'string' ? fc.id : undefined,
          name: fc.name,
          response: { result: toolResult }
        }
        toolResultParts.push({ functionResponse })
      }

      // Replay the original model parts to preserve Gemini's thought signatures.
      // The legacy chat helper sends tool results with the unsupported 'function' role.
      contents.push({ ...modelContent, role: 'model' }, { role: 'user', parts: toolResultParts })
      result = await model.generateContent({ contents })
    }

    const answer = result.response.text()

    // Deduplicate references
    const seen = new Set<string>()
    const dedupedRefs = references.filter((r) => {
      const key = `${r.type}:${r.id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    return { answer, references: dedupedRefs }
  }

  // ── Tool Dispatcher ──────────────────────────────────────────────────────

  private async executeTool(
    userId: string,
    name: string,
    args: Record<string, unknown>
  ): Promise<unknown> {
    switch (name) {
      case 'queryTasks':
        return this.toolQueryTasks(userId, args)
      case 'queryNotes':
        return this.toolQueryNotes(userId, args)
      case 'queryEmails':
        return this.toolQueryEmails(userId, args)
      case 'queryWatchlist':
        return this.toolQueryWatchlist(userId, args)
      case 'queryHabitsAndLogs':
        return this.toolQueryHabitsAndLogs(userId, args)
      case 'searchMoviesAndTv':
        return this.toolSearchMoviesAndTv(args)
      default:
        return { error: `Unknown tool: ${name}` }
    }
  }

  // ── Individual Tools ─────────────────────────────────────────────────────

  private async toolQueryTasks(userId: string, args: Record<string, unknown>) {
    const status = (args.status as string) ?? 'active'
    const priority = args.priority as string | undefined
    const query = args.query as string | undefined

    const where: Record<string, unknown> = { userId }

    if (status === 'active') {
      where.completedAt = null
    } else if (status === 'completed') {
      where.completedAt = { not: null }
    }

    if (priority) where.priority = priority

    const tasks = await this.prisma.task.findMany({
      where,
      take: 30,
      orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }],
      include: { project: { select: { name: true } } }
    })

    const filtered = query
      ? tasks.filter((t) => t.title.toLowerCase().includes(query.toLowerCase()))
      : tasks

    return filtered.map((t) => ({
      id: t.id,
      projectId: t.projectId,
      title: t.title,
      priority: t.priority,
      dueDate: t.dueDate,
      isUrgent: t.isUrgent,
      isImportant: t.isImportant,
      completedAt: t.completedAt,
      projectName: t.project?.name ?? null,
      labels: t.labels
    }))
  }

  private async toolQueryNotes(userId: string, args: Record<string, unknown>) {
    const query = args.query as string | undefined

    const notes = await this.prisma.note.findMany({
      where: { userId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      select: { id: true, title: true, tags: true, updatedAt: true }
    })

    const filtered = query
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(query.toLowerCase()) ||
            n.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
        )
      : notes

    return filtered
  }

  private async toolQueryEmails(userId: string, args: Record<string, unknown>) {
    const urgency = args.urgency as string | undefined
    const category = args.category as string | undefined
    const query = args.query as string | undefined

    const where: Record<string, unknown> = { userId }
    if (urgency) where.urgency = urgency
    if (category) where.aiCategory = category

    const emails = await this.prisma.emailCache.findMany({
      where,
      orderBy: { date: 'desc' },
      take: 20,
      select: {
        id: true,
        messageId: true,
        subject: true,
        fromEmail: true,
        fromName: true,
        snippet: true,
        date: true,
        isRead: true,
        urgency: true,
        aiCategory: true,
        aiReason: true
      }
    })

    const filtered = query
      ? emails.filter(
          (e) =>
            e.subject.toLowerCase().includes(query.toLowerCase()) ||
            e.fromEmail.toLowerCase().includes(query.toLowerCase()) ||
            (e.fromName ?? '').toLowerCase().includes(query.toLowerCase())
        )
      : emails

    return filtered
  }

  private async toolQueryWatchlist(userId: string, args: Record<string, unknown>) {
    const mediaType = args.mediaType as string | undefined

    const where: Record<string, unknown> = { userId }
    if (mediaType) where.mediaType = mediaType

    const items = await this.prisma.watchlistItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        tmdbId: true,
        mediaType: true,
        title: true,
        overview: true,
        posterUrl: true,
        voteAverage: true,
        releaseDate: true,
        genreIds: true
      }
    })

    return items
  }

  private async toolQueryHabitsAndLogs(userId: string, args: Record<string, unknown>) {
    const today = await this.clock.todayOf(userId)
    const endDate = isDayKey(args.endDate) && args.endDate <= today ? args.endDate : today
    const startDate =
      isDayKey(args.startDate) && args.startDate <= endDate
        ? args.startDate
        : addDaysKey(endDate, -6)

    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      include: {
        logs: {
          where: { date: { gte: addDaysKey(today, -400), lte: today } },
          orderBy: { date: 'desc' }
        }
      }
    })

    return habits.map((h) => {
      const schedule = toSchedule(h)
      const idx = indexLogs(h.logs.map(toLogLike))
      const rate = completionRate(schedule, idx, startDate, endDate, today)
      return {
        id: h.id,
        name: h.name,
        icon: h.icon,
        type: h.type,
        frequencyType: h.frequencyType,
        timeOfDay: h.timeOfDay,
        currentStreak: currentStreak(schedule, idx, today),
        completionRate: rate,
        logs: h.logs
          .filter((l) => l.date >= startDate && l.date <= endDate)
          .map((l) => ({ date: l.date, status: l.status, value: l.value, note: l.note }))
      }
    })
  }

  private async toolSearchMoviesAndTv(args: Record<string, unknown>) {
    const query = args.query as string
    if (!query) return { results: [] }

    try {
      const token = this.config.get<string>('TMDB_API_TOKEN')
      if (!token) return { results: [] }

      const response = await axios.get<{ results: Record<string, unknown>[] }>(
        `${this.tmdbBase}/search/multi`,
        {
          params: { query, include_adult: false, language: 'en-US', page: 1 },
          headers: { accept: 'application/json', Authorization: `Bearer ${token}` }
        }
      )

      const results = response.data.results
        .filter((item) => item.media_type !== 'person')
        .slice(0, 8)
        .map((item) => ({
          id: item.id,
          tmdbId: item.id,
          title: item.title ?? item.name ?? '',
          mediaType: item.media_type,
          overview: item.overview,
          posterUrl: item.poster_path ? `${this.tmdbImageBase}${item.poster_path}` : null,
          backdropUrl: item.backdrop_path ? `${this.tmdbImageBase}${item.backdrop_path}` : null,
          voteAverage: item.vote_average,
          voteCount: item.vote_count,
          popularity: item.popularity,
          releaseDate: item.release_date ?? item.first_air_date ?? null,
          originalLanguage: item.original_language,
          adult: item.adult,
          genreIds: item.genre_ids ?? []
        }))

      return { results }
    } catch (err) {
      this.logger.error('TMDB search failed', err)
      return { results: [] }
    }
  }

  // ── Reference Extraction ─────────────────────────────────────────────────

  private extractReferences(toolName: string, result: unknown, refs: SearchReference[]) {
    const asRecord = result as Record<string, unknown>
    if (!Array.isArray(result) && !asRecord?.results) return

    const items = Array.isArray(result) ? result : ((asRecord.results as unknown[]) ?? [])

    switch (toolName) {
      case 'queryTasks':
        for (const t of items) {
          refs.push({
            id: t.id,
            type: 'task',
            title: t.title,
            subtitle: t.projectName ? `Project: ${t.projectName}` : t.priority,
            meta: {
              projectId: t.projectId,
              priority: t.priority,
              dueDate: t.dueDate,
              isUrgent: t.isUrgent,
              isImportant: t.isImportant,
              completedAt: t.completedAt,
              labels: t.labels
            }
          })
        }
        break

      case 'queryNotes':
        for (const n of items) {
          refs.push({
            id: String(n.id),
            type: 'note',
            title: n.title,
            subtitle: n.tags?.join(', ') || undefined,
            meta: { updatedAt: n.updatedAt, tags: n.tags }
          })
        }
        break

      case 'queryEmails':
        for (const e of items) {
          refs.push({
            id: e.messageId,
            type: 'email',
            title: e.subject,
            subtitle: `From: ${e.fromName ?? e.fromEmail}`,
            meta: {
              fromEmail: e.fromEmail,
              date: e.date,
              isRead: e.isRead,
              urgency: e.urgency,
              aiCategory: e.aiCategory,
              snippet: e.snippet
            }
          })
        }
        break

      case 'queryWatchlist':
        for (const m of items) {
          refs.push({
            id: String(m.id),
            type: 'movie',
            title: m.title,
            subtitle: `${m.mediaType === 'tv' ? 'TV Show' : 'Movie'} · ⭐ ${m.voteAverage?.toFixed(1)}`,
            meta: {
              tmdbId: m.tmdbId,
              mediaType: m.mediaType,
              posterUrl: m.posterUrl,
              voteAverage: m.voteAverage,
              releaseDate: m.releaseDate
            }
          })
        }
        break

      case 'queryHabitsAndLogs':
        for (const h of items) {
          const rate = h.completionRate as { completed: number; due: number }
          refs.push({
            id: h.id,
            type: 'habit',
            title: h.name,
            subtitle: `${rate.completed}/${rate.due} this period · ${h.currentStreak.length} ${h.currentStreak.unit} streak`,
            meta: {
              frequencyType: h.frequencyType,
              timeOfDay: h.timeOfDay,
              logs: h.logs
            }
          })
        }
        break

      case 'searchMoviesAndTv':
        for (const m of items) {
          refs.push({
            id: String(m.tmdbId),
            type: 'movie',
            title: m.title,
            subtitle: `${m.mediaType === 'tv' ? 'TV Show' : 'Movie'} · ⭐ ${m.voteAverage?.toFixed(1) ?? 'N/A'}`,
            meta: {
              tmdbId: m.tmdbId,
              mediaType: m.mediaType,
              posterUrl: m.posterUrl,
              backdropUrl: m.backdropUrl,
              voteAverage: m.voteAverage,
              voteCount: m.voteCount,
              popularity: m.popularity,
              releaseDate: m.releaseDate,
              originalLanguage: m.originalLanguage,
              adult: m.adult,
              genreIds: m.genreIds,
              overview: m.overview,
              fromSearch: true
            }
          })
        }
        break
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private filterTools(category?: SearchCategory): Tool[] {
    if (!category || category === 'all') return TOOLS

    const allowed: Record<string, string[]> = {
      tasks: ['queryTasks'],
      notes: ['queryNotes'],
      emails: ['queryEmails'],
      lifestyle: ['queryWatchlist', 'queryHabitsAndLogs', 'searchMoviesAndTv']
    }

    const allowedNames = allowed[category] ?? []
    const baseTool = TOOLS[0] as { functionDeclarations: { name: string }[] }

    return [
      {
        functionDeclarations: baseTool.functionDeclarations?.filter((fd) =>
          allowedNames.includes(fd.name)
        )
      } as Tool
    ]
  }
}
