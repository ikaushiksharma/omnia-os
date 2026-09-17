import { CodeHighlightNode, CodeNode } from '@lexical/code'
import { AutoLinkNode, LinkNode } from '@lexical/link'
import { ListItemNode, ListNode } from '@lexical/list'
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode'
import { HeadingNode, QuoteNode } from '@lexical/rich-text'
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table'
import type { Klass, LexicalNode } from 'lexical'
import { CalcBlockNode, CalcLineNode } from './nodes/calc-node'
import { WikilinkNode } from './nodes/wikilink-node'

/** Every node type the note schema can contain. Anything missing here throws on load. */
export const NOTE_NODES: Klass<LexicalNode>[] = [
  HeadingNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  CodeNode,
  CodeHighlightNode,
  LinkNode,
  AutoLinkNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  HorizontalRuleNode,
  CalcBlockNode,
  CalcLineNode,
  WikilinkNode
]

// Lexical renders <strong>, <em>, <code>, <mark>, <sub> and <sup> itself; the rest of the
// styling hangs off these class names (see packages/ui/src/styles/lexical.css).
export const NOTE_THEME = {
  paragraph: 'editor-paragraph',
  quote: 'editor-quote',
  heading: {
    h1: 'editor-h1',
    h2: 'editor-h2',
    h3: 'editor-h3',
    h4: 'editor-h4',
    h5: 'editor-h4',
    h6: 'editor-h4'
  },
  text: {
    underline: 'editor-underline',
    strikethrough: 'editor-strikethrough',
    underlineStrikethrough: 'editor-underline-strikethrough'
  },
  link: 'editor-link',
  hashtag: 'editor-hashtag',
  list: {
    ul: 'editor-ul',
    ol: 'editor-ol',
    checklist: 'editor-checklist',
    listitem: 'editor-listitem',
    listitemChecked: 'editor-listitem-checked',
    listitemUnchecked: 'editor-listitem-unchecked',
    nested: { listitem: 'editor-nested-listitem' }
  },
  table: 'editor-table',
  tableRow: 'editor-table-row',
  tableCell: 'editor-table-cell',
  tableCellHeader: 'editor-table-cell-header',
  tableSelected: 'editor-table-selected',
  tableCellSelected: 'editor-table-cell-selected',
  hr: 'editor-hr',
  hrSelected: 'editor-hr-selected',
  code: 'editor-code',
  // Prism token types → class names the stylesheet colours.
  codeHighlight: Object.fromEntries(
    [
      'atrule',
      'attr',
      'boolean',
      'builtin',
      'cdata',
      'char',
      'class',
      'class-name',
      'comment',
      'constant',
      'deleted',
      'doctype',
      'entity',
      'function',
      'important',
      'inserted',
      'keyword',
      'namespace',
      'number',
      'operator',
      'prolog',
      'property',
      'punctuation',
      'regex',
      'selector',
      'string',
      'symbol',
      'tag',
      'url',
      'variable'
    ].map((token) => [token, `token-${token}`])
  )
}
