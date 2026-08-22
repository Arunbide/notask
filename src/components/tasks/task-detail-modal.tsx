"use client";

import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import {
  X,
  Trash2,
  Send,
  Calendar,
  User,
  Tag,
  Flag,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  getStatusConfig,
  formatRelativeDate,
  getInitials,
  getRelativeDateInputValue,
  toDateInputValue,
} from "@/lib/utils";
import type { Task, User as TUser, Comment } from "@/types";
import { requestJson } from "@/lib/client-api";

interface TaskDetailModalProps {
  task: Task;
  workspaceId: string;
  members: TUser[];
  currentUserId: string;
  onClose: () => void;
  onUpdate: (data: Partial<Task>) => void;
  onDelete: () => void;
}

export function TaskDetailModal({
  task,
  workspaceId,
  members,
  onClose,
  onUpdate,
  onDelete,
}: TaskDetailModalProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(task.title);
  const [savedTitle, setSavedTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [savedDescription, setSavedDescription] = useState(task.description ?? "");
  const [statusValue, setStatusValue] = useState(task.status);
  const [priorityValue, setPriorityValue] = useState(task.priority);
  const [assigneeValue, setAssigneeValue] = useState(task.assigneeId ?? "__unassigned__");
  const [dueDateValue, setDueDateValue] = useState(toDateInputValue(task.dueDate));
  const [comment, setComment] = useState("");

  const { data: taskDetail } = useQuery<Task>({
    queryKey: ["task", task.id],
    queryFn: () =>
      requestJson<Task>(`/api/workspaces/${workspaceId}/tasks/${task.id}`),
    initialData: task,
  });

  const addCommentMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch(`/api/workspaces/${workspaceId}/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: comment }),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Failed to add comment");
      }
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task", task.id] });
      setComment("");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to add comment"),
  });

  const status = getStatusConfig(statusValue);

  function handleTitleBlur() {
    const nextTitle = title.trim();
    if (!nextTitle) {
      setTitle(savedTitle);
      return;
    }

    if (nextTitle !== savedTitle) {
      setTitle(nextTitle);
      setSavedTitle(nextTitle);
      onUpdate({ title: nextTitle });
    }
  }

  function handleDescriptionBlur() {
    if (description !== savedDescription) {
      setSavedDescription(description);
      onUpdate({ description });
    }
  }

  function handleStatusChange(value: string) {
    setStatusValue(value);
    onUpdate({ status: value });
  }

  function handlePriorityChange(value: string) {
    setPriorityValue(value);
    onUpdate({ priority: value });
  }

  function handleAssigneeChange(value: string) {
    setAssigneeValue(value);
    onUpdate({ assigneeId: value === "__unassigned__" ? null : value });
  }

  function handleDueDateChange(value: string) {
    setDueDateValue(value);
    onUpdate({ dueDate: value || null });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="absolute inset-0 bg-foreground/20 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative bg-background rounded-xl border border-border shadow-xl w-full max-w-[640px] max-h-[90vh] flex flex-col z-10 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: status.color }} />
            <span className="text-xs font-medium text-muted-foreground">{status.label}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={onDelete}
              title="Delete task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground hover:text-foreground" onClick={onClose}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="px-6 py-5">
            {/* Title */}
            <textarea
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
              className={`w-full text-[22px] font-bold bg-transparent resize-none outline-none border-none p-0 mb-3 leading-snug placeholder:text-muted-foreground/50 transition-colors focus:text-foreground ${statusValue === "done" ? "text-muted-foreground line-through" : "text-foreground"}`}
              rows={2}
              placeholder="Task title"
            />

            {/* Description */}
            <Textarea
              placeholder="Add description…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handleDescriptionBlur}
              rows={2}
              className="resize-none border-0 bg-transparent p-0 text-[13px] text-muted-foreground shadow-none focus-visible:ring-0 mb-5 placeholder:text-muted-foreground/40"
            />

            {/* Properties */}
            <div className="grid grid-cols-1 gap-3 mb-6 rounded-lg border border-border/50 bg-muted/25 p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <Tag className="w-3 h-3" /> Status
                </div>
                <Select value={statusValue} onValueChange={handleStatusChange}>
                  <SelectTrigger className="h-7 text-xs border-border/60 focus-soft">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <Flag className="w-3 h-3" /> Priority
                </div>
                <Select value={priorityValue} onValueChange={handlePriorityChange}>
                  <SelectTrigger className="h-7 text-xs border-border/60 focus-soft">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map((p) => (
                      <SelectItem key={p.value} value={p.value} className="text-xs">{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <User className="w-3 h-3" /> Assignee
                </div>
                <Select
                  value={assigneeValue}
                  onValueChange={handleAssigneeChange}
                >
                  <SelectTrigger className="h-7 text-xs border-border/60 focus-soft">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__unassigned__" className="text-xs">Unassigned</SelectItem>
                    {members.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="text-xs">{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <Calendar className="w-3 h-3" /> Due Date
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-[172px] max-w-full">
                    <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="date"
                      value={dueDateValue}
                      onChange={(e) => handleDueDateChange(e.target.value)}
                      className="focus-soft flex h-8 w-full rounded-md border border-border/60 bg-background pl-8 pr-2 py-1 text-xs text-foreground shadow-xs transition-all hover:border-border"
                    />
                  </div>
                  {[
                    ["Today", 0],
                    ["Tomorrow", 1],
                    ["Next week", 7],
                  ].map(([label, offset]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleDueDateChange(getRelativeDateInputValue(offset as number))}
                      className="pressable h-8 rounded-md border border-border/60 bg-background px-2.5 text-[11px] text-muted-foreground shadow-xs hover:bg-accent hover:text-foreground"
                    >
                      {label}
                    </button>
                  ))}
                  {dueDateValue && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => handleDueDateChange("")}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Comments */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                {(taskDetail.comments ?? []).length} Comment{(taskDetail.comments ?? []).length !== 1 ? "s" : ""}
              </h3>

              <div className="space-y-4 mb-4">
                {(taskDetail.comments ?? []).map((c: Comment) => (
                  <div key={c.id} className="reveal-soft flex gap-3 rounded-lg px-1 py-1 transition-colors hover:bg-accent/35">
                    <Avatar className="w-6 h-6 flex-shrink-0 mt-0.5">
                      <AvatarImage src={c.author.image ?? undefined} />
                      <AvatarFallback className="text-[9px] bg-secondary text-secondary-foreground border border-border font-medium">
                        {getInitials(c.author.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-semibold text-foreground">{c.author.name}</span>
                        <span className="text-[11px] text-muted-foreground">{formatRelativeDate(c.createdAt)}</span>
                      </div>
                      <p className="text-[13px] text-foreground/80 leading-relaxed">{c.content}</p>
                    </div>
                  </div>
                ))}

                {(taskDetail.comments ?? []).length === 0 && (
                  <p className="text-[13px] text-muted-foreground/60">No comments yet.</p>
                )}
              </div>

              {/* Add comment */}
              <div className="flex gap-2 pt-2 border-t border-border/50">
                <Textarea
                  placeholder="Write a comment… (Cmd+Enter to send)"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  className="focus-soft resize-none text-[13px] flex-1 border-border/60 transition-all"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && comment.trim()) {
                      addCommentMutation.mutate();
                    }
                  }}
                />
                <Button
                  size="icon"
                  className="pressable self-end w-8 h-8"
                  disabled={!comment.trim() || addCommentMutation.isPending}
                  onClick={() => addCommentMutation.mutate()}
                >
                  {addCommentMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
