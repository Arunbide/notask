"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Star,
  MoreHorizontal,
  Bold,
  Italic,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Minus,
  RotateCcw,
  RotateCw,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn, formatRelativeDate } from "@/lib/utils";
import type { Page } from "@/types";
import { requestJson } from "@/lib/client-api";

const EMOJI_OPTIONS = ["📄", "📝", "💡", "🎯", "📊", "🚀", "✅", "📋", "🔖", "💼", "🎨", "🔍"];

interface PageEditorClientProps {
  page: Page;
}

function parsePageContent(content: string | null) {
  if (!content) return undefined;
  try {
    return JSON.parse(content);
  } catch {
    return undefined;
  }
}

export function PageEditorClient({ page }: PageEditorClientProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(page.title);
  const [icon, setIcon] = useState(page.icon ?? "📄");
  const [isFavorite, setIsFavorite] = useState(page.isFavorite);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const updateMutation = useMutation({
    mutationFn: (data: Partial<Page>) =>
      requestJson<{ updated: number }>(`/api/workspaces/${page.workspaceId}/pages/${page.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      setSaving(false);
      setLastSaved(new Date());
      queryClient.invalidateQueries({ queryKey: ["pages", page.workspaceId] });
    },
    onError: (error) => {
      setSaving(false);
      toast.error(error.message);
    },
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === "heading") return "Heading";
          return "Type '/' for commands, or start writing...";
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TextStyle,
      Color,
    ],
    content: parsePageContent(page.content),
    editorProps: {
      attributes: {
        class: "prose prose-sm sm:prose-base max-w-none focus:outline-none min-h-[500px]",
      },
    },
    onUpdate: ({ editor }) => {
      clearTimeout(saveTimeout.current);
      setSaving(true);
      saveTimeout.current = setTimeout(() => {
        updateMutation.mutate({ content: JSON.stringify(editor.getJSON()) });
      }, 1000);
    },
  });

  useEffect(() => {
    return () => clearTimeout(saveTimeout.current);
  }, []);

  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
    clearTimeout(saveTimeout.current);
    setSaving(true);
    saveTimeout.current = setTimeout(() => {
      updateMutation.mutate({ title: newTitle });
    }, 800);
  }, [updateMutation]);

  function handleIconSelect(emoji: string) {
    setIcon(emoji);
    setShowEmojiPicker(false);
    updateMutation.mutate({ icon: emoji });
  }

  function handleFavoriteToggle() {
    const newVal = !isFavorite;
    setIsFavorite(newVal);
    updateMutation.mutate({ isFavorite: newVal });
    toast.success(newVal ? "Added to favorites" : "Removed from favorites");
  }

  if (!editor) return null;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="border-b border-border px-4 py-2 flex items-center gap-1 flex-wrap flex-shrink-0">
        <ToolbarButton
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("code")}
          onClick={() => editor.chain().focus().toggleCode().run()}
          title="Inline Code"
        >
          <Code className="w-3.5 h-3.5" />
        </ToolbarButton>

        <div className="w-px h-4 bg-border mx-1" />

        <ToolbarButton
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          title="Heading 1"
        >
          <Heading1 className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Heading 2"
        >
          <Heading2 className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          title="Heading 3"
        >
          <Heading3 className="w-3.5 h-3.5" />
        </ToolbarButton>

        <div className="w-px h-4 bg-border mx-1" />

        <ToolbarButton
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("taskList")}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          title="Task List"
        >
          <CheckSquare className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          title="Blockquote"
        >
          <Quote className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          title="Code Block"
        >
          <Code className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={false}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          title="Divider"
        >
          <Minus className="w-3.5 h-3.5" />
        </ToolbarButton>

        <div className="w-px h-4 bg-border mx-1" />

        <ToolbarButton
          active={false}
          onClick={() => editor.chain().focus().undo().run()}
          title="Undo"
          disabled={!editor.can().undo()}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </ToolbarButton>
        <ToolbarButton
          active={false}
          onClick={() => editor.chain().focus().redo().run()}
          title="Redo"
          disabled={!editor.can().redo()}
        >
          <RotateCw className="w-3.5 h-3.5" />
        </ToolbarButton>

        {/* Save status */}
        <div className="ml-auto flex items-center gap-2">
          {saving ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" /> Saving...
            </span>
          ) : lastSaved ? (
            <span className="text-xs text-muted-foreground">
              Saved {formatRelativeDate(lastSaved)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Page content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-8 py-10">
          {/* Icon */}
          <div className="relative mb-4">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="pressable text-5xl hover:bg-accent rounded-lg p-2 transition-colors"
              title="Change icon"
            >
              {icon}
            </button>
            {showEmojiPicker && (
              <div className="absolute top-full left-0 mt-1 bg-popover border border-border rounded-xl shadow-lg p-3 z-20 grid grid-cols-6 gap-1">
                {EMOJI_OPTIONS.map((e) => (
                  <button
                    key={e}
                    onClick={() => handleIconSelect(e)}
                    className={cn("pressable text-xl p-1.5 rounded hover:bg-accent transition-colors", icon === e && "bg-accent")}
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Page actions */}
          <div className="flex items-center gap-2 mb-4 opacity-0 hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleFavoriteToggle}
              className={cn("h-7 text-xs gap-1.5", isFavorite && "text-yellow-600")}
            >
              <Star className={cn("w-3.5 h-3.5", isFavorite && "fill-yellow-500")} />
              {isFavorite ? "Favorited" : "Add to favorites"}
            </Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs">
              <MoreHorizontal className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Title */}
          <textarea
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Untitled"
            className="w-full text-4xl font-bold text-foreground bg-transparent resize-none outline-none border-none p-0 mb-6 leading-tight placeholder:text-muted-foreground/40 transition-colors focus:text-foreground"
            rows={1}
            style={{ height: "auto" }}
            onInput={(e) => {
              const el = e.target as HTMLTextAreaElement;
              el.style.height = "auto";
              el.style.height = el.scrollHeight + "px";
            }}
          />

          {/* Editor */}
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  children,
  onClick,
  active,
  title,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active: boolean;
  title: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "pressable p-1.5 rounded text-sm transition-colors",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-accent",
        disabled && "opacity-30 cursor-not-allowed"
      )}
    >
      {children}
    </button>
  );
}
