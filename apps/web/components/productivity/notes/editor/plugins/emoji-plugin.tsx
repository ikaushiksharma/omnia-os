'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  LexicalTypeaheadMenuPlugin,
  useBasicTypeaheadTriggerMatch
} from '@lexical/react/LexicalTypeaheadMenuPlugin'
import { fuzzyFilter } from '@repo/core'
import { $createTextNode } from 'lexical'
import { useMemo, useState } from 'react'
import { type EmojiEntry, emojiEntries, isEmojiLoaded, loadEmoji } from '../doc'
import { EmojiMenu } from '../suggestion/menus'
import { ItemOption, menuRenderer } from '../suggestion/typeahead'

const RESULTS = 8

/** ":" opens the emoji picker, which inserts the character itself. */
export function EmojiPlugin() {
  const [editor] = useLexicalComposerContext()
  const [query, setQuery] = useState<string | null>(null)
  const [ready, setReady] = useState(isEmojiLoaded)
  const triggerFn = useBasicTypeaheadTriggerMatch(':', { minLength: 0 })

  const options = useMemo(() => {
    if (!ready) return []
    const entries = emojiEntries()
    const found = query
      ? fuzzyFilter(entries, query, (e) => [e.name, ...e.keywords].join(' '), RESULTS)
      : entries.slice(0, RESULTS)
    return found.map((entry) => new ItemOption(entry, entry.emoji))
  }, [query, ready])

  return (
    <LexicalTypeaheadMenuPlugin<ItemOption<EmojiEntry>>
      options={options}
      anchorClassName="note-typeahead"
      onQueryChange={(next) => {
        setQuery(next)
        // The dataset is ~260 KB; it is only fetched once someone reaches for it.
        if (next !== null && !isEmojiLoaded()) void loadEmoji().then(() => setReady(true))
      }}
      triggerFn={triggerFn}
      onSelectOption={(option, nodeToRemove, closeMenu) => {
        editor.update(() => {
          const emoji = $createTextNode(option.item.emoji)
          if (nodeToRemove) nodeToRemove.replace(emoji)
          emoji.select()
        })
        closeMenu()
      }}
      menuRenderFn={menuRenderer<EmojiEntry>((props) => <EmojiMenu {...props} />)}
    />
  )
}
