export interface User {
  id: string;
  name: string | null;
  email?: string | null;
  image: string | null;
}

export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  _count?: { members: number; pages: number; tasks: number };
}

export interface Page {
  id: string;
  title: string;
  content: string | null;
  icon: string | null;
  coverImage: string | null;
  isPublic: boolean;
  isFavorite: boolean;
  parentId: string | null;
  workspaceId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  children?: Page[];
  author?: User;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  order: number;
  workspaceId: string;
  assigneeId: string | null;
  creatorId: string;
  createdAt: string;
  updatedAt: string;
  assignee?: User | null;
  creator?: User;
  labels?: TaskLabel[];
  comments?: Comment[];
  _count?: { comments: number };
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface TaskLabel {
  taskId: string;
  labelId: string;
  label: Label;
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  author: User;
}
