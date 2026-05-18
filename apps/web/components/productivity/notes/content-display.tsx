"use client";
import React, { useRef, useCallback, useState, useEffect } from "react";
import { useEditor, EditorContent, useEditorState, type JSONContent, Editor } from "@tiptap/react";
import { get, set, del } from "idb-keyval";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table";
import { TableHeader } from "@tiptap/extension-table";
import { TableCell } from "@tiptap/extension-table";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Color from "@tiptap/extension-color";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Superscript from "@tiptap/extension-superscript";
import Subscript from "@tiptap/extension-subscript";
import Placeholder from "@tiptap/extension-placeholder";
import { all, createLowlight } from "lowlight";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import {
  Undo,
  Redo,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Underline as UnderlineIcon,
  Link as LinkIcon,
  List,
  ListOrdered,
  ListChecks,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ChevronDown,
  Highlighter,
  Table as TableIcon,
  Superscript as SuperscriptIcon,
  Subscript as SubscriptIcon,
  SquareCode,
  Quote,
  Search,
  Minus,
  Indent,
  Outdent,
  Pilcrow,
} from "lucide-react";

const DEBOUNCE_MS = 5_000;
const lowlight = createLowlight(all);

interface RichTextEditorProps {
  noteId: number;
  content?: JSONContent;
  onUpdate: ({ content }: { content: JSONContent }) => void;
}

type SyncStatus = "idle" | "draft" | "syncing" | "synced";

// ── Search bar component ─────────────────────────────────────────────────────
function SearchBar({ editor }: { editor: ReturnType<typeof useEditor> }) {
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  if (!editor) return null;

  const doFind = () => {
    const text = editor.getText();
    const idx = text.indexOf(find);
    if (idx === -1 || !find) return;
    // Simple highlight — just select first match via setTextSelection
    const { doc } = editor.state;
    let pos = 0;
    let found = -1;
    doc.descendants((node, nodePos) => {
      if (found !== -1) return false;
      if (node.isText && node.text) {
        const i = node.text.indexOf(find);
        if (i !== -1) {
          found = nodePos + i;
          return false;
        }
        pos += node.nodeSize;
      }
    });
    if (found !== -1) {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: found + 1, to: found + 1 + find.length })
        .run();
    }
  };

  const doReplace = () => {
    if (!find) return;
    const { state, dispatch } = editor.view;
    const { doc, tr } = state;
    let replaced = false;
    doc.descendants((node, pos) => {
      if (replaced || !node.isText || !node.text) return;
      const idx = node.text.indexOf(find);
      if (idx !== -1) {
        tr.insertText(replace, pos + idx + 1, pos + idx + 1 + find.length);
        replaced = true;
      }
    });
    if (replaced) dispatch(tr);
  };

  return (
    <div className="flex items-center gap-1 px-2 py-1 bg-muted/30 border-b text-xs flex-wrap">
      <input
        className="h-6 px-2 rounded border bg-background text-foreground text-xs outline-none focus:ring-1 focus:ring-ring"
        placeholder="Find…"
        value={find}
        onChange={(e) => setFind(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && doFind()}
      />
      <input
        className="h-6 px-2 rounded border bg-background text-foreground text-xs outline-none focus:ring-1 focus:ring-ring"
        placeholder="Replace…"
        value={replace}
        onChange={(e) => setReplace(e.target.value)}
      />
      <button
        className="h-6 px-2 rounded bg-muted hover:bg-accent text-foreground text-xs"
        onClick={doFind}
        type="button"
      >
        Find
      </button>
      <button
        className="h-6 px-2 rounded bg-muted hover:bg-accent text-foreground text-xs"
        onClick={doReplace}
        type="button"
      >
        Replace
      </button>
    </div>
  );
}

