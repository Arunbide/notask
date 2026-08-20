"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Calendar, X, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_OPTIONS, PRIORITY_OPTIONS, getRelativeDateInputValue } from "@/lib/utils";
import type { User } from "@/types";

interface CreateTaskModalProps {
  workspaceId: string;
  defaultStatus: string;
  members: User[];
  currentUserId: string;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateTaskModal({ workspaceId, defaultStatus, members, currentUserId, onClose, onCreated }: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState(defaultStatus);
  const [priority, setPriority] = useState("medium");
  const [assigneeId, setAssigneeId] = useState(currentUserId || "__unassigned__");
  const [dueDate, setDueDate] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch(`/api/workspaces/${workspaceId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || undefined,
          status,
          priority,
          assigneeId: assigneeId === "__unassigned__" ? undefined : assigneeId || undefined,
          dueDate: dueDate || undefined,
        }),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Failed to create task");
      }
      return r.json();
    },
    onSuccess: () => {
      toast.success("Task created");
      onCreated();
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create task"),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    createMutation.mutate();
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
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-background rounded-xl border border-border shadow-xl w-full max-w-md z-10 overflow-hidden"
      >
        {/* Title bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">New Task</h2>
          <button
            onClick={onClose}
            className="pressable text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-accent transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="px-5 py-4 space-y-4">
            {/* Title */}
            <input
              autoFocus
              placeholder="Task name…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full text-[15px] font-medium text-foreground placeholder:text-muted-foreground/60 bg-transparent border-none outline-none"
            />

            {/* Description */}
            <textarea
              placeholder="Add description…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full text-[13px] text-foreground placeholder:text-muted-foreground/60 bg-transparent border-none outline-none resize-none leading-relaxed"
            />

            {/* Properties grid */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/50">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Status</label>
                <Select value={status} onValueChange={setStatus}>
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
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Priority</label>
                <Select value={priority} onValueChange={setPriority}>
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
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Assignee</label>
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger className="h-7 text-xs border-border/60 focus-soft">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__unassigned__" className="text-xs">Unassigned</SelectItem>
                    {members.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="text-xs">{m.name ?? m.email}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 col-span-2">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Due Date</label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-[172px] max-w-full">
                    <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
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
                      onClick={() => setDueDate(getRelativeDateInputValue(offset as number))}
                      className="pressable h-8 rounded-md border border-border/60 bg-background px-2.5 text-[11px] text-muted-foreground shadow-xs hover:bg-accent hover:text-foreground"
                    >
                      {label}
                    </button>
                  ))}
                  {dueDate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setDueDate("")}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border bg-muted/30">
            <Button type="button" variant="ghost" size="sm" onClick={onClose} className="h-7 text-xs">
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!title.trim() || createMutation.isPending}
              className="h-7 text-xs px-4"
            >
              {createMutation.isPending && <Loader2 className="w-3 h-3 animate-spin mr-1" />}
              Create
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
