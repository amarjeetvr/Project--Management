"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";

interface Whiteboard {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface SharedUser {
  id: string;
  userId: string;
  username: string;
  sharedAt: string;
}

interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  owner: { id: string; username: string };
  whiteboards: Whiteboard[];
  sharedUsers: SharedUser[];
  isOwner: boolean;
}

export default function ProjectPage() {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Whiteboard creation
  const [showCreateBoard, setShowCreateBoard] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [boardError, setBoardError] = useState("");
  const [creatingBoard, setCreatingBoard] = useState(false);

  // Sharing
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUsername, setShareUsername] = useState("");
  const [shareError, setShareError] = useState("");
  const [shareSuccess, setShareSuccess] = useState("");
  const [sharing, setSharing] = useState(false);

  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  const fetchProject = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Project not found");
        return;
      }
      setProject(data.data);
    } catch {
      setError("Failed to load project");
    } finally {
      setLoading(false);
    }
  }, [projectId, router]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  async function handleCreateWhiteboard(e: React.FormEvent) {
    e.preventDefault();
    setBoardError("");

    if (!newBoardName.trim()) {
      setBoardError("Whiteboard name is required");
      return;
    }

    setCreatingBoard(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/whiteboards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBoardName.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        setBoardError(data.error || "Failed to create whiteboard");
        return;
      }
      setShowCreateBoard(false);
      setNewBoardName("");
      fetchProject();
    } catch {
      setBoardError("An unexpected error occurred");
    } finally {
      setCreatingBoard(false);
    }
  }

  async function handleDeleteWhiteboard(whiteboardId: string, whiteboardName: string) {
    if (!confirm(`Delete whiteboard "${whiteboardName}"?`)) return;

    try {
      const res = await fetch(
        `/api/projects/${projectId}/whiteboards/${whiteboardId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        fetchProject();
      } else {
        alert(data.error || "Failed to delete whiteboard");
      }
    } catch {
      alert("An unexpected error occurred");
    }
  }

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    setShareError("");
    setShareSuccess("");

    if (!shareUsername.trim()) {
      setShareError("Username is required");
      return;
    }

    setSharing(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: shareUsername.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        setShareError(data.error || "Failed to share project");
        return;
      }
      setShareSuccess(`Project shared with ${data.data.username}`);
      setShareUsername("");
      fetchProject();
    } catch {
      setShareError("An unexpected error occurred");
    } finally {
      setSharing(false);
    }
  }

  async function handleRemoveShare(shareId: string, username: string) {
    if (!confirm(`Remove ${username}'s access to this project?`)) return;

    try {
      const res = await fetch(
        `/api/projects/${projectId}/share?shareId=${shareId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        fetchProject();
      } else {
        alert(data.error || "Failed to remove share");
      }
    } catch {
      alert("An unexpected error occurred");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted text-lg">Loading project...</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-danger text-lg mb-4">{error || "Project not found"}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="text-primary hover:underline"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3 mb-1">
            <button
              onClick={() => router.push("/dashboard")}
              className="text-muted hover:text-foreground transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <h1 className="text-xl font-bold text-foreground">{project.name}</h1>
            <span className={`text-xs px-2 py-0.5 rounded-full ${project.isOwner ? "bg-primary/10 text-primary" : "bg-success/10 text-success"}`}>
              {project.isOwner ? "Owner" : `Shared by ${project.owner.username}`}
            </span>
          </div>
          {project.description && (
            <p className="text-sm text-muted ml-8">{project.description}</p>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Whiteboards Section */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-foreground">Whiteboards</h2>
            <button
              onClick={() => setShowCreateBoard(true)}
              className="inline-flex items-center gap-2 px-3 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Whiteboard
            </button>
          </div>

          {/* Create Whiteboard Inline Form */}
          {showCreateBoard && (
            <div className="bg-card border border-border rounded-xl p-4 mb-4">
              <form onSubmit={handleCreateWhiteboard} className="flex items-end gap-3">
                <div className="flex-1">
                  <label htmlFor="boardName" className="block text-sm font-medium text-foreground mb-1">
                    Whiteboard Name
                  </label>
                  <input
                    id="boardName"
                    type="text"
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    placeholder="e.g. Architecture Diagram"
                    className="w-full px-3 py-2 border border-border rounded-lg bg-white text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                    autoFocus
                    maxLength={100}
                  />
                </div>
                <button
                  type="submit"
                  disabled={creatingBoard}
                  className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 transition-colors"
                >
                  {creatingBoard ? "Creating..." : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateBoard(false);
                    setNewBoardName("");
                    setBoardError("");
                  }}
                  className="px-4 py-2 border border-border text-foreground text-sm rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </form>
              {boardError && (
                <p className="text-sm text-danger mt-2">{boardError}</p>
              )}
            </div>
          )}

          {/* Whiteboards Grid */}
          {project.whiteboards.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {project.whiteboards.map((wb) => (
                <div
                  key={wb.id}
                  className="bg-card border border-border rounded-xl p-4 hover:shadow-md transition-shadow group cursor-pointer"
                  onClick={() => router.push(`/projects/${projectId}/whiteboards/${wb.id}`)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                        </svg>
                      </div>
                      <h3 className="font-medium text-foreground text-sm group-hover:text-primary transition-colors">
                        {wb.name}
                      </h3>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteWhiteboard(wb.id, wb.name);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-muted hover:text-danger transition-all"
                      title="Delete whiteboard"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-xs text-muted mt-2">
                    Updated {new Date(wb.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 bg-card border border-border rounded-xl">
              <svg className="w-12 h-12 text-muted/30 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
              </svg>
              <p className="text-muted">No whiteboards yet. Create one to start drawing!</p>
            </div>
          )}
        </div>

        {/* Sharing Section - Only visible to owner */}
        {project.isOwner && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-foreground">Sharing</h2>
              <button
                onClick={() => {
                  setShowShareModal(true);
                  setShareError("");
                  setShareSuccess("");
                }}
                className="inline-flex items-center gap-2 px-3 py-2 border border-border text-foreground text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Share Project
              </button>
            </div>

            {project.sharedUsers.length > 0 ? (
              <div className="bg-card border border-border rounded-xl divide-y divide-border">
                {project.sharedUsers.map((share) => (
                  <div key={share.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                        {share.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{share.username}</p>
                        <p className="text-xs text-muted">
                          Shared {new Date(share.sharedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveShare(share.id, share.username)}
                      className="text-sm text-muted hover:text-danger transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-card border border-border rounded-xl">
                <p className="text-muted text-sm">
                  This project is not shared with anyone yet.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Shared users view for non-owners */}
        {!project.isOwner && project.sharedUsers.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-5">Collaborators</h2>
            <div className="bg-card border border-border rounded-xl divide-y divide-border">
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                  {project.owner.username[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{project.owner.username}</p>
                  <p className="text-xs text-muted">Owner</p>
                </div>
              </div>
              {project.sharedUsers.map((share) => (
                <div key={share.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center text-sm font-medium text-success">
                    {share.username[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{share.username}</p>
                    <p className="text-xs text-muted">Collaborator</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-card rounded-2xl shadow-xl border border-border w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Share Project</h3>
            <form onSubmit={handleShare} className="space-y-4">
              <div>
                <label htmlFor="shareUsername" className="block text-sm font-medium text-foreground mb-1.5">
                  Username
                </label>
                <input
                  id="shareUsername"
                  type="text"
                  value={shareUsername}
                  onChange={(e) => setShareUsername(e.target.value)}
                  placeholder="Enter username to share with"
                  className="w-full px-3 py-2.5 border border-border rounded-lg bg-white text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  autoFocus
                />
              </div>

              {shareError && (
                <div className="text-sm text-danger bg-danger/10 px-3 py-2 rounded-lg">
                  {shareError}
                </div>
              )}

              {shareSuccess && (
                <div className="text-sm text-success bg-success/10 px-3 py-2 rounded-lg">
                  {shareSuccess}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowShareModal(false);
                    setShareUsername("");
                    setShareError("");
                    setShareSuccess("");
                  }}
                  className="flex-1 py-2.5 px-4 border border-border rounded-lg text-foreground hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={sharing}
                  className="flex-1 py-2.5 px-4 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 transition-colors"
                >
                  {sharing ? "Sharing..." : "Share"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
