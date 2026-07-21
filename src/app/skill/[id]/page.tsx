"use client";

import { useEffect, useState, use } from "react";
import { supabase, type AISkillCommand } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Save, X, Download, Star, Copy, Plus, Trash2, Check, Loader2, Sparkles, Bookmark } from "lucide-react";

const cleanRepoUrl = (url: string) => {
  if (!url) return "";
  const match = url.match(/\[.*?\]\((.*?)\)/);
  return match ? match[1] : url;
};

const extractVariables = (text: string) => {
  const variables = new Set<string>();
  if (!text) return [];
  const doubleBrace = text.match(/\{\{([a-zA-Z0-9_.-]+)\}\}/g);
  if (doubleBrace) doubleBrace.forEach(v => variables.add(v.replace(/[{}]/g, "")));
  const angleBrace = text.match(/<([a-zA-Z0-9_-]+)>/g);
  if (angleBrace) angleBrace.forEach(v => variables.add(v.replace(/[<>]/g, "")));
  const squareBrace = text.match(/\[([a-zA-Z0-9_-]+)\]/g);
  if (squareBrace) squareBrace.forEach(v => variables.add(v.replace(/[\[\]]/g, "")));
  return Array.from(variables);
};

const replaceVariables = (text: string, values: { [key: string]: string }) => {
  if (!text) return "";
  let result = text;
  Object.entries(values).forEach(([key, val]) => {
    if (!val) return;
    result = result.split(`{{${key}}}`).join(val);
    result = result.split(`<${key}>`).join(val);
    result = result.split(`[${key}]`).join(val);
  });
  return result;
};

