/**
 * Emoji data, loaded on demand (~260 KB) so it never lands in the main bundle.
 *
 * The picker inserts the literal character, which is what search, Markdown export and plain-text
 * extraction all want. Notes written by the old TipTap editor store `{type: "emoji", attrs:
 * {name}}` instead, so the name → character direction is kept to resolve those on open.
 */

export interface EmojiEntry {
  emoji: string
  name: string
  keywords: string[]
}

let entries: EmojiEntry[] | null = null
let byName: Map<string, string> | null = null
let loading: Promise<void> | null = null

export function loadEmoji(): Promise<void> {
  loading ??= import('emojilib').then(({ default: data }) => {
    const list: EmojiEntry[] = []
    const index = new Map<string, string>()
    for (const [emoji, keywords] of Object.entries(data)) {
      const [name = emoji, ...rest] = keywords
      list.push({ emoji, name, keywords: rest })
      // First writer wins, so an emoji's canonical name beats another's loose keyword.
      for (const key of keywords) if (!index.has(key)) index.set(key, emoji)
    }
    entries = list
    byName = index
  })
  return loading
}

export function isEmojiLoaded(): boolean {
  return entries !== null
}

export function emojiEntries(): EmojiEntry[] {
  return entries ?? []
}

/** The character for a shortcode, or `null` while the data is still loading or on a miss. */
export function emojiChar(name: string): string | null {
  return byName?.get(name) ?? null
}
