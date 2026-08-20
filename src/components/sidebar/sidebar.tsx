"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import type { Workspace, Page } from "@/types";
import {
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  Plus,
  Settings,
  LogOut,
  FileText,
  CheckSquare,
  PanelLeftClose,
  PanelLeft,
  MoreHorizontal,
  Star,
  Trash2,
  FolderPlus,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { getInitials } from "@/lib/utils";
import { requestJson } from "@/lib/client-api";

interface SidebarProps {
  user: { id?: string; name?: string | null; email?: string | null; image?: string | null };
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    sidebarCollapsed,
    toggleSidebar,
    activeWorkspaceId,
    setActiveWorkspaceId,
    theme,
    setTheme,
  } = useAppStore();

  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Record<string, boolean>>({});
  const [expandedPages, setExpandedPages] = useState<Record<string, boolean>>({});
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [showNewWorkspace, setShowNewWorkspace] = useState(false);

  const { data: workspaces = [], isSuccess: workspacesLoaded } = useQuery<Workspace[]>({
    queryKey: ["workspaces"],
    queryFn: () => requestJson<Workspace[]>("/api/workspaces"),
  });

  const { data: pagesData } = useQuery<Page[]>({
    queryKey: ["pages", activeWorkspaceId],
    queryFn: () =>
      activeWorkspaceId
        ? requestJson<Page[]>(`/api/workspaces/${activeWorkspaceId}/pages`)
        : Promise.resolve([]),
    enabled: !!activeWorkspaceId,
  });

  const pages = Array.isArray(pagesData) ? pagesData : [];

  const createWorkspaceMutation = useMutation({
    mutationFn: (name: string) =>
      requestJson<Workspace>("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }),
    onSuccess: (ws) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setNewWorkspaceName("");
      setShowNewWorkspace(false);
      setActiveWorkspaceId(ws.id);
      setExpandedWorkspaces((prev) => ({ ...prev, [ws.id]: true }));
      toast.success("Workspace created");
      router.push(`/workspace/${ws.id}`);
      router.refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const createPageMutation = useMutation({
    mutationFn: ({ workspaceId, parentId }: { workspaceId: string; parentId?: string }) =>
      requestJson<Page>(`/api/workspaces/${workspaceId}/pages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled", parentId }),
      }),
    onSuccess: (page) => {
      setActiveWorkspaceId(page.workspaceId);
      setExpandedWorkspaces((prev) => ({ ...prev, [page.workspaceId]: true }));
      queryClient.invalidateQueries({ queryKey: ["pages", page.workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      router.push(`/workspace/${page.workspaceId}/page/${page.id}`);
      router.refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const deletePageMutation = useMutation({
    mutationFn: ({ workspaceId, pageId }: { workspaceId: string; pageId: string }) =>
      requestJson<{ deleted: boolean }>(`/api/workspaces/${workspaceId}/pages/${pageId}`, {
        method: "DELETE",
      }),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["pages", variables.workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      toast.success("Page deleted");
    },
    onError: (error) => toast.error(error.message),
  });

  // Recover from a workspace id persisted by a different account.
  useEffect(() => {
    if (!workspacesLoaded) return;

    if (workspaces.length === 0) {
      if (activeWorkspaceId) setActiveWorkspaceId(null);
      return;
    }

    if (!activeWorkspaceId || !workspaces.some((workspace) => workspace.id === activeWorkspaceId)) {
      setActiveWorkspaceId(workspaces[0].id);
    }
  }, [workspaces, workspacesLoaded, activeWorkspaceId, setActiveWorkspaceId]);

  const topLevelPages = pages.filter((p) => !p.parentId);
  const childPages = (parentId: string) => pages.filter((p) => p.parentId === parentId);
  const isWorkspaceExpanded = (workspaceId: string) =>
    expandedWorkspaces[workspaceId] ??
    (workspaceId === activeWorkspaceId && !Object.keys(expandedWorkspaces).length);

  const themeIcon = theme === "dark" ? <Moon className="w-3.5 h-3.5" /> : theme === "light" ? <Sun className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />;

  if (sidebarCollapsed) {
    return (
      <div className="w-10 flex flex-col items-center py-3 border-r border-sidebar bg-sidebar gap-1">
        <button
          onClick={toggleSidebar}
          className="pressable p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
          title="Expand sidebar"
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <Link
          href="/dashboard"
          className={cn(
            "pressable p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-accent",
            pathname === "/dashboard" && "bg-accent text-foreground"
          )}
          title="Dashboard"
        >
          <LayoutDashboard className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-[240px] flex flex-col border-r border-sidebar bg-sidebar flex-shrink-0 h-full select-none">
      {/* Workspace header */}
      <div className="h-11 flex items-center justify-between px-2 flex-shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="pressable flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-accent min-w-0 flex-1 text-left transition-colors">
              <div className="w-5 h-5 rounded bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 text-[10px] font-bold">
                N
              </div>
              <span className="text-sm font-semibold text-foreground truncate">
                {workspaces.find((w) => w.id === activeWorkspaceId)?.name ?? "Notask"}
              </span>
              <ChevronDown className="w-3 h-3 text-muted-foreground ml-auto flex-shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {workspaces.map((workspace) => (
              <DropdownMenuItem
                key={workspace.id}
                onClick={() => {
                  setActiveWorkspaceId(workspace.id);
                  setExpandedWorkspaces((prev) => ({ ...prev, [workspace.id]: true }));
                  router.push(`/workspace/${workspace.id}`);
                }}
              >
                <span className="truncate">{workspace.name}</span>
              </DropdownMenuItem>
            ))}
            {workspaces.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem onClick={() => setShowNewWorkspace(true)}>
              <FolderPlus className="w-4 h-4" /> New workspace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          onClick={toggleSidebar}
          className="pressable p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground flex-shrink-0 ml-1 transition-colors"
          title="Collapse sidebar"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-1 py-1 space-y-px">
          {/* Main navigation */}
          <NavItem
            icon={<LayoutDashboard className="w-3.5 h-3.5" />}
            label="Dashboard"
            href="/dashboard"
            active={pathname === "/dashboard"}
          />

          {/* Workspaces */}
          <div className="pt-3 pb-1 px-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-widest">
                Workspaces
              </span>
              <button
                onClick={() => setShowNewWorkspace(true)}
                className="pressable p-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                title="New workspace"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* New workspace input */}
          {showNewWorkspace && (
            <form
              className="px-2 pb-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (newWorkspaceName.trim()) createWorkspaceMutation.mutate(newWorkspaceName.trim());
              }}
            >
              <input
                autoFocus
                placeholder="Workspace name..."
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                onBlur={() => { if (!newWorkspaceName) setShowNewWorkspace(false); }}
                onKeyDown={(e) => e.key === "Escape" && setShowNewWorkspace(false)}
                disabled={createWorkspaceMutation.isPending}
                className="focus-soft w-full text-xs px-2.5 py-1.5 rounded-md border border-input bg-background outline-none placeholder:text-muted-foreground"
              />
            </form>
          )}

          {/* Workspace list */}
          {workspaces.map((ws) => (
            <div key={ws.id}>
              <button
                onClick={() => {
                  setActiveWorkspaceId(ws.id);
                  setExpandedWorkspaces((prev) => ({ ...prev, [ws.id]: !prev[ws.id] }));
                  router.push(`/workspace/${ws.id}`);
                }}
                className={cn(
                  "pressable w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors group",
                  activeWorkspaceId === ws.id
                    ? "bg-accent/70 text-foreground"
                    : "text-foreground/70 hover:text-foreground hover:bg-accent/50"
                )}
              >
                <span className="w-4 flex-shrink-0 text-center text-[11px] font-semibold">
                  {ws.icon ?? ws.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="flex-1 text-left truncate font-medium text-[13px]">{ws.name}</span>
                {isWorkspaceExpanded(ws.id) ? (
                  <ChevronDown className="w-3 h-3 flex-shrink-0 opacity-60" />
                ) : (
                  <ChevronRight className="w-3 h-3 flex-shrink-0 opacity-60" />
                )}
              </button>

              {/* Expanded workspace */}
              {isWorkspaceExpanded(ws.id) && (
                <div className="ml-3 pl-2 border-l border-border/60 mt-px space-y-px">
                  {/* Tasks link */}
                  <Link
                    href={`/workspace/${ws.id}/tasks`}
                    className={cn(
                      "pressable flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] transition-colors",
                      pathname === `/workspace/${ws.id}/tasks`
                        ? "bg-accent/70 text-foreground"
                        : "text-foreground/60 hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    <CheckSquare className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Tasks</span>
                  </Link>

                  {/* Pages header */}
                  <div className="flex items-center justify-between px-2 py-1 group">
                    <span className="text-[11px] text-muted-foreground font-medium">Pages</span>
                    <button
                      onClick={() => createPageMutation.mutate({ workspaceId: ws.id })}
                      className="pressable opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-all"
                      title="New page"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Page tree */}
                  {topLevelPages
                    .filter((p) => p.workspaceId === ws.id)
                    .map((page) => (
                      <PageItem
                        key={page.id}
                        page={page}
                        workspaceId={ws.id}
                        pathname={pathname}
                        childPages={childPages}
                        expandedPages={expandedPages}
                        setExpandedPages={setExpandedPages}
                        onCreateChild={(parentId) =>
                          createPageMutation.mutate({ workspaceId: ws.id, parentId })
                        }
                        onDelete={(pageId) =>
                          deletePageMutation.mutate({ workspaceId: ws.id, pageId })
                        }
                      />
                    ))}

                  {topLevelPages.filter((p) => p.workspaceId === ws.id).length === 0 && (
                    <button
                      onClick={() => createPageMutation.mutate({ workspaceId: ws.id })}
                      className="pressable w-full text-left px-2 py-1.5 text-[12px] text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-md transition-colors"
                    >
                      + Add a page
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Favorites */}
          {pages.some((p) => p.isFavorite) && (
            <>
              <div className="pt-3 pb-1 px-2">
                <span className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-widest flex items-center gap-1">
                  <Star className="w-3 h-3" /> Favorites
                </span>
              </div>
              {pages
                .filter((p) => p.isFavorite)
                .map((page) => (
                  <Link
                    key={page.id}
                    href={`/workspace/${page.workspaceId}/page/${page.id}`}
                    className={cn(
                      "pressable flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] transition-colors",
                      pathname.includes(page.id)
                        ? "bg-accent/70 text-foreground"
                        : "text-foreground/60 hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    {page.icon ? (
                      <span className="flex-shrink-0">{page.icon}</span>
                    ) : (
                      <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                    <span className="truncate">{page.title}</span>
                  </Link>
                ))}
            </>
          )}
        </div>
      </ScrollArea>

      {/* Bottom section */}
      <div className="border-t border-sidebar flex-shrink-0">
        {/* Settings + Theme row */}
        <div className="flex items-center gap-1 px-2 py-1.5">
          <Link
            href="/settings"
            className={cn(
              "pressable flex items-center gap-2 flex-1 px-2 py-1.5 rounded-md text-[13px] transition-colors",
              pathname === "/settings"
                ? "bg-accent/70 text-foreground"
                : "text-foreground/60 hover:text-foreground hover:bg-accent/50"
            )}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </Link>
          {/* Theme toggle cycles through light, dark, and system. */}
          <button
            onClick={() => {
              setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
            }}
            title={`Theme: ${theme}`}
            className="pressable p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          >
            {themeIcon}
          </button>
        </div>

        {/* User profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="pressable w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-accent/50 transition-colors text-left">
              <Avatar className="w-6 h-6 flex-shrink-0">
                <AvatarImage src={user.image ?? undefined} />
                <AvatarFallback className="text-[10px] bg-secondary text-secondary-foreground border border-border font-medium">
                  {getInitials(user.name ?? user.email ?? "U")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-foreground truncate leading-tight">
                  {user.name ?? "User"}
                </div>
                <div className="text-[11px] text-muted-foreground truncate leading-tight">
                  {user.email}
                </div>
              </div>
              <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-52">
            <DropdownMenuItem asChild>
              <Link href="/settings" className="flex items-center gap-2">
                <Settings className="w-4 h-4" /> Settings & Members
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive focus:bg-destructive/10"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              <LogOut className="w-4 h-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

/* Reusable nav item */
function NavItem({
  icon,
  label,
  href,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  href?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  const base = cn(
    "pressable w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors",
    active
      ? "bg-accent/70 text-foreground font-medium"
      : "text-foreground/70 hover:text-foreground hover:bg-accent/50"
  );

  if (href) {
    return (
      <Link href={href} className={base}>
        {icon}
        {label}
      </Link>
    );
  }

  return (
    <button onClick={onClick} className={base}>
      {icon}
      {label}
    </button>
  );
}

/* Recursive page item */
function PageItem({
  page,
  workspaceId,
  pathname,
  childPages,
  expandedPages,
  setExpandedPages,
  onCreateChild,
  onDelete,
  depth = 0,
}: {
  page: Page;
  workspaceId: string;
  pathname: string;
  childPages: (id: string) => Page[];
  expandedPages: Record<string, boolean>;
  setExpandedPages: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  onCreateChild: (parentId: string) => void;
  onDelete: (pageId: string) => void;
  depth?: number;
}) {
  const children = childPages(page.id);
  const isActive = pathname.includes(page.id);
  const isExpanded = expandedPages[page.id];

  return (
    <div>
      <div
        className={cn(
          "pressable flex items-center gap-1 rounded-md transition-colors group pr-1",
          isActive ? "bg-accent/70 text-foreground" : "text-foreground/60 hover:text-foreground hover:bg-accent/50"
        )}
        style={{ paddingLeft: `${depth * 8}px` }}
      >
        <button
          onClick={() =>
            setExpandedPages((prev) => ({ ...prev, [page.id]: !prev[page.id] }))
          }
          className="p-1.5 flex-shrink-0"
        >
          {children.length > 0 ? (
            isExpanded ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )
          ) : (
            <FileText className="w-3 h-3" />
          )}
        </button>
        <Link
          href={`/workspace/${workspaceId}/page/${page.id}`}
          className="flex-1 flex items-center gap-1.5 py-1 text-[13px] truncate min-w-0"
        >
          {page.icon && <span className="flex-shrink-0 text-sm">{page.icon}</span>}
          <span className="truncate">{page.title || "Untitled"}</span>
        </Link>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onCreateChild(page.id)}
            className="pressable p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
            title="Add sub-page"
          >
            <FolderPlus className="w-3 h-3" />
          </button>
          <button
            onClick={() => onDelete(page.id)}
            className="pressable p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
            title="Delete"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {isExpanded && children.length > 0 && (
        <div className="pl-3">
          {children.map((child) => (
            <PageItem
              key={child.id}
              page={child}
              workspaceId={workspaceId}
              pathname={pathname}
              childPages={childPages}
              expandedPages={expandedPages}
              setExpandedPages={setExpandedPages}
              onCreateChild={onCreateChild}
              onDelete={onDelete}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