export default function SkillEditor({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const isNew = id === "new";

  const [name, setName] = useState("");
  const [category, setCategory] = useState("skill");
  const [description, setDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [installCommand, setInstallCommand] = useState("");
  const [commands, setCommands] = useState<AISkillCommand[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  
  const [editMode, setEditMode] = useState(isNew);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [templateValues, setTemplateValues] = useState<{ [key: string]: string }>({});
  const [allVariables, setAllVariables] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (!isNew) {
      const fetchSkill = async () => {
        const { data, error } = await supabase.from("ai_skills").select("*").eq("id", id).single();
        if (data) {
          setName(data.name || "");
          setCategory(data.category || "skill");
          setDescription(data.description || "");
          setRepoUrl(cleanRepoUrl(data.repo_url || ""));
          setInstallCommand(data.install_command || "");
          setCommands(data.commands || []);
        } else if (error) {
          console.error(error);
        }
        setLoading(false);
      };
      fetchSkill();
    }
  }, [id, isNew]);

  useEffect(() => {
    const vars = new Set<string>();
    extractVariables(description).forEach(v => vars.add(v));
    extractVariables(installCommand).forEach(v => vars.add(v));
    commands.forEach(cmd => extractVariables(cmd.command).forEach(v => vars.add(v)));
    setAllVariables(Array.from(vars));
  }, [description, installCommand, commands]);

  const handleSave = async () => {
    if (!name.trim() || !description.trim()) {
      alert("Пожалуйста, заполните обязательные поля (Название и Описание).");
      return;
    }
    setSaving(true);
    try {
      const payload = { name, category, description, repo_url: repoUrl, install_command: installCommand, commands };
      if (isNew) {
        const { data, error } = await supabase.from("ai_skills").insert(payload).select().single();
        if (error) throw error;
        if (data) router.push(`/skill/${data.id}`);
      } else {
        const { error } = await supabase.from("ai_skills").update(payload).eq("id", id);
        if (error) throw error;
        setEditMode(false);
      }
    } catch (err: any) {
      alert(`Failed to save: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleFavorite = async (index: number) => {
    const newCmds = [...commands];
    newCmds[index].is_favorite = !newCmds[index].is_favorite;
    setCommands(newCmds);

    if (!isNew && !editMode) {
      try {
        await supabase.from("ai_skills").update({ commands: newCmds }).eq("id", id);
      } catch (err) {
        console.error("Failed to sync favorite toggle", err);
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (editMode && (e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      if (e.key === 'Escape') {
        if (showImportModal) setShowImportModal(false);
        else if (editMode && !isNew) setEditMode(false);
        else router.push('/');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this skill permanently?")) return;
    try {
      await supabase.from("ai_skills").delete().eq("id", id);
      router.push("/");
    } catch (err) {
      console.error(err);
    }
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText);
      if (parsed.name) setName(parsed.name);
      if (parsed.description) setDescription(parsed.description);
      if (parsed.repo_url) setRepoUrl(parsed.repo_url);
      if (parsed.category) setCategory(parsed.category);
      if (parsed.install_command) setInstallCommand(parsed.install_command);
      if (parsed.commands && Array.isArray(parsed.commands)) setCommands(parsed.commands);
      setShowImportModal(false);
      setImportText("");
    } catch {
      alert("Invalid JSON format");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => setImportText(event.target?.result as string || "");
    reader.readAsText(file);
  };

  const handleAiAutoFill = async () => {
    if (!repoUrl) return;
    setAiLoading(true);
    try {
      let repoPath = repoUrl.replace("https://github.com/", "").replace("http://github.com/", "");
      if (repoPath.endsWith("/")) repoPath = repoPath.slice(0, -1);
      const parts = repoPath.split("/");
      const owner = parts[parts.length - 2];
      const repo = parts[parts.length - 1];

      const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers: { Accept: "application/vnd.github.v3.raw" }});
      if (!readmeRes.ok) throw new Error("Не удалось получить README файл. Проверьте URL.");
      const readmeText = await readmeRes.text();

      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) throw new Error("Gemini API key is missing.");

      const prompt = `Вы эксперт. Верни строго JSON.
ВАЖНОЕ ПРАВИЛО: Все текстовые поля (название, описание, заголовки команд) должны быть СТРОГО НА РУССКОМ ЯЗЫКЕ.
ОПРЕДЕЛЕНИЕ КАТЕГОРИИ: Выбери одну из следующих категорий (поле category):
- "skill": если это навык/плагин для ИИ-агента.
- "tool": если это утилита, CLI-скрипт, библиотека или инструмент для разработчика.
- "soft": если это полноценная программа, десктопное приложение (например, OpenMontage, браузеры и т.д.).
- "prompt": если это текстовый промпт.
- "other": если ничего не подошло.

{
  "name": "Название проекта (можно оставить на англ, если это бренд)",
  "description": "Подробное описание проекта (СТРОГО НА РУССКОМ)",
  "category": "tool",
  "install_command": "Команда установки",
  "commands": [ { "title": "Описание команды (НА РУССКОМ)", "command": "Команда", "is_favorite": true } ]
}
README:
${readmeText.substring(0, 15000)}
`;
      const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });

      if (!geminiRes.ok) throw new Error(`HTTP ${geminiRes.status}`);
      const geminiData = await geminiRes.json();
      const textResponse = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textResponse) throw new Error("Пустой ответ от ИИ.");

      const cleanJsonStr = textResponse.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(cleanJsonStr);

      if (parsed.name) setName(parsed.name);
      if (parsed.description) setDescription(parsed.description);
      if (parsed.category) setCategory(parsed.category);
      if (parsed.install_command) setInstallCommand(parsed.install_command);
      if (parsed.commands && Array.isArray(parsed.commands)) setCommands(parsed.commands);
    } catch (err: any) {
      alert(`Ошибка автозаполнения ИИ: ${err.message || err}`);
    } finally {
      setAiLoading(false);
    }
  };

  const copyToClipboard = (text: string, cid: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(cid);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const sortedCommandsWithIndex = commands.map((cmd, i) => ({ ...cmd, originalIndex: i })).sort((a, b) => {
    if (a.is_favorite === b.is_favorite) return 0;
    return a.is_favorite ? -1 : 1;
  });

  if (loading) {
    return (
      <div className="ide-layout">
        <div style={{ width: '60px', borderRight: '1px solid var(--border-dim)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '1.5rem', backgroundColor: 'var(--bg-sidebar)' }}>
          <button className="btn-icon" onClick={() => router.push("/")}><ArrowLeft size={20} /></button>
        </div>
        <div className="ide-left" style={{ padding: '2rem' }}>
          <div style={{ height: '20px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '30%', marginBottom: '2rem', opacity: 0.5 }}></div>
          <div style={{ height: '40px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '70%', marginBottom: '1rem', opacity: 0.5 }}></div>
          <div style={{ height: '10px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '100%', marginBottom: '0.5rem', opacity: 0.5 }}></div>
          <div style={{ height: '10px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '80%', opacity: 0.5 }}></div>
        </div>
        <div className="ide-right" style={{ padding: '2rem' }}>
          <div style={{ height: '100px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '100%', marginBottom: '1rem', opacity: 0.5 }}></div>
          <div style={{ height: '100px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '100%', opacity: 0.5 }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="ide-layout">
      {/* Side Nav */}
      <div style={{ width: '60px', borderRight: '1px solid var(--border-dim)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '1.5rem', backgroundColor: 'var(--bg-sidebar)' }}>
        <button className="btn-icon" onClick={() => router.push("/")} title="Back to Dashboard">
          <ArrowLeft size={20} />
        </button>
      </div>

      {/* Left Config Pane */}
      <motion.div layout className="ide-left">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
            {editMode ? "CONFIG_EDITOR" : "SKILL_METADATA"}
          </div>
          {editMode ? (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                <Save size={14} /> {saving ? "SAVING..." : "SAVE"}
              </button>
              {!isNew && <button className="btn" onClick={() => setEditMode(false)}><X size={14} /> CANCEL</button>}
            </div>
          ) : (
            <button className="btn" onClick={() => setEditMode(true)}>EDIT_CONFIG</button>
          )}
        </div>

        {editMode ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flexGrow: 1 }}>
            <input 
              type="text" 
              className="inline-input inline-title" 
              placeholder="Skill Name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <select className="inline-input" style={{ width: 'auto', fontFamily: 'monospace' }} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="skill">category: skill</option>
                <option value="soft">category: soft</option>
                <option value="prompt">category: prompt</option>
                <option value="tool">category: tool</option>
                <option value="other">category: other</option>
              </select>
            </div>

            <textarea 
              className="inline-input inline-desc" 
              placeholder="Description..." 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
            />

            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontFamily: 'monospace' }}>REPOSITORY_URL</div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  className="inline-input" 
                  style={{ border: '1px solid var(--border-dim)', padding: '0.5rem', flexGrow: 1 }}
                  placeholder="https://github.com/..." 
                  value={repoUrl} 
                  onChange={(e) => setRepoUrl(e.target.value)} 
                />
                <button className="btn" onClick={handleAiAutoFill} disabled={aiLoading || !repoUrl} style={{ width: '40px', padding: 0 }}>
                  {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontFamily: 'monospace' }}>INSTALL_COMMAND</div>
              <input 
                type="text" 
                className="inline-input" 
                style={{ border: '1px solid var(--border-dim)', padding: '0.5rem', fontFamily: 'monospace', color: 'var(--accent-cyan)' }}
                placeholder="npm i -g package" 
                value={installCommand} 
                onChange={(e) => setInstallCommand(e.target.value)} 
              />
            </div>

            {!isNew && (
              <div style={{ marginTop: 'auto', paddingTop: '2rem' }}>
                <button className="btn" onClick={handleDelete} style={{ color: 'var(--danger)', borderColor: 'var(--border-dim)', width: '100%' }}>
                  <Trash2 size={14} /> DELETE_SKILL
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flexGrow: 1 }}>
            <h1 className="inline-title">{name}</h1>
            <div style={{ display: 'flex', gap: '1rem', fontFamily: 'monospace', fontSize: '0.9rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>type:</span> <span style={{ color: 'var(--text-primary)' }}>{category}</span>
              {repoUrl && (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>|</span> 
                  <a href={cleanRepoUrl(repoUrl)} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-cyan)' }}>github_link ↗</a>
                </>
              )}
            </div>

            <p className="inline-desc">{replaceVariables(description, templateValues)}</p>

            {installCommand && (
              <div className="terminal-window">
                <div className="terminal-header">
                  <div className="terminal-title" style={{ marginLeft: 0 }}>install.sh</div>
                </div>
                <div className="terminal-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>$ {replaceVariables(installCommand, templateValues)}</span>
                  <button className="btn-icon" onClick={() => copyToClipboard(replaceVariables(installCommand, templateValues), "install")}>
                    {copiedId === "install" ? <Check size={14} style={{ color: "var(--accent-cyan)" }} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            )}

            {allVariables.length > 0 && (
              <div style={{ marginTop: '2rem' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem', fontFamily: 'monospace' }}>ENVIRONMENT_VARS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {allVariables.map((v) => (
                    <div key={v} style={{ display: 'flex', alignItems: 'center' }}>
                      <label style={{ width: '120px', fontFamily: 'monospace', color: 'var(--text-muted)' }}>{v}=</label>
                      <input 
                        type="text" 
                        placeholder="..." 
                        value={templateValues[v] || ""} 
                        onChange={(e) => setTemplateValues({ ...templateValues, [v]: e.target.value })} 
                        className="inline-input" 
                        style={{ borderBottom: '1px solid var(--border-dim)' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* Right Terminal Pane */}
      <motion.div layout className="ide-right">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>TERMINAL_OUTPUT</div>
          {editMode && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn" onClick={() => setShowImportModal(true)} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}>
                <Download size={14} /> IMPORT_JSON
              </button>
              <button className="btn" onClick={() => setCommands([...commands, { title: "", command: "", is_favorite: false }])} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}>
                <Plus size={14} /> NEW_CMD
              </button>
            </div>
          )}
        </div>

        {editMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <AnimatePresence>
              {commands.map((cmd, i) => (
                <motion.div 
                  key={i} 
                  initial={{ opacity: 0, scale: 0.98 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="terminal-window"
                >
                  <div className="terminal-header" style={{ padding: '0.25rem 1rem' }}>
                    <input 
                      type="text" 
                      className="inline-input" 
                      style={{ fontSize: '0.8rem', padding: 0 }}
                      placeholder="Command Title" 
                      value={cmd.title} 
                      onChange={(e) => { const newCmds = [...commands]; newCmds[i].title = e.target.value; setCommands(newCmds); }} 
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
                      <button type="button" className="btn-icon" onClick={() => toggleFavorite(i)} style={{ color: cmd.is_favorite ? '#fff' : 'var(--text-muted)' }}>
                        <Bookmark size={14} fill={cmd.is_favorite ? 'currentColor' : 'none'} />
                      </button>
                      <button className="btn-icon" onClick={() => { const newCmds = [...commands]; newCmds.splice(i, 1); setCommands(newCmds); }} style={{ color: 'var(--danger)' }}>
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="terminal-body" style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-muted)', marginRight: '0.5rem' }}>$</span>
                    <input 
                      type="text" 
                      className="inline-input" 
                      style={{ color: 'var(--accent-cyan)', fontFamily: 'monospace', padding: 0 }}
                      placeholder="/execute..." 
                      value={cmd.command} 
                      onChange={(e) => { const newCmds = [...commands]; newCmds[i].command = e.target.value; setCommands(newCmds); }} 
                    />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {commands.length === 0 && <div style={{ color: 'var(--text-muted)', fontFamily: 'monospace', textAlign: 'center', padding: '2rem' }}>No commands.</div>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <AnimatePresence>
              {sortedCommandsWithIndex.map((cmd) => (
                <motion.div 
                  key={cmd.title + cmd.command} 
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="terminal-window" 
                  style={{ border: cmd.is_favorite ? '1px solid var(--border-focus)' : '1px solid var(--border-dim)' }}
                >
                  <div className="terminal-header">
                    <div className="terminal-title" style={{ marginLeft: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: cmd.is_favorite ? '#fff' : 'var(--text-muted)' }}>
                      {cmd.is_favorite && <Bookmark size={12} fill="currentColor" />}
                      {cmd.title}
                    </div>
                    <button className="btn-icon" onClick={() => toggleFavorite(cmd.originalIndex)} style={{ marginLeft: 'auto', color: cmd.is_favorite ? '#fff' : 'var(--text-muted)' }}>
                      <Bookmark size={14} fill={cmd.is_favorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="terminal-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span>$ {replaceVariables(cmd.command, templateValues)}</span>
                    <button className="btn-icon" onClick={() => copyToClipboard(replaceVariables(cmd.command, templateValues), cmd.command)} style={{ marginTop: '-0.2rem' }}>
                      {copiedId === cmd.command ? <Check size={14} style={{ color: "var(--accent-cyan)" }} /> : <Copy size={14} />}
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {sortedCommandsWithIndex.length === 0 && <div style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>$ echo "No commands found."</div>}
          </div>
        )}
      </motion.div>

      {showImportModal && (
        <AnimatePresence>
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}
          >
            <motion.div 
              initial={{ scale: 0.95 }} 
              animate={{ scale: 1 }} 
              className="modal-content"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-dim)', padding: '2rem', width: '500px' }}
            >
              <h3 style={{ fontFamily: 'var(--font-outfit)', fontSize: '1.5rem', marginBottom: '1rem' }}>IMPORT_JSON</h3>
              <textarea
                className="inline-input"
                style={{ minHeight: '200px', fontFamily: 'monospace', fontSize: '0.8rem', border: '1px solid var(--border-dim)', padding: '1rem', width: '100%', marginBottom: '1rem' }}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{\n  "name": "skill_name",\n  "commands": []\n}'
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button className="btn" onClick={() => setShowImportModal(false)}>CANCEL</button>
                <button className="btn btn-primary" onClick={handleImport}>IMPORT</button>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
