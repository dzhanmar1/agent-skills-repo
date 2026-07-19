"use client";

import { useEffect, useState, use } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function NoteEditor({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const isNew = id === "new";

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew) {
      const fetchNote = async () => {
        const { data, error } = await supabase
          .from("notes")
          .select("*")
          .eq("id", id)
          .single();

        if (data) {
          setTitle(data.title || "");
          setCategory(data.category || "");
          setContent(data.content || "");
        } else if (error) {
          console.error(error);
        }
      };
      fetchNote();
    }
  }, [id, isNew]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { title, category, content };
      if (isNew) {
        const { data, error } = await supabase.from("notes").insert(payload).select().single();
        if (error) throw error;
        if (data) router.push(`/note/${data.id}`);
      } else {
        const { error } = await supabase.from("notes").update(payload).eq("id", id);
        if (error) throw error;
        router.push("/");
      }
    } catch (err) {
      console.error("Failed to save:", err);
      alert("Failed to save note. Ensure 'notes' table exists in Supabase.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure?")) return;
    try {
      await supabase.from("notes").delete().eq("id", id);
      router.push("/");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <main>
      <div className="editor-container">
        <input
          type="text"
          className="input-field title"
          placeholder="Note Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        
        <input
          type="text"
          className="input-field"
          placeholder="Category (e.g. Planning, Code)"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />

        <textarea
          className="input-field"
          placeholder="Write your note or markdown here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        <div className="editor-actions">
          {!isNew && (
            <button className="btn btn-secondary" onClick={handleDelete} style={{ borderColor: 'red', color: 'red' }}>
              Delete
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => router.push("/")}>
            Cancel
          </button>
          <button className="btn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Note"}
          </button>
        </div>
      </div>
    </main>
  );
}
