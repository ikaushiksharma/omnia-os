import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common'
import type { Request, Response } from 'express'

/**
 * ValidationPipe puts the useful part ("property userId should not exist") in the response
 * body's `message` array, leaving `exception.message` as a generic "Bad Request Exception".
 */
function describe(exception: HttpException): string {
  const body = exception.getResponse()
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const m = (body as { message: unknown }).message
    if (Array.isArray(m)) return m.join('; ')
    if (typeof m === 'string') return m
  }
  return exception.message
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR

    const message =
      exception instanceof HttpException ? describe(exception) : 'Internal server error'

    // Client errors are expected traffic; only server errors deserve a stack trace.
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} → ${status}: ${message}`,
        exception instanceof Error ? exception.stack : undefined
      )
    } else {
      this.logger.warn(`${request.method} ${request.url} → ${status}: ${message}`)
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      path: request.url
    })
  }
}
