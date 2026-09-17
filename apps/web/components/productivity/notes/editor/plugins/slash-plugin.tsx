'use client'

import { $isCodeNode } from '@lexical/code'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  LexicalTypeaheadMenuPlugin,
  type TriggerFn,
  useBasicTypeaheadTriggerMatch
} from '@lexical/react/LexicalTypeaheadMenuPlugin'
import { $getSelection, $isRangeSelection } from 'lexical'
import { useCallback, useMemo, useState } from 'react'
import { $isCalcBlockNode } from '../nodes/calc-node'
import { SlashMenu } from '../suggestion/menus'
import { ItemOption, menuRenderer } from '../suggestion/typeahead'
import { filterSlashItems, type SlashItem } from './slash-items'

/** "/" opens the block menu anywhere except inside code or a calculation, where it is just a slash. */
export function SlashPlugin() {
  const [editor] = useLexicalComposerContext()
  const [query, setQuery] = useState<string | null>(null)
  const basicTrigger = useBasicTypeaheadTriggerMatch('/', { minLength: 0 })

  const options = useMemo(
    () => filterSlashItems(query ?? '').map((item) => new ItemOption(item, item.id)),
    [query]
  )

  const triggerFn: TriggerFn = useCallback(
    (text, currentEditor) => {
      const match = basicTrigger(text, currentEditor)
      if (!match) return null
      const inCode = currentEditor.getEditorState().read(() => {
        const selection = $getSelection()
        if (!$isRangeSelection(selection)) return true
        const block = selection.anchor.getNode().getTopLevelElement()
        return $isCodeNode(block) || $isCalcBlockNode(block)
      })
      return inCode ? null : match
    },
    [basicTrigger]
  )

  return (
    <LexicalTypeaheadMenuPlugin<ItemOption<SlashItem>>
      options={options}
      onQueryChange={setQuery}
      triggerFn={triggerFn}
      anchorClassName="note-typeahead"
      onSelectOption={(option, nodeToRemove, closeMenu) => {
        editor.update(() => nodeToRemove?.remove())
        closeMenu()
        option.item.run(editor)
      }}
      menuRenderFn={menuRenderer<SlashItem>((props) => <SlashMenu {...props} />)}
    />
  )
}
