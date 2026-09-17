# Notes editor: TipTap → Lexical

## What is actually TipTap-bound

`packages/core/src/notes/` is framework-free — it imports nothing from TipTap. What it does is
define the *document format*: `DocNode` is ProseMirror JSON, and `plain-text.ts`,
`wikilinks.ts`, `templates.ts` and `constants.ts` all read and write that shape.

The TipTap React code lives in `apps/web/components/productivity/notes/editor/`.

## The one decision that shapes everything else

The stored format stays ProseMirror JSON. It is not just the editor's business:

- `apps/api` validates it (`isDocNode`), and derives `plainText`, `excerpt` and `wordCount`
  from it on every write (search, list excerpts, word counts).
- The note graph and backlinks come from `extractWikilinkIds` walking it.
- Every version-history snapshot, every JSON export file, and every note template is that shape.

So Lexical is swapped in *behind* a converter at the editor boundary:

    DB / API  ──PM JSON──▶  pmToLexical  ──▶  Lexical editor state
    DB / API  ◀──PM JSON──  lexicalToPm  ◀──  Lexical editor state

No database migration, no API change, no version-history rewrite, old exports still import.
The converters are the load-bearing piece of this migration and get their own tests.

## Steps

1. **Dependencies.** Add `lexical` + the sub-packages actually imported. Drop every `@tiptap/*`
   and `lowlight` (Lexical's code node highlights with Prism). Add `emojilib` for the emoji
   dataset that `@tiptap/extension-emoji` used to supply.

2. **`editor/doc/` — the converters.** Built against the live node tree (`$createParagraphNode`,
   `$getRoot()`), not against Lexical's serialized JSON, so they don't break on internal
   serialization changes. Mapping:

   | ProseMirror                         | Lexical                                      |
   |-------------------------------------|----------------------------------------------|
   | `doc`                               | root                                         |
   | `paragraph` / `heading{level}`      | `ParagraphNode` / `HeadingNode('h1'…'h4')`   |
   | `attrs.textAlign`                   | element format                               |
   | `bulletList` / `orderedList`        | `ListNode('bullet' / 'number')`              |
   | `taskList` + `taskItem{checked}`    | `ListNode('check')` + checked `ListItemNode` |
   | `blockquote`                        | `QuoteNode`                                  |
   | `codeBlock{language}`               | `CodeNode(language)`                         |
   | `calcBlock`                         | `CalcBlockNode` + one `CalcLineNode` per line|
   | `horizontalRule` / `hardBreak`      | `HorizontalRuleNode` / `LineBreakNode`       |
   | `table`/`tableRow`/`tableHeader`/`tableCell` | `TableNode`/`TableRowNode`/`TableCellNode` |
   | `wikilink{noteId,label}`            | `WikilinkNode`                               |
   | marks bold/italic/underline/strike/code/highlight | text format bits             |
   | mark `link{href}`                   | `LinkNode`                                   |
   | `emoji{name}`                       | the literal character (see note below)       |

3. **Custom nodes** (`editor/nodes/`): `WikilinkNode` (inline `DecoratorNode` rendering the
   target's *live* title, same as the old node view) and `CalcBlockNode`/`CalcLineNode`.

   Calc results stay out of the document, as before. In ProseMirror they were widget
   decorations; Lexical has no decoration API, so each line is its own node and its result is
   written to a `data-result` attribute rendered with CSS `content: attr(...)`. The caret never
   sees it and saved notes still contain only what was typed.

4. **Plugins** (`editor/plugins/`): per-node placeholder, calc evaluation, find & replace,
   the three typeaheads (`/`, `[[`, `:`), editor shortcuts (⌘S/⌘F/⌘K, ↑ to the title), the
   editor↔page bridge, and the selection guard.

   Find & replace has no Lexical equivalent and is reimplemented: matches are found across text
   nodes per block, and highlighted with an absolutely-positioned overlay built from DOM client
   rects — highlights never enter the document, so they can't be saved or undone.

5. **Chrome.** `note-editor.tsx` becomes a `LexicalComposer`. The toolbar, bubble menu, find bar
   and suggestion list keep their markup, accessibility behaviour and `@repo/ui` components;
   only the editor calls behind them change.

6. **Markdown** via `@lexical/markdown`, with custom transformers for wikilinks (`[[Title]]`,
   Obsidian-compatible), calc blocks (` ```calc `) and GFM tables.

7. **Autosave** keeps its whole pipeline; `bindEditor` now takes a `LexicalEditor` and reads the
   document through `lexicalToPm`.

8. **CSS.** `packages/ui/src/styles/tiptap.css` → `lexical.css`. Lexical's `theme` config maps
   node types to class names, so it emits the class names the existing rules already use. Code
   highlighting switches from highlight.js class names to Prism token names.

9. **Tests.** The existing editor spec is ported to Lexical, plus round-trip tests for the
   converters over every node type.

## Known behaviour changes

- **Emoji.** TipTap stored `{type: "emoji", attrs: {name}}` and resolved the character from its
  bundled GitHub emoji set. The picker now inserts the literal character as text, which is what
  search, Markdown export and plain-text extraction all wanted anyway. Emoji nodes in existing
  notes are resolved to their character when the note is opened, so they convert on next save.
  The dataset is `emojilib` (1,914 emoji), loaded on demand so it stays out of the main bundle.
- **Code languages.** lowlight's ~35 languages become Prism's default set.
- **Tab.** TipTap bound Tab for list nesting. It still nests list items, but outside a list Tab
  is left alone as a focus key, so the editor no longer traps keyboard users.
- **Blockquotes.** Lexical quotes hold inline content, so a quote of several paragraphs comes
  back as one quote with line breaks. It is stable from the first save onwards.

## Result

All of it is in place and verified:

- `bun run check-types`, `bun run lint` and `bun run build` pass across every package.
- 48 web tests pass, up from 30. Alongside the ported unit tests there is a suite that mounts the
  real editor and checks that a stored note renders, round-trips, exports and imports Markdown,
  ignores programmatic writes, and that the toolbar and find & replace drive it correctly.
- The API is untouched: 21 tests pass there, and the one failing suite
  (`app.controller.spec.ts`, which Jest cannot parse) was already failing beforehand.

One test-only fix came with it: `apps/web/vitest.config.ts` now pins `react`/`react-dom` to a
single copy. Radix resolves its own React in this workspace, and two Reacts break every hook as
soon as a test renders a `@repo/ui` component. Next already dedupes them when it bundles.
