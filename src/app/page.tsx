import { supabase, type Note } from "@/lib/supabase";
import Link from "next/link";

// Force dynamic to always fetch the latest notes from Supabase
export const dynamic = 'force-dynamic';

export default async function Home() {
  const { data: notes, error } = await supabase
    .from("notes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error && error.code !== "42P01") {
    // 42P01 means table does not exist yet.
    console.error("Supabase Error:", error);
  }

  const safeNotes: Note[] = notes || [];

  return (
    <main>
      {safeNotes.length === 0 ? (
        <div style={{ textAlign: "center", marginTop: "4rem" }}>
          <h2>No notes found.</h2>
          <p style={{ color: "#888", marginBottom: "2rem" }}>
            Either your database is empty, or you haven't created the <strong>notes</strong> table yet.
          </p>
        </div>
      ) : (
        <div className="notes-grid">
          {safeNotes.map((note) => (
            <Link href={`/note/${note.id}`} key={note.id} className="note-card">
              <div className="note-card-title">{note.title || "Untitled Note"}</div>
              {note.category && (
                <div className="note-card-meta">📁 {note.category}</div>
              )}
              <div className="note-card-excerpt">
                {note.content ? note.content.substring(0, 100) + "..." : "Empty"}
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
