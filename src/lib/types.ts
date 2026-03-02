export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ProjectWithOwner {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    username: string;
  };
  isOwner: boolean;
  _count?: {
    whiteboards: number;
    shares: number;
  };
}

export interface WhiteboardData {
  id: string;
  name: string;
  projectId: string;
  state: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface SharedUser {
  id: string;
  userId: string;
  username: string;
  sharedAt: string;
}
