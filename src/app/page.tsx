"use client";

import { useEffect, useState } from "react";
import { supabase, type AISkill } from "@/lib/supabase";
import Link from "next/link";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Wrench, Terminal, Cpu, Layout, FileCode2, Search, Plus, Zap, Bookmark } from "lucide-react";

const categoryMap: { [key: string]: { label: string; colorClass: string; icon: any } } = {
  skill: { label: "Навык", colorClass: "badge-skill", icon: Cpu },
  soft: { label: "Софт", colorClass: "badge-soft", icon: Layout },
  prompt: { label: "Промпт", colorClass: "badge-prompt", icon: FileCode2 },
  tool: { label: "Инструмент", colorClass: "badge-tool", icon: Wrench },
  "инструмент": { label: "Инструмент", colorClass: "badge-tool", icon: Wrench },
  other: { label: "Другое", colorClass: "badge-other", icon: Terminal },
  "прочее": { label: "Другое", colorClass: "badge-other", icon: Terminal },
};

export default function Home() {
  const [skills, setSkills] = useState<AISkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    const fetchSkills = async () => {
      const { data, error } = await supabase
        .from("ai_skills")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setSkills(data);
      }
      setLoading(false);
    };
    fetchSkills();
  }, []);

  const getCategoryInfo = (cat: string) => {
    const normalized = cat?.toLowerCase() || "other";
    return categoryMap[normalized] || categoryMap.other;
  };

  const filterCategories = [
    { key: "all", label: "Все" },
    { key: "skill", label: "Навыки" },
    { key: "prompt", label: "Промпты" },
    { key: "tool", label: "Инструменты" },
    { key: "soft", label: "Софт" },
    { key: "other", label: "Другое" }
  ];

  const filteredSkills = skills
    .filter((skill) => {
      const nameMatch = (skill.name || "").toLowerCase().includes(searchQuery.toLowerCase());
      const descMatch = (skill.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      
      const normalizedCat = skill.category === "инструмент" ? "tool" : (skill.category === "прочее" ? "other" : skill.category);
      const categoryMatch = selectedCategory === "all" || normalizedCat === selectedCategory;
      
      return (nameMatch || descMatch) && categoryMatch;
    })
    .sort((a, b) => {
      // Sort favorites first
      if (a.is_favorite === b.is_favorite) return 0;
      return a.is_favorite ? -1 : 1;
    });

  const toggleFavorite = async (e: React.MouseEvent, id: string, currentFav: boolean) => {
    e.preventDefault(); // Prevent Link navigation
    e.stopPropagation();

    // Optimistic UI update
    setSkills(skills.map(s => s.id === id ? { ...s, is_favorite: !currentFav } : s));

    try {
      await supabase.from("ai_skills").update({ is_favorite: !currentFav }).eq("id", id);
    } catch (err) {
      console.error("Failed to toggle favorite", err);
    }
  };

  const container: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const item: Variants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 400, damping: 30 } }
  };


  return (
    <>
      <div className="sidebar">
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
          <Zap size={24} color="var(--text-primary)" />
          <h1 style={{ fontSize: '1.2rem', margin: 0 }}>AI Skills Base</h1>
        </Link>
        
        <Link href="/skill/new" className="btn btn-primary" style={{ width: '100%', marginBottom: '2rem' }}>
          <Plus size={16} /> New Skill
        </Link>

        <div className="search-input-container">
          <Search size={16} color="var(--text-muted)" />
          <input 
            type="text" 
            placeholder="Search skills..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
          />
        </div>

        <div className="category-menu">
          <div style={{ fontSize: '0.75rem', color: 'var(--border-focus)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', marginTop: '1rem' }}>Categories</div>
          {filterCategories.map((cat) => (
            <div 
              key={cat.key} 
              className={`category-item ${selectedCategory === cat.key ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat.key)}
            >
              {cat.label}
              <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: selectedCategory === cat.key ? '#666' : 'var(--border-focus)' }}>
                {cat.key === 'all' ? skills.length : skills.filter(s => (s.category === "инструмент" ? "tool" : (s.category === "прочее" ? "other" : s.category)) === cat.key).length}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="main-content">
        <div style={{ padding: '2rem 2rem 0', borderBottom: '1px solid var(--border-dim)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 500 }}>{filterCategories.find(c => c.key === selectedCategory)?.label}</h2>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{filteredSkills.length} items</div>
          </div>
        </div>

        <AnimatePresence mode="popLayout">
          {loading ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="bento-grid"
            >
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bento-card" style={{ opacity: 0.5 }}>
                  <div style={{ height: '20px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '60%', marginBottom: '1rem' }}></div>
                  <div style={{ height: '10px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '100%', marginBottom: '0.5rem' }}></div>
                  <div style={{ height: '10px', backgroundColor: 'var(--border-dim)', borderRadius: '4px', width: '80%' }}></div>
                </div>
              ))}
            </motion.div>
          ) : filteredSkills.length === 0 ? (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              style={{ padding: '4rem 2rem', color: 'var(--text-muted)' }}
            >
              No skills found.
            </motion.div>
          ) : (
            <motion.div 
              className="bento-grid"
              variants={container}
              initial="hidden"
              animate="show"
            >
              {filteredSkills.map((skill) => {
                const catInfo = getCategoryInfo(skill.category);
                const Icon = catInfo.icon;
                return (
                  <Link href={`/skill/${skill.id}`} key={skill.id}>
                    <motion.div variants={item} className="bento-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div className="bento-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {skill.name || "Untitled"}
                          <button 
                            className="btn-icon" 
                            onClick={(e) => toggleFavorite(e, skill.id, skill.is_favorite || false)}
                            style={{ color: skill.is_favorite ? '#fff' : 'var(--text-muted)' }}
                          >
                            <Bookmark size={14} fill={skill.is_favorite ? "currentColor" : "none"} />
                          </button>
                        </div>
                        {skill.category && (
                          <div className={`badge ${catInfo.colorClass}`}>
                            <Icon size={12} /> {catInfo.label}
                          </div>
                        )}
                      </div>
                      <div className="bento-card-desc">
                        {skill.description ? skill.description.substring(0, 120) + (skill.description.length > 120 ? "..." : "") : "No description."}
                      </div>
                      <div className="bento-card-footer">
                        <span>{skill.commands?.length || 0} cmds</span>
                        <span style={{ fontFamily: 'var(--font-inter)' }}>→</span>
                      </div>
                    </motion.div>
                  </Link>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