// ── Toolbar button helper ─────────────────────────────────────────────────────
function TB({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`size-7 p-0 hover:bg-accent ${
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </Button>
  );
}

// ── Separator ─────────────────────────────────────────────────────────────────
function Sep() {
  return <div className="w-px h-5 bg-border mx-0.5 shrink-0" />;
}

// ── Main component ─────────────────────────────────────────────────────────────
const RichTextEditor = ({ noteId, content, onUpdate }: RichTextEditorProps) => {
  const idbKey = `note-draft-${noteId}`;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [showSearch, setShowSearch] = useState(false);
  const [codeViewMode, setCodeViewMode] = useState(false);
  const [rawHtml, setRawHtml] = useState("");
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const linkInputRef = useRef<HTMLInputElement>(null);
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  const handleEditorUpdate = useCallback(
    async (json: JSONContent) => {
      await set(idbKey, json);
      setSyncStatus("draft");
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        setSyncStatus("syncing");
        onUpdateRef.current({ content: json });
        await del(idbKey);
        setSyncStatus("synced");
        setTimeout(() => setSyncStatus("idle"), 2000);
      }, DEBOUNCE_MS);
    },
    [idbKey],
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Disable StarterKit's basic codeBlock so CodeBlockLowlight takes over
        codeBlock: false,
      }),
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      CodeBlockLowlight.configure({ lowlight }),
      TextStyleKit,
      Color,
      Superscript,
      Subscript,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    immediatelyRender: false,
    autofocus: true,
    editable: true,
    injectCSS: false,
    onUpdate: ({ editor }) => {
      void handleEditorUpdate(editor.getJSON());
    },
    content: content ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    },
  });

  // Restore IDB draft on mount
  useEffect(() => {
    get<JSONContent>(idbKey).then((draft) => {
      if (draft && editor) {
        editor.commands.setContent(draft, { emitUpdate: false });
        setSyncStatus("draft");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const s = useEditorState({
    editor,
    selector: (ctx) => {
      if (!ctx.editor) return {} as Record<string, boolean>;
      const e = ctx.editor;
      return {
        isBold: e.isActive("bold"),
        isItalic: e.isActive("italic"),
        isUnderline: e.isActive("underline"),
        isStrike: e.isActive("strike"),
        isCode: e.isActive("code"),
        isHighlight: e.isActive("highlight"),
        isLink: e.isActive("link"),
        isBullet: e.isActive("bulletList"),
        isOrdered: e.isActive("orderedList"),
        isTask: e.isActive("taskList"),
        isBlockquote: e.isActive("blockquote"),
        isCodeBlock: e.isActive("codeBlock"),
        isH1: e.isActive("heading", { level: 1 }),
        isH2: e.isActive("heading", { level: 2 }),
        isH3: e.isActive("heading", { level: 3 }),
        isH4: e.isActive("heading", { level: 4 }),
        isAlignLeft: e.isActive({ textAlign: "left" }),
        isAlignCenter: e.isActive({ textAlign: "center" }),
        isAlignRight: e.isActive({ textAlign: "right" }),
        isAlignJustify: e.isActive({ textAlign: "justify" }),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  }) as Record<string, boolean>;

  const getBlockLabel = () => {
    if (s?.isH1) return "H1";
    if (s?.isH2) return "H2";
    if (s?.isH3) return "H3";
    if (s?.isH4) return "H4";
    return "¶";
  };

  const openLinkPopover = () => {
    if (s?.isLink) {
      // If cursor is on a link, pre-fill its href
      const href = editor?.getAttributes("link").href ?? "";
      setLinkUrl(href);
    } else {
      setLinkUrl("");
    }
    setLinkPopoverOpen(true);
    // Focus the input after render
    setTimeout(() => linkInputRef.current?.focus(), 0);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (!url) {
      editor?.chain().focus().unsetLink().run();
    } else {
      const href = url.startsWith("http") ? url : `https://${url}`;
      editor?.chain().focus().setLink({ href }).run();
    }
    setLinkPopoverOpen(false);
  };

  const closeLinkPopover = () => {
    setLinkPopoverOpen(false);
    editor?.commands.focus();
  };

  const insertTable = () => {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const toggleCodeView = () => {
    if (!editor) return;
    if (!codeViewMode) {
      setRawHtml(editor.getHTML());
      setCodeViewMode(true);
    } else {
      editor.commands.setContent(rawHtml, { emitUpdate: true });
      setCodeViewMode(false);
    }
  };

  return (
    <div className="w-full max-w-7xl bg-card text-card-foreground rounded-lg overflow-hidden border">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-muted/50 border-b flex-wrap">
        {/* History */}
        <TB
          title="Undo (⌘Z)"
          onClick={() => editor?.chain().focus().undo().run()}
          disabled={!s?.canUndo}
        >
          <Undo className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Redo (⌘⇧Z)"
          onClick={() => editor?.chain().focus().redo().run()}
          disabled={!s?.canRedo}
        >
          <Redo className="h-3.5 w-3.5" />
        </TB>

        <Sep />

        {/* Block type */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 text-muted-foreground hover:text-foreground hover:bg-accent gap-1 text-xs font-mono"
            >
              {getBlockLabel()}
              <ChevronDown className="h-2.5 w-2.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border">
            {([1, 2, 3, 4] as const).map((lvl) => (
              <DropdownMenuItem
                key={lvl}
                onClick={() => editor?.chain().focus().toggleHeading({ level: lvl }).run()}
              >
                Heading {lvl}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onClick={() => editor?.chain().focus().setParagraph().run()}>
              <Pilcrow className="h-3.5 w-3.5 mr-2" /> Paragraph
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Sep />

        {/* Inline formatting */}
        <TB
          title="Bold (⌘B)"
          active={s?.isBold}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Italic (⌘I)"
          active={s?.isItalic}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Underline (⌘U)"
          active={s?.isUnderline}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Strikethrough"
          active={s?.isStrike}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Inline code"
          active={s?.isCode}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        >
          <Code className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Highlight"
          active={s?.isHighlight}
          onClick={() => editor?.chain().focus().toggleHighlight().run()}
        >
          <Highlighter className="h-3.5 w-3.5" />
        </TB>
        <TB title="Superscript" onClick={() => editor?.chain().focus().toggleSuperscript().run()}>
          <SuperscriptIcon className="h-3.5 w-3.5" />
        </TB>
        <TB title="Subscript" onClick={() => editor?.chain().focus().toggleSubscript().run()}>
          <SubscriptIcon className="h-3.5 w-3.5" />
        </TB>

        <Sep />

        {/* Text color */}
        <label
          title="Text color"
          className="relative size-7 flex items-center justify-center rounded hover:bg-accent cursor-pointer text-muted-foreground hover:text-foreground"
        >
          <span className="text-[10px] font-bold leading-none">A</span>
          <input
            type="color"
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
          />
        </label>

        <Sep />

        {/* Link */}
        <div className="relative">
          <TB title="Link (⌘K)" active={s?.isLink || linkPopoverOpen} onClick={openLinkPopover}>
            <LinkIcon className="h-3.5 w-3.5" />
          </TB>

          {linkPopoverOpen && (
            <>
              {/* Backdrop to close on outside click */}
              <div className="fixed inset-0 z-40" role="none" onClick={closeLinkPopover} />
              {/* Popover panel */}
              <div className="absolute left-0 top-full mt-1.5 z-50 flex items-center gap-1.5 rounded-md border bg-popover p-1.5 shadow-lg">
                <LinkIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <input
                  ref={linkInputRef}
                  type="url"
                  placeholder="https://"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyLink();
                    }
                    if (e.key === "Escape") closeLinkPopover();
                  }}
                  className="h-7 w-52 rounded border bg-background/30 px-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
                />
                {s?.isLink && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                    onClick={() => {
                      editor?.chain().focus().unsetLink().run();
                      setLinkPopoverOpen(false);
                    }}
                  >
                    Remove
                  </Button>
                )}
                <Button size="sm" className="h-7 px-2 text-xs" onClick={applyLink}>
                  Apply
                </Button>
              </div>
            </>
          )}
        </div>

        <Sep />

        {/* Lists */}
        <TB
          title="Bullet list"
          active={s?.isBullet}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Ordered list"
          active={s?.isOrdered}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Task list"
          active={s?.isTask}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
        >
          <ListChecks className="h-3.5 w-3.5" />
        </TB>

        <Sep />

        {/* Indent */}
        <TB title="Indent" onClick={() => editor?.chain().focus().sinkListItem("listItem").run()}>
          <Indent className="h-3.5 w-3.5" />
        </TB>
        <TB title="Outdent" onClick={() => editor?.chain().focus().liftListItem("listItem").run()}>
          <Outdent className="h-3.5 w-3.5" />
        </TB>

        <Sep />

        {/* Alignment */}
        <TB
          title="Align left"
          active={s?.isAlignLeft}
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Align center"
          active={s?.isAlignCenter}
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Align right"
          active={s?.isAlignRight}
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        >
          <AlignRight className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Justify"
          active={s?.isAlignJustify}
          onClick={() => editor?.chain().focus().setTextAlign("justify").run()}
        >
          <AlignJustify className="h-3.5 w-3.5" />
        </TB>

        <Sep />

        {/* Block-level nodes */}
        <TB
          title="Blockquote"
          active={s?.isBlockquote}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Code block"
          active={s?.isCodeBlock}
          onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
        >
          <SquareCode className="h-3.5 w-3.5" />
        </TB>
        <TB
          title="Horizontal rule"
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-3.5 w-3.5" />
        </TB>

        <Sep />

        {/* Table */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 text-muted-foreground hover:text-foreground hover:bg-accent gap-0.5"
            >
              <TableIcon className="h-3.5 w-3.5" />
              <ChevronDown className="h-2.5 w-2.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-popover border">
            <DropdownMenuItem onClick={insertTable}>Insert table (3×3)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor?.chain().focus().addColumnAfter().run()}>
              Add column after
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor?.chain().focus().deleteColumn().run()}>
              Delete column
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor?.chain().focus().addRowAfter().run()}>
              Add row after
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor?.chain().focus().deleteRow().run()}>
              Delete row
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor?.chain().focus().deleteTable().run()}>
              Delete table
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Sync status */}
        {syncStatus !== "idle" && (
          <span
            className={`mr-1 text-[10px] font-medium ${
              syncStatus === "draft"
                ? "text-amber-500"
                : syncStatus === "syncing"
                  ? "text-blue-500"
                  : "text-green-500"
            }`}
          >
            {syncStatus === "draft" && "Drafting…"}
            {syncStatus === "syncing" && "Syncing…"}
            {syncStatus === "synced" && "✓ Saved"}
          </span>
        )}

        {/* Code view toggle */}
        <TB title="Code view (raw HTML)" active={codeViewMode} onClick={toggleCodeView}>
          <Code className="h-3.5 w-3.5" />
        </TB>

        {/* Search toggle */}
        <TB title="Find & replace" active={showSearch} onClick={() => setShowSearch((v) => !v)}>
          <Search className="h-3.5 w-3.5" />
        </TB>
      </div>

      {/* Search bar */}
      {showSearch && <SearchBar editor={editor as Editor} />}

      {/* Editor */}
      {codeViewMode ? (
        <div className="min-h-96 p-4 bg-muted/30">
          <textarea
            className="w-full min-h-96 bg-transparent text-sm font-mono text-foreground outline-none resize-none"
            value={rawHtml}
            onChange={(e) => setRawHtml(e.target.value)}
          />
        </div>
      ) : (
        <div className="tiptap-editor min-h-96 p-6 bg-card">
          <EditorContent editor={editor} />
        </div>
      )}
    </div>
  );
};

export default RichTextEditor;
