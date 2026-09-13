import { GoogleGenerativeAI, type ResponseSchema } from '@google/generative-ai'
import { Injectable, Logger } from '@nestjs/common'

const MODEL = 'gemini-2.5-flash'

/**
 * Thin wrapper over Gemini so features don't each re-create the client. Every method returns
 * `null` when no key is configured or the call fails — callers supply their own fallback, which
 * is how AI features degrade throughout the app.
 */
@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name)
  private client: GoogleGenerativeAI | null | undefined

  get isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY)
  }

  private getClient(): GoogleGenerativeAI | null {
    if (this.client === undefined) {
      const key = process.env.GEMINI_API_KEY
      this.client = key ? new GoogleGenerativeAI(key) : null
    }
    return this.client
  }

  async generateText(prompt: string): Promise<string | null> {
    const client = this.getClient()
    if (!client) return null
    try {
      const result = await client.getGenerativeModel({ model: MODEL }).generateContent(prompt)
      return result.response.text().trim() || null
    } catch (err) {
      this.logger.warn(`Gemini text generation failed: ${(err as Error).message}`)
      return null
    }
  }

  async generateJson<T>(prompt: string, responseSchema: ResponseSchema): Promise<T | null> {
    const client = this.getClient()
    if (!client) return null
    try {
      const model = client.getGenerativeModel({
        model: MODEL,
        generationConfig: { responseMimeType: 'application/json', responseSchema }
      })
      const result = await model.generateContent(prompt)
      return JSON.parse(result.response.text()) as T
    } catch (err) {
      this.logger.warn(`Gemini JSON generation failed: ${(err as Error).message}`)
      return null
    }
  }
}
