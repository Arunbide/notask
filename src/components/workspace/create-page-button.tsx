"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Page } from "@/types";
import { requestJson } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

export function CreatePageButton({
  workspaceId,
  parentId,
  className,
  children,
}: {
  workspaceId: string;
  parentId?: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setActiveWorkspaceId = useAppStore((state) => state.setActiveWorkspaceId);

  const createPage = useMutation({
    mutationFn: () =>
      requestJson<Page>(`/api/workspaces/${workspaceId}/pages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled", parentId }),
      }),
    onSuccess: (page) => {
      setActiveWorkspaceId(page.workspaceId);
      queryClient.invalidateQueries({ queryKey: ["pages", page.workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      router.push(`/workspace/${page.workspaceId}/page/${page.id}`);
      router.refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <button
      type="button"
      onClick={() => createPage.mutate()}
      disabled={createPage.isPending}
      aria-busy={createPage.isPending}
      className={cn("pressable disabled:pointer-events-none disabled:opacity-50", className)}
    >
      {createPage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </button>
  );
}
