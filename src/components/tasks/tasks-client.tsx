"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import { motion } from "framer-motion";
import type { Task, User } from "@/types";
import {
  LayoutGrid,
  List,
  Plus,
  Search,
  Filter,
  SlidersHorizontal,
} from "lucide-react";
import { cn, STATUS_OPTIONS, PRIORITY_OPTIONS, getPriorityConfig, getStatusConfig } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TaskDetailModal } from "./task-detail-modal";
import { CreateTaskModal } from "./create-task-modal";
import { getInitials, formatDate } from "@/lib/utils";
import { requestJson } from "@/lib/client-api";

interface TasksClientProps {
  workspaceId: string;
  workspaceName: string;
  members: User[];
  currentUserId: string;
}

export function TasksClient({ workspaceId, workspaceName, members, currentUserId }: TasksClientProps) {
  const queryClient = useQueryClient();
  const [view, setView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState<string | null>(null);
  const [filterAssignee, setFilterAssignee] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createStatus, setCreateStatus] = useState("todo");

  const { data: tasks = [], isLoading, isError, error, refetch } = useQuery<Task[]>({
    queryKey: ["tasks", workspaceId],
    queryFn: () => requestJson<Task[]>(`/api/workspaces/${workspaceId}/tasks`),
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Task> }) => {
      return requestJson<{ updated: number }>(`/api/workspaces/${workspaceId}/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    },
    onMutate: async ({ id, data }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["tasks", workspaceId] }),
        queryClient.cancelQueries({ queryKey: ["task", id] }),
      ]);

      const previousTasks = queryClient.getQueryData<Task[]>(["tasks", workspaceId]);
      const previousTask = queryClient.getQueryData<Task>(["task", id]);
      const optimisticData: Partial<Task> = {
        ...data,
        updatedAt: new Date().toISOString(),
      };

      if (data.assigneeId !== undefined) {
        optimisticData.assignee = data.assigneeId
          ? members.find((member) => member.id === data.assigneeId) ?? null
          : null;
      }

      queryClient.setQueryData<Task[]>(["tasks", workspaceId], (old = []) =>
        old.map((task) => (task.id === id ? { ...task, ...optimisticData } : task))
      );
      queryClient.setQueryData<Task>(["task", id], (old) =>
        old ? { ...old, ...optimisticData } : old
      );

      return { previousTasks, previousTask, id };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks", workspaceId], context.previousTasks);
      }
      if (context?.previousTask) {
        queryClient.setQueryData(["task", context.id], context.previousTask);
      }
      toast.error("Failed to update task");
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["task", variables.id] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      return requestJson<{ deleted: boolean }>(`/api/workspaces/${workspaceId}/tasks/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      setSelectedTaskId(null);
      toast.success("Task deleted");
    },
    onError: () => toast.error("Failed to delete task"),
  });

  const filteredTasks = tasks.filter((t) => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    if (filterAssignee && t.assigneeId !== filterAssignee) return false;
    return true;
  });

  const getTasksByStatus = (status: string) =>
    filteredTasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);

  function handleDragEnd(result: DropResult) {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId;
    updateTaskMutation.mutate({
      id: draggableId,
      data: { status: newStatus, order: destination.index },
    });

    // Optimistic update
    queryClient.setQueryData<Task[]>(["tasks", workspaceId], (old = []) =>
      old.map((t) => (t.id === draggableId ? { ...t, status: newStatus, order: destination.index } : t))
    );
  }

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-5 border-b border-border flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{workspaceName}</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center border border-border rounded-md overflow-hidden shadow-xs">
            <button
              onClick={() => setView("board")}
              className={cn(
                "pressable flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors",
                view === "board"
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Board
            </button>
            <div className="w-px h-5 bg-border" />
            <button
              onClick={() => setView("list")}
              className={cn(
                "pressable flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors",
                view === "list"
                  ? "bg-accent text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>

          <Button
            size="sm"
            onClick={() => { setCreateStatus("todo"); setShowCreateModal(true); }}
            className="pressable h-8 text-xs px-3"
          >
            <Plus className="w-3.5 h-3.5" /> New Task
          </Button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex items-center gap-3 px-8 py-2.5 border-b border-border flex-shrink-0 bg-background">
        <div className="relative flex-1 max-w-56">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search tasks…"
            className="focus-soft pl-8 h-7 text-xs border-border/60"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
          {/* Priority filter */}
          <Select
            value={filterPriority ?? "all"}
            onValueChange={(value) => setFilterPriority(value === "all" ? null : value)}
          >
            <SelectTrigger className="h-7 w-[140px] bg-background text-xs border-border/60 focus-soft">
              <SelectValue placeholder="All priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {PRIORITY_OPTIONS.map((p) => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Assignee filter */}
          <Select
            value={filterAssignee ?? "all"}
            onValueChange={(value) => setFilterAssignee(value === "all" ? null : value)}
          >
            <SelectTrigger className="h-7 w-[140px] bg-background text-xs border-border/60 focus-soft">
              <SelectValue placeholder="All members" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All members</SelectItem>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(filterPriority || filterAssignee || search) && (
            <button
              onClick={() => { setFilterPriority(null); setFilterAssignee(null); setSearch(""); }}
              className="pressable text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 rounded-md px-2 py-1 hover:bg-accent"
            >
              <Filter className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Board or List */}
      <div className="flex-1 overflow-auto px-8 py-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
          </div>
        ) : isError ? (
          <div className="flex h-40 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Could not load tasks"}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : view === "board" ? (
          <KanbanBoard
            getTasksByStatus={getTasksByStatus}
            onDragEnd={handleDragEnd}
            onTaskClick={setSelectedTaskId}
            onAddTask={(status) => { setCreateStatus(status); setShowCreateModal(true); }}
          />
        ) : (
          <ListView
            tasks={filteredTasks}
            onTaskClick={setSelectedTaskId}
          />
        )}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateTaskModal
          workspaceId={workspaceId}
          defaultStatus={createStatus}
          members={members}
          currentUserId={currentUserId}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
            setShowCreateModal(false);
          }}
        />
      )}

      {selectedTask && (
        <TaskDetailModal
          key={selectedTask.id}
          task={selectedTask}
          workspaceId={workspaceId}
          members={members}
          currentUserId={currentUserId}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={(data) => updateTaskMutation.mutate({ id: selectedTask.id, data })}
          onDelete={() => deleteTaskMutation.mutate(selectedTask.id)}
        />
      )}
    </div>
  );
}

