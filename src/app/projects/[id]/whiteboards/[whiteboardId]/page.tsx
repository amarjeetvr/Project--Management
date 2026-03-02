"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Editor, TLEditorSnapshot } from "tldraw";
import "tldraw/tldraw.css";

const Tldraw = dynamic(() => import("tldraw").then((mod) => mod.Tldraw), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full">
      <div className="animate-pulse text-muted text-lg">Loading editor...</div>
    </div>
  ),
});

interface WhiteboardData {
  id: string;
  name: string;
  projectId: string;
  state: TLEditorSnapshot | null;
}

export default function WhiteboardEditorPage() {
  const [whiteboard, setWhiteboard] = useState<WhiteboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const whiteboardId = params.whiteboardId as string;

  const fetchWhiteboard = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/projects/${projectId}/whiteboards/${whiteboardId}`
      );
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Whiteboard not found");
        return;
      }
      setWhiteboard(data.data);
    } catch {
      setError("Failed to load whiteboard");
    } finally {
      setLoading(false);
    }
  }, [projectId, whiteboardId, router]);

  useEffect(() => {
    fetchWhiteboard();
  }, [fetchWhiteboard]);

  // Cleanup auto-save timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const saveWhiteboard = useCallback(async () => {
    if (!editorRef.current || saving) return;

    const snapshot = editorRef.current.getSnapshot();

    setSaving(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/whiteboards/${whiteboardId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state: snapshot }),
        }
      );
      const data = await res.json();
      if (data.success) {
        setLastSaved(new Date());
      }
    } catch {
      console.error("Failed to save whiteboard");
    } finally {
      setSaving(false);
    }
  }, [projectId, whiteboardId, saving]);

  // Keyboard shortcut for saving (Ctrl+S)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        saveWhiteboard();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveWhiteboard]);

  function handleMount(editor: Editor) {
    editorRef.current = editor;

    // Load saved state if available
    if (
      whiteboard?.state &&
      typeof whiteboard.state === "object" &&
      Object.keys(whiteboard.state).length > 0
    ) {
      try {
        editor.loadSnapshot(whiteboard.state as Partial<TLEditorSnapshot>);
      } catch (err) {
        console.error("Failed to load saved state:", err);
      }
    }

    // Set up auto-save on changes (debounced at 5 seconds)
    const unsubscribe = editor.store.listen(
      () => {
        if (autoSaveTimerRef.current) {
          clearTimeout(autoSaveTimerRef.current);
        }
        autoSaveTimerRef.current = setTimeout(() => {
          saveWhiteboard();
        }, 5000);
      },
      { scope: "document", source: "user" }
    );

    return () => {
      unsubscribe();
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted text-lg">Loading whiteboard...</div>
      </div>
    );
  }

  if (error || !whiteboard) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-danger text-lg mb-4">{error || "Whiteboard not found"}</p>
          <button
            onClick={() => router.push(`/projects/${projectId}`)}
            className="text-primary hover:underline"
          >
            Back to Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Editor Header */}
      <header className="bg-card border-b border-border px-4 py-2 flex items-center justify-between z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(`/projects/${projectId}`)}
            className="text-muted hover:text-foreground transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-sm font-semibold text-foreground">{whiteboard.name}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {lastSaved && (
            <span className="text-xs text-muted">
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={saveWhiteboard}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 transition-colors"
          >
            {saving ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Save
              </>
            )}
          </button>
        </div>
      </header>

      {/* TLDraw Canvas */}
      <div className="flex-1 relative">
        <Tldraw onMount={handleMount} />
      </div>
    </div>
  );
}
