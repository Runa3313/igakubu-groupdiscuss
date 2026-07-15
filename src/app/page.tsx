"use client";

import { themes } from "@/data/themes";
import { useRouter } from "next/navigation";

const C = {
  orange: "#F58220",
  gold: "#a68d60",
  text: "#333333",
  muted: "#666666",
  light: "#999999",
  bg: "#ffffff",
  bgGray: "#f5f5f5",
  bgOrange: "#FFF8F0",
  border: "#e8e8e8",
};

const categoryConfig: Record<string, { color: string; bg: string; border: string }> = {
  医療: { color: C.orange,   bg: "#FFF8F0", border: "#FDDBB4" },
  倫理: { color: C.gold,     bg: "#FAF7F0", border: "#E8D9B8" },
  政策: { color: "#8B5CF6",  bg: "#F5F3FF", border: "#DDD6FE" },
  社会: { color: "#0EA5E9",  bg: "#F0F9FF", border: "#BAE6FD" },
};

export default function Home() {
  const router = useRouter();

  return (
    <div style={{ background: C.bgGray, minHeight: "100vh", fontFamily: "'Inter', 'Noto Sans JP', sans-serif" }}>
      <style>{`
        .theme-card { transition: all 0.2s; cursor: pointer; }
        .theme-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(245,130,32,0.15) !important; border-color: ${C.orange} !important; }
        .theme-card:hover .arrow { color: ${C.orange}; }
      `}</style>

      {/* Header — 白背景＋オレンジアクセント */}
      <div style={{ background: C.bg, borderBottom: `3px solid ${C.orange}`, padding: "20px 24px" }}>
        <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, background: C.orange, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>🏥</div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 900, color: C.text, margin: 0, letterSpacing: 0.5 }}>
              医学部GD練習
            </h1>
            <p style={{ fontSize: 11, color: C.muted, margin: 0, letterSpacing: "0.05em" }}>
              テーマを選んでグループディスカッションを始めよう
            </p>
          </div>
        </div>
      </div>

      {/* テーマ一覧 */}
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "24px 16px" }}>
        {(["医療", "倫理", "政策", "社会"] as const).map((category) => {
          const categoryThemes = themes.filter((t) => t.category === category);
          if (categoryThemes.length === 0) return null;
          const cc = categoryConfig[category];
          return (
            <div key={category} style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <div style={{ width: 4, height: 18, background: cc.color, borderRadius: 2 }} />
                <span style={{ fontSize: 14, fontWeight: 900, color: cc.color }}>{category}</span>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: cc.bg, color: cc.color, border: `1px solid ${cc.border}`, fontWeight: 700 }}>
                  {categoryThemes.length}テーマ
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {categoryThemes.map((theme) => (
                  <div key={theme.id} className="theme-card" onClick={() => router.push(`/gd/${theme.id}`)}
                    style={{ background: C.bg, borderRadius: 12, padding: "16px 18px", border: `1.5px solid ${C.border}`, boxShadow: "0 1px 6px rgba(0,0,0,0.05)", display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ width: 4, height: 48, background: cc.color, borderRadius: 2, flexShrink: 0, opacity: 0.7 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                        <h2 style={{ fontSize: 15, fontWeight: 700, color: C.text, margin: 0 }}>{theme.title}</h2>
                        <div style={{ display: "flex", gap: 6 }}>
                          <span style={{ fontSize: 10, padding: "1px 7px", borderRadius: 20, background: C.bgOrange, color: C.orange, border: "1px solid #FDDBB4", fontWeight: 700 }}>⏱ {theme.duration}分</span>
                          <span style={{ fontSize: 10, padding: "1px 7px", borderRadius: 20, background: "#FAF7F0", color: C.gold, border: "1px solid #E8D9B8", fontWeight: 700 }}>💬 {theme.turns}往復</span>
                        </div>
                      </div>
                      <p style={{ fontSize: 12, color: C.muted, margin: "0 0 8px", lineHeight: 1.5 }}>{theme.description}</p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {theme.points.map((point, i) => (
                          <span key={i} style={{ fontSize: 10, background: cc.bg, color: cc.color, padding: "2px 8px", borderRadius: 20, border: `1px solid ${cc.border}`, fontWeight: 700 }}>{point}</span>
                        ))}
                      </div>
                    </div>
                    <span className="arrow" style={{ fontSize: 18, color: C.light, flexShrink: 0, transition: "color 0.2s" }}>→</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}