function KanbanBoard({
  getTasksByStatus,
  onDragEnd,
  onTaskClick,
  onAddTask,
}: {
  getTasksByStatus: (status: string) => Task[];
  onDragEnd: (result: DropResult) => void;
  onTaskClick: (id: string) => void;
  onAddTask: (status: string) => void;
}) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-4 h-full min-h-0 overflow-x-auto pb-4">
        {STATUS_OPTIONS.map((statusOption) => {
          const columnTasks = getTasksByStatus(statusOption.value);
          return (
            <div key={statusOption.value} className="flex flex-col w-[270px] flex-shrink-0">
              {/* Column header */}
              <div className="flex items-center justify-between mb-2 px-1">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: statusOption.color }}
                  />
                  <span className="text-xs font-semibold text-foreground/80 uppercase tracking-wide">
                    {statusOption.label}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {columnTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => onAddTask(statusOption.value)}
                  className="pressable text-muted-foreground hover:text-foreground p-1 rounded hover:bg-accent transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Droppable column */}
              <Droppable droppableId={statusOption.value}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      "flex-1 rounded-lg p-1.5 min-h-[200px] space-y-1.5 border border-transparent transition-all",
                      snapshot.isDraggingOver ? "bg-accent/70 border-border shadow-sm" : "bg-muted/40"
                    )}
                  >
                    {columnTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                          >
                            <motion.div
                              layout
                              initial={{ opacity: 0, y: 6, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95, y: -4 }}
                              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            >
                              <TaskCard
                                task={task}
                                isDragging={snapshot.isDragging}
                                onClick={() => onTaskClick(task.id)}
                              />
                            </motion.div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}

                    {columnTasks.length === 0 && !snapshot.isDraggingOver && (
                      <button
                        onClick={() => onAddTask(statusOption.value)}
                        className="pressable w-full py-4 border border-dashed border-border/50 rounded-md text-xs text-muted-foreground hover:text-foreground hover:border-border hover:bg-background/70 transition-colors flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add a task
                      </button>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#94a3b8",
};

function TaskCard({ task, isDragging, onClick }: { task: Task; isDragging: boolean; onClick: () => void }) {
  const priority = getPriorityConfig(task.priority);
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();
  const isDone = task.status === "done";

  return (
    <div
      onClick={onClick}
      className={cn(
        "hover-lift bg-card border border-border rounded-md p-3 cursor-pointer group",
        isDragging ? "shadow-md rotate-1 opacity-90 ring-2 ring-foreground/10" : "hover:border-border/90"
      )}
    >
      {/* Priority bar at top */}
      <div
        className="w-full h-0.5 rounded-full mb-2.5 opacity-70"
        style={{ backgroundColor: PRIORITY_COLORS[task.priority] ?? "#94a3b8" }}
      />

      <p className={cn(
        "text-[13px] font-medium leading-snug line-clamp-2 mb-2",
        isDone ? "text-muted-foreground line-through" : "text-foreground"
      )}>
        {task.title}
      </p>

      {task.description && (
        <p className="text-[12px] text-muted-foreground line-clamp-2 mb-2 leading-relaxed">
          {task.description}
        </p>
      )}

      <div className="flex items-center justify-between mt-1">
        <div className="flex items-center gap-1.5">
          {task.dueDate && (
            <span className={cn(
              "text-[11px] px-1.5 py-0.5 rounded font-medium",
              isOverdue
                ? "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400"
                : "bg-muted text-muted-foreground"
            )}>
              {formatDate(task.dueDate)}
            </span>
          )}
          {(task._count?.comments ?? 0) > 0 && (
            <span className="text-[11px] text-muted-foreground">
              {task._count!.comments} comment{task._count!.comments !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
            style={{ color: PRIORITY_COLORS[task.priority], backgroundColor: PRIORITY_COLORS[task.priority] + "18" }}
          >
            {priority.label}
          </span>
          {task.assignee && (
            <Avatar className="w-5 h-5">
              <AvatarImage src={task.assignee.image ?? undefined} />
              <AvatarFallback className="text-[9px] bg-secondary text-secondary-foreground border border-border font-medium">
                {getInitials(task.assignee.name ?? "?")}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </div>
    </div>
  );
}

function ListView({ tasks, onTaskClick }: { tasks: Task[]; onTaskClick: (id: string) => void }) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Task</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-32">Status</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-28">Priority</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-32">Assignee</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide w-28">Due Date</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No tasks found
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const status = getStatusConfig(task.status);
                const priority = getPriorityConfig(task.priority);
                const isDone = task.status === "done";
                return (
                  <tr
                    key={task.id}
                    onClick={() => onTaskClick(task.id)}
                    className="group border-b border-border hover:bg-accent cursor-pointer transition-colors last:border-0"
                  >
                    <td className="px-4 py-3">
                      <div className={cn(
                        "text-sm font-medium transition-transform group-hover:translate-x-0.5",
                        isDone ? "text-muted-foreground line-through" : "text-foreground"
                      )}>{task.title}</div>
                      {task.description && (
                        <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{task.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className="text-xs font-medium border-0"
                        style={{
                          backgroundColor: status.color + "20",
                          color: status.color,
                        }}
                      >
                        {status.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-medium" style={{ color: priority.color }}>
                        {priority.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {task.assignee ? (
                        <div className="flex items-center gap-1.5">
                          <Avatar className="w-5 h-5">
                            <AvatarImage src={task.assignee.image ?? undefined} />
                            <AvatarFallback className="text-[9px] bg-secondary text-secondary-foreground border border-border">
                              {getInitials(task.assignee.name ?? "?")}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs text-muted-foreground truncate">{task.assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {task.dueDate ? (
                        <span className={cn(
                          "text-xs",
                          new Date(task.dueDate) < new Date() ? "text-red-600 font-medium" : "text-muted-foreground"
                        )}>
                          {formatDate(task.dueDate)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
