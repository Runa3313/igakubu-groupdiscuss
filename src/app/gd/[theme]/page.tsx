"use client";

import { use, useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { themes } from "@/data/themes";
import { characters, defaultSettings } from "@/data/characters";
import { CharacterSettings, PracticeMode } from "@/types";

// StudyKarte カラー定数
const C = {
  orange: "#F58220",
  gold: "#a68d60",
  goldDark: "#8f7950",
  red: "#EF413D",
  text: "#333333",
  sub: "#494949",
  muted: "#666666",
  light: "#999999",
  bg: "#ffffff",
  bgGray: "#f5f5f5",
  bgCard: "#fafafa",
  bgOrange: "#FFF8F0",
  border: "#e8e8e8",
};

type Turn = {
  speaker: string;
  characterId: string;
  emoji: string;
  color: string;
  stance: string;
  message: string;
  innerVoice: string;
};

type Feedback = {
  good: string;
  improve: string;
  tip: string;
};

type ChatMessage =
  | { type: "turn"; turn: Turn; showInner: boolean }
  | { type: "user"; content: string; feedback?: Feedback }
  | { type: "prompt"; text: string };

type Scores = {
  listening: number;
  logic: number;
  empathy: number;
  redirect: number;
  timing: number;
  specificity: number;
};

const colorMap: Record<string, { bubble: string; icon: string; border: string }> = {
  blue:   { bubble: "#EEF4FF", icon: "#3B82F6", border: "#BFDBFE" },
  red:    { bubble: "#FFF1F1", icon: "#EF4444", border: "#FECACA" },
  green:  { bubble: "#F0FDF4", icon: "#22C55E", border: "#BBF7D0" },
  yellow: { bubble: "#FFFBEB", icon: "#F59E0B", border: "#FDE68A" },
};

const stanceStyle: Record<string, { bg: string; color: string; border: string }> = {
  賛成: { bg: "#F0FDF4", color: "#15803D", border: "#BBF7D0" },
  反対: { bg: "#FFF1F1", color: "#DC2626", border: "#FECACA" },
  中立: { bg: C.bgGray, color: C.muted, border: C.border },
};

const quirkOptions = [
  "データや統計を引用しがち",
  "結論を先に言いすぎる",
  "「でも〜」から話し始めがち",
  "話が突然飛ぶ",
  "論点をずらしがち",
  "話が長くなりがち",
  "他の人の意見に同調しすぎる",
  "感情的になりやすい",
];

const scoreConfig = [
  { key: "listening"   as const, label: "傾聴力",     icon: "👂", color: "#3B82F6" },
  { key: "logic"       as const, label: "論理性",     icon: "🧠", color: "#8B5CF6" },
  { key: "empathy"     as const, label: "包容力",     icon: "🤝", color: "#22C55E" },
  { key: "redirect"    as const, label: "軌道修正",   icon: "🧭", color: C.orange },
  { key: "timing"      as const, label: "タイミング", icon: "⏱", color: "#0EA5E9" },
  { key: "specificity" as const, label: "具体性",     icon: "📌", color: C.red },
];

// 残り時間表示
function TimerDisplay({ secondsLeft, totalSeconds }: { secondsLeft: number; totalSeconds: number }) {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = secondsLeft / totalSeconds;
  const color = pct > 0.5 ? "#22C55E" : pct > 0.25 ? C.orange : C.red;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 60, height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct * 100}%`, background: color, borderRadius: 3, transition: "width 1s linear" }} />
      </div>
      <span style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 700, color, minWidth: 40 }}>
        {mins}:{String(secs).padStart(2, "0")}
      </span>
    </div>
  );
}

function ScoreBar({ label, icon, value, color }: { label: string; icon: string; value: number; color: string }) {
  const grade = value >= 80 ? "#22C55E" : value >= 60 ? C.orange : value >= 40 ? C.gold : C.red;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: C.sub }}>{icon} {label}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: grade }}>{value}</span>
      </div>
      <div style={{ height: 6, background: C.bgGray, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value}%`, background: color, borderRadius: 3, transition: "width 0.7s ease" }} />
      </div>
    </div>
  );
}

function FeedbackCard({ feedback }: { feedback: Feedback }) {
  if (!feedback.good && !feedback.improve) return null;
  return (
    <div style={{ margin: "8px 16px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.bg, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
      {feedback.good && (
        <div style={{ display: "flex", gap: 8, padding: "10px 12px", borderBottom: `1px solid ${C.border}` }}>
          <span>✅</span>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#15803D", marginBottom: 2 }}>良かった点</div>
            <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.6, margin: 0 }}>{feedback.good}</p>
          </div>
        </div>
      )}
      {feedback.improve && (
        <div style={{ display: "flex", gap: 8, padding: "10px 12px", borderBottom: `1px solid ${C.border}` }}>
          <span>💡</span>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.orange, marginBottom: 2 }}>こうするともっとgood</div>
            <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.6, margin: 0 }}>{feedback.improve}</p>
          </div>
        </div>
      )}
      {feedback.tip && (
        <div style={{ display: "flex", gap: 8, padding: "10px 12px" }}>
          <span>🎯</span>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.gold, marginBottom: 2 }}>次の発言へのヒント</div>
            <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.6, margin: 0 }}>{feedback.tip}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function CharacterModal({
  character, settings, onSave, onClose,
}: {
  character: (typeof characters)[0];
  settings: CharacterSettings;
  onSave: (s: CharacterSettings) => void;
  onClose: () => void;
}) {
  const [local, setLocal] = useState<CharacterSettings>({ ...settings, quirks: [...(settings.quirks ?? [])] });
  const toggleQuirk = (q: string) => setLocal((prev) => ({
    ...prev, quirks: prev.quirks.includes(q) ? prev.quirks.filter((x) => x !== q) : [...prev.quirks, q],
  }));
  const cm = colorMap[character.color];
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div style={{ background: C.bg, borderRadius: 16, padding: 24, width: 320, boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div style={{ width: 48, height: 48, borderRadius: "50%", background: cm.icon, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#fff" }}>{character.emoji}</div>
          <div>
            <div style={{ fontWeight: 700, color: C.text }}>{character.name}</div>
            <div style={{ fontSize: 11, color: C.light }}>{character.personality}</div>
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: C.muted, display: "block", marginBottom: 8 }}>賢さレベル</label>
          <div style={{ display: "flex", gap: 8 }}>
            {[1,2,3,4,5].map((v) => (
              <button key={v} onClick={() => setLocal({ ...local, smartness: v })}
                style={{ flex: 1, padding: "6px 0", borderRadius: 8, border: "none", background: local.smartness >= v ? "#F59E0B" : C.bgGray, color: local.smartness >= v ? "#fff" : C.light, cursor: "pointer", fontSize: 14, fontWeight: 700 }}>★</button>
            ))}
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: C.muted, display: "block", marginBottom: 8 }}>スタンス</label>
          <div style={{ display: "flex", gap: 8 }}>
            {(["賛成","中立","反対"] as const).map((s) => {
              const st = stanceStyle[s];
              const selected = local.stance === s;
              return (
                <button key={s} onClick={() => setLocal({ ...local, stance: s })}
                  style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1px solid ${selected ? st.border : C.border}`, background: selected ? st.bg : C.bg, color: selected ? st.color : C.muted, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>{s}</button>
              );
            })}
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: C.muted, display: "block", marginBottom: 4 }}>
            癖 <span style={{ fontWeight: 400, color: C.light }}>（複数選択OK）</span>
          </label>
          {local.quirks.length > 0 && <div style={{ fontSize: 11, color: C.orange, marginBottom: 6 }}>{local.quirks.length}個選択中</div>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {quirkOptions.map((q) => {
              const sel = local.quirks.includes(q);
              return (
                <button key={q} onClick={() => toggleQuirk(q)}
                  style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, border: `1px solid ${sel ? C.orange : C.border}`, background: sel ? C.bgOrange : C.bg, color: sel ? C.orange : C.muted, cursor: "pointer", fontWeight: sel ? 700 : 400 }}>
                  {sel ? "✓ " : ""}{q}
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: `1px solid ${C.border}`, background: C.bg, color: C.muted, cursor: "pointer", fontSize: 13 }}>キャンセル</button>
          <button onClick={() => { onSave(local); onClose(); }} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "none", background: C.orange, color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>保存</button>
        </div>
      </div>
    </div>
  );
}

function ScoreModal({
  scores, totalScore, latestFeedback, characterSettings, onClose, onOpenCharacter,
}: {
  scores: Scores;
  totalScore: number;
  latestFeedback: Feedback | null;
  characterSettings: CharacterSettings[];
  onClose: () => void;
  onOpenCharacter: (c: (typeof characters)[0]) => void;
}) {
  const gradeLabel = totalScore >= 80 ? "優秀" : totalScore >= 65 ? "良好" : totalScore >= 50 ? "普通" : "要練習";
  const gradeColor = totalScore >= 80 ? "#22C55E" : totalScore >= 65 ? C.orange : totalScore >= 50 ? C.gold : C.red;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 40, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: C.bg, borderRadius: "24px 24px 0 0", width: "100%", maxHeight: "80vh", overflowY: "auto", paddingBottom: 32 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 8px" }}>
          <div style={{ width: 40, height: 4, background: C.border, borderRadius: 2 }} />
        </div>
        <div style={{ padding: "0 20px" }}>
          <div style={{ background: C.bgOrange, borderRadius: 16, padding: 16, textAlign: "center", border: `1px solid ${C.border}`, marginBottom: 16 }}>
            <div style={{ fontSize: 48, fontWeight: 900, color: gradeColor, lineHeight: 1 }}>{totalScore}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: gradeColor, marginTop: 4 }}>{gradeLabel}</div>
          </div>
          <div style={{ marginBottom: 16 }}>
            {scoreConfig.map(({ key, label, icon, color }) => (
              <ScoreBar key={key} label={label} icon={icon} value={scores[key]} color={color} />
            ))}
          </div>
          {latestFeedback && (latestFeedback.good || latestFeedback.improve) && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>最新フィードバック</div>
              {latestFeedback.good && (
                <div style={{ padding: 12, background: "#F0FDF4", borderRadius: 10, border: "1px solid #BBF7D0", marginBottom: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#15803D", marginBottom: 4 }}>✅ 良かった点</div>
                  <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.6, margin: 0 }}>{latestFeedback.good}</p>
                </div>
              )}
              {latestFeedback.improve && (
                <div style={{ padding: 12, background: C.bgOrange, borderRadius: 10, border: `1px solid ${C.border}`, marginBottom: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.orange, marginBottom: 4 }}>💡 改善ポイント</div>
                  <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.6, margin: 0 }}>{latestFeedback.improve}</p>
                </div>
              )}
              {latestFeedback.tip && (
                <div style={{ padding: 12, background: "#FAFAF5", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.gold, marginBottom: 4 }}>🎯 次のヒント</div>
                  <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.6, margin: 0 }}>{latestFeedback.tip}</p>
                </div>
              )}
            </div>
          )}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>参加者（タップで設定）</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {characters.map((c) => {
                const s = characterSettings.find((s) => s.characterId === c.id) ?? defaultSettings.find((s) => s.characterId === c.id)!;
                const st = stanceStyle[s.stance];
                return (
                  <button key={c.id} onClick={() => { onOpenCharacter(c); onClose(); }}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, background: C.bgCard, borderRadius: 10, border: `1px solid ${C.border}`, cursor: "pointer" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: colorMap[c.color].icon, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#fff", flexShrink: 0 }}>{c.emoji}</div>
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{c.name}</div>
                      <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 20, background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontWeight: 700 }}>{s.stance}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GDPage({ params }: { params: Promise<{ theme: string }> }) {
  const { theme: themeId } = use(params);
  const router = useRouter();
  const theme = themes.find((t) => t.id === themeId);

  const [phase, setPhase] = useState<"mode" | "started">("mode");
  const [practiceMode, setPracticeMode] = useState<PracticeMode | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [rawMessages, setRawMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [waitingForUser, setWaitingForUser] = useState(false);
  const [lastSpeakers, setLastSpeakers] = useState<string[]>([]);
  const [scores, setScores] = useState<Scores>({ listening: 50, logic: 50, empathy: 50, redirect: 50, timing: 50, specificity: 50 });
  const [latestFeedback, setLatestFeedback] = useState<Feedback | null>(null);
  const [characterSettings, setCharacterSettings] = useState<CharacterSettings[]>(defaultSettings);
  const [modalCharacter, setModalCharacter] = useState<(typeof characters)[0] | null>(null);
  const [scorePanelOpen, setScorePanelOpen] = useState(true);
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, loading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }, [input]);

  // タイマー管理
  useEffect(() => {
    if (started && practiceMode === "time" && secondsLeft > 0) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [started, practiceMode]);

  if (!theme) return <div style={{ padding: 32, textAlign: "center" }}>テーマが見つかりません</div>;

  const totalScore = Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / Object.values(scores).length);
  const gradeLabel = totalScore >= 80 ? "優秀" : totalScore >= 65 ? "良好" : totalScore >= 50 ? "普通" : "要練習";
  const gradeColor = totalScore >= 80 ? "#22C55E" : totalScore >= 65 ? C.orange : totalScore >= 50 ? C.gold : C.red;

  const getSettings = (id: string) =>
    characterSettings.find((s) => s.characterId === id) ?? defaultSettings.find((s) => s.characterId === id)!;

  const getStanceForCharacter = (characterId: string): string => {
    const s = characterSettings.find((s) => s.characterId === characterId);
    return s?.stance ?? "中立";
  };

  const callAPI = useCallback(async (userMessage?: string) => {
    setLoading(true);
    setWaitingForUser(false);
    setLatestFeedback(null);
    try {
      const res = await fetch("/api/gd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          themeId, messages: rawMessages, userMessage, scores, characterSettings,
          mode: practiceMode, secondsLeft,
        }),
      });
      const data = await res.json();
      const newChats: ChatMessage[] = [];
      if (userMessage) {
        newChats.push({ type: "user", content: userMessage, feedback: data.feedback });
        if (data.feedback?.good || data.feedback?.improve) setLatestFeedback(data.feedback);
      }
      for (const turn of data.turns) {
        newChats.push({ type: "turn", turn: { ...turn, stance: getStanceForCharacter(turn.characterId) }, showInner: false });
      }
      if (data.userTurn && data.nextPrompt) newChats.push({ type: "prompt", text: data.nextPrompt });
      setChatMessages((prev) => {
        const updated = [...prev, ...newChats];
        setTimeout(() => {
          setChatMessages((cur) => cur.map((m, i) =>
            m.type === "turn" && i >= prev.length && i < prev.length + data.turns.length
              ? { ...m, showInner: true } : m
          ));
        }, 1000);
        return updated;
      });
      setRawMessages(data.rawMessages);
      setScores(data.scores);
      setLastSpeakers(data.turns.map((t: Turn) => t.speaker));
      setWaitingForUser(data.userTurn);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeId, rawMessages, scores, characterSettings, practiceMode, secondsLeft]);

  const handleStart = () => {
    if (!practiceMode) return;
    if (practiceMode === "time") setSecondsLeft(theme.duration * 60);
    setStarted(true);
    setPhase("started");
    callAPI();
  };

  const handleSend = () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    callAPI(msg);
  };

  const categoryColor: Record<string, string> = {
    医療: C.orange, 倫理: C.gold, 政策: "#8B5CF6", 社会: "#0EA5E9",
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, fontFamily: "'Inter', 'Noto Sans JP', sans-serif", color: C.text }}>
      <style>{`
        @keyframes fadeInUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes bounceD { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-4px)} }
        .fade-in { animation: fadeInUp 0.3s ease forwards; }
        textarea:focus { outline: none !important; border-color: ${C.orange} !important; box-shadow: 0 0 0 2px rgba(245,130,32,0.15) !important; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
      `}</style>

      {/* Header */}
      <div style={{ background: C.bg, borderBottom: `1px solid ${C.border}`, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, zIndex: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
        <button onClick={() => router.push("/")} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.muted, fontSize: 16, flexShrink: 0 }}>←</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontWeight: 700, color: C.text, fontSize: 14, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{theme.title}</h1>
          <p style={{ fontSize: 11, color: C.muted, margin: 0 }}>{theme.category} · GD</p>
        </div>
        {started && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* 残り時間（時間制のみ） */}
            {practiceMode === "time" && (
              <TimerDisplay secondsLeft={secondsLeft} totalSeconds={theme.duration * 60} />
            )}
            {/* スコアボタン */}
            <button onClick={() => setScoreModalOpen(true)}
              style={{ width: 72, height: 72, borderRadius: "50%", background: gradeColor, border: "none", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 4px 14px rgba(0,0,0,0.15)", transition: "transform 0.15s", flexShrink: 0 }}
              onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.05)")}
              onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}>
              <span style={{ fontSize: 22, fontWeight: 900, lineHeight: 1 }}>{totalScore}</span>
              <span style={{ fontSize: 10, opacity: 0.9, lineHeight: 1.4 }}>総合スコア</span>
            </button>
            {/* PC: パネル折りたたみ */}
            <button onClick={() => setScorePanelOpen((v) => !v)}
              style={{ display: "none", width: 32, height: 32, borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.muted, fontSize: 12 }}
              className="pc-only">
              {scorePanelOpen ? "▶" : "◀"}
            </button>
          </div>
        )}
      </div>

      {/* モード選択 */}
{/* モード選択 */}
      {phase === "mode" && (
        <div style={{ flex: 1, overflowY: "auto", background: C.bgGray }}>
          <div style={{ maxWidth: 560, margin: "0 auto", padding: "24px 16px" }}>

            {/* テーマ情報カード */}
            <div style={{ background: C.bg, borderRadius: 14, padding: "20px", border: `1.5px solid ${C.border}`, marginBottom: 20, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <div style={{ width: 4, borderRadius: 2, background: C.orange, alignSelf: "stretch", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 900, color: C.text, margin: "0 0 6px" }}>{theme.title}</h2>
                  <p style={{ fontSize: 13, color: C.muted, margin: "0 0 12px", lineHeight: 1.6 }}>{theme.description}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {theme.points.map((p, i) => (
                      <span key={i} style={{ fontSize: 11, background: C.bgOrange, color: C.orange, padding: "3px 10px", borderRadius: 20, border: "1px solid #FDDBB4", fontWeight: 700 }}>{p}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* モード選択 */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>練習モードを選ぶ</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[
                  { mode: "time" as PracticeMode, icon: "⏱", label: "時間制", desc: `本番と同じ${theme.duration}分間で練習`, badge: `${theme.duration}分間`, badgeColor: C.orange, badgeBg: C.bgOrange, badgeBorder: "#FDDBB4" },
                  { mode: "turns" as PracticeMode, icon: "💬", label: "往復制", desc: `じっくり考えながら約${theme.turns}往復`, badge: `${theme.turns}往復`, badgeColor: C.gold, badgeBg: "#FAF7F0", badgeBorder: "#E8D9B8" },
                ].map(({ mode, icon, label, desc, badge, badgeColor, badgeBg, badgeBorder }) => {
                  const selected = practiceMode === mode;
                  return (
                    <div key={mode} onClick={() => setPracticeMode(mode)}
                      style={{ background: selected ? C.bgOrange : C.bg, border: `2px solid ${selected ? C.orange : C.border}`, borderRadius: 12, padding: "20px 16px", cursor: "pointer", textAlign: "center", transition: "all 0.15s", boxShadow: selected ? `0 0 0 1px ${C.orange}` : "none" }}>
                      <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: selected ? C.orange : C.text, marginBottom: 6 }}>{label}</div>
                      <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.6, marginBottom: 10 }}>{desc}</div>
                      <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: badgeBg, color: badgeColor, border: `1px solid ${badgeBorder}`, fontWeight: 700 }}>{badge}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* キャラ設定 */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>参加者設定</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {characters.map((c) => {
                  const s = getSettings(c.id);
                  const cm = colorMap[c.color];
                  const st = stanceStyle[s.stance];
                  return (
                    <button key={c.id} onClick={() => setModalCharacter(c)}
                      style={{ background: C.bg, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: "14px", textAlign: "left", cursor: "pointer", transition: "all 0.15s", display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 40, height: 40, borderRadius: "50%", background: cm.icon, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#fff", flexShrink: 0 }}>{c.emoji}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 4 }}>{c.name}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                          <span style={{ fontSize: 10, padding: "1px 7px", borderRadius: 20, background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontWeight: 700 }}>{s.stance}</span>
                        </div>
                        <div style={{ display: "flex", gap: 1, marginBottom: 3 }}>
                          {[1,2,3,4,5].map((v) => <span key={v} style={{ fontSize: 11, color: v <= s.smartness ? "#F59E0B" : C.border }}>★</span>)}
                        </div>
                        <div style={{ fontSize: 10, color: C.light, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.quirks?.join("・") || "癖なし"}</div>
                      </div>
                      <span style={{ fontSize: 11, color: C.orange, flexShrink: 0 }}>設定→</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* スタートボタン */}
            <button onClick={handleStart} disabled={!practiceMode}
              style={{ width: "100%", padding: "16px", background: practiceMode ? C.orange : C.border, border: "none", borderRadius: 12, color: practiceMode ? "#fff" : C.light, fontSize: 16, fontWeight: 700, cursor: practiceMode ? "pointer" : "not-allowed", boxShadow: practiceMode ? `0 4px 14px rgba(245,130,32,0.4)` : "none", transition: "all 0.2s", letterSpacing: 0.5 }}>
              🗣️ GDスタート！
            </button>
          </div>
        </div>
      )}

      {/* GD本番 */}
      {phase === "started" && (
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          {/* チャット */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 0" }}>
              {chatMessages.map((msg, i) => {
                if (msg.type === "user") {
                  return (
                    <div key={i} className="fade-in">
                      <div style={{ display: "flex", justifyContent: "flex-end", padding: "0 16px", marginBottom: 4 }}>
                        <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
                          <div style={{ background: C.orange, color: "#fff", padding: "10px 14px", borderRadius: "16px 16px 4px 16px", maxWidth: 280, fontSize: 13, lineHeight: 1.6, wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                            {msg.content}
                          </div>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.bgOrange, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>🙋</div>
                        </div>
                      </div>
                      {msg.feedback && (msg.feedback.good || msg.feedback.improve) && <FeedbackCard feedback={msg.feedback} />}
                    </div>
                  );
                }
                if (msg.type === "prompt") {
                  return (
                    <div key={i} className="fade-in" style={{ padding: "4px 16px" }}>
                      <div style={{ background: C.orange, color: "#fff", fontSize: 12, padding: "8px 16px", borderRadius: 10, textAlign: "center", fontWeight: 700 }}>
                        💬 {msg.text}
                      </div>
                    </div>
                  );
                }
                const { turn, showInner } = msg;
                const cm = colorMap[turn.color] ?? colorMap.blue;
                const st = stanceStyle[turn.stance] ?? stanceStyle["中立"];
                return (
                  <div key={i} className="fade-in" style={{ padding: "0 16px 4px" }}>
                    <div style={{ background: cm.bubble, border: `1px solid ${cm.border}`, borderRadius: 16, padding: 12, maxWidth: 300 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                        <div style={{ width: 30, height: 30, borderRadius: "50%", background: cm.icon, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#fff", flexShrink: 0 }}>{turn.emoji}</div>
                        <span style={{ fontWeight: 700, fontSize: 13, color: C.text }}>{turn.speaker}</span>
                        <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 20, background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontWeight: 700 }}>{turn.stance}</span>
                      </div>
                      <p style={{ fontSize: 13, color: C.text, lineHeight: 1.6, margin: 0, wordBreak: "break-word" }}>{turn.message}</p>
                    </div>
                    {showInner && turn.innerVoice && (
                      <div className="fade-in" style={{ marginTop: 4, marginLeft: 12, display: "flex", alignItems: "flex-start", gap: 6 }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, marginTop: 6 }}>
                          <div style={{ width: 4, height: 4, borderRadius: "50%", background: C.border }} />
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.light }} />
                        </div>
                        <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "16px 16px 16px 4px", padding: "6px 10px", maxWidth: 240, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                          <p style={{ fontSize: 11, color: C.light, fontStyle: "italic", lineHeight: 1.5, margin: 0 }}>{turn.innerVoice}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div style={{ padding: "4px 16px", display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ background: C.bgGray, border: `1px solid ${C.border}`, borderRadius: 16, padding: "10px 16px", display: "flex", gap: 4 }}>
                    {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: C.orange, animation: `bounceD 1.2s ${i * 0.2}s infinite` }} />)}
                  </div>
                  <span style={{ fontSize: 11, color: C.muted }}>議論中...</span>
                </div>
              )}
              <div ref={bottomRef} style={{ height: 8 }} />
            </div>

            {/* 入力欄 */}
            <div style={{ background: C.bg, borderTop: `1px solid ${C.border}`, padding: 12 }}>
              {!waitingForUser && !loading && (
                <p style={{ fontSize: 11, color: C.light, textAlign: "center", marginBottom: 8, margin: "0 0 8px" }}>他の参加者が話しています...</p>
              )}
              <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder={waitingForUser ? "あなたの意見を入力... (Shift+Enterで改行)" : "他の人が話しています"}
                  rows={1}
                  disabled={loading || !waitingForUser}
                  style={{ flex: 1, borderRadius: 16, padding: "10px 14px", fontSize: 13, border: `1px solid ${waitingForUser ? C.orange : C.border}`, background: waitingForUser ? C.bg : C.bgGray, color: waitingForUser ? C.text : C.light, cursor: waitingForUser ? "text" : "not-allowed", resize: "none", overflow: "hidden", fontFamily: "inherit", lineHeight: 1.5, transition: "border-color 0.2s" }}
                />
                <button onClick={handleSend} disabled={loading || !input.trim() || !waitingForUser}
                  style={{ width: 40, height: 40, borderRadius: "50%", background: loading || !input.trim() || !waitingForUser ? C.border : C.orange, border: "none", color: loading || !input.trim() || !waitingForUser ? C.light : "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: loading || !input.trim() || !waitingForUser ? "not-allowed" : "pointer", fontSize: 18, flexShrink: 0, transition: "background 0.2s" }}>↑</button>
              </div>
            </div>
          </div>

          {/* PC用右パネル */}
          {scorePanelOpen && (
            <div style={{ width: 220, background: C.bg, borderLeft: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflowY: "auto", flexShrink: 0 }}>
              <div style={{ padding: 16, borderBottom: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 12 }}>スコア</div>
                <div style={{ background: C.bgOrange, borderRadius: 16, padding: 12, textAlign: "center", border: `1px solid ${C.border}`, marginBottom: 12 }}>
                  <div style={{ fontSize: 36, fontWeight: 900, color: gradeColor, lineHeight: 1 }}>{totalScore}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: gradeColor, marginTop: 2 }}>{gradeLabel}</div>
                </div>
                {scoreConfig.map(({ key, label, icon, color }) => (
                  <ScoreBar key={key} label={label} icon={icon} value={scores[key]} color={color} />
                ))}
              </div>

              {latestFeedback && (latestFeedback.good || latestFeedback.improve) && (
                <div style={{ padding: 16, borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>最新フィードバック</div>
                  {latestFeedback.good && (
                    <div style={{ padding: 8, background: "#F0FDF4", borderRadius: 8, border: "1px solid #BBF7D0", marginBottom: 6 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: "#15803D", marginBottom: 2 }}>✅ 良かった点</div>
                      <p style={{ fontSize: 11, color: C.sub, lineHeight: 1.5, margin: 0 }}>{latestFeedback.good}</p>
                    </div>
                  )}
                  {latestFeedback.improve && (
                    <div style={{ padding: 8, background: C.bgOrange, borderRadius: 8, border: `1px solid ${C.border}`, marginBottom: 6 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: C.orange, marginBottom: 2 }}>💡 改善ポイント</div>
                      <p style={{ fontSize: 11, color: C.sub, lineHeight: 1.5, margin: 0 }}>{latestFeedback.improve}</p>
                    </div>
                  )}
                  {latestFeedback.tip && (
                    <div style={{ padding: 8, background: "#FAFAF5", borderRadius: 8, border: `1px solid ${C.border}` }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: C.gold, marginBottom: 2 }}>🎯 次のヒント</div>
                      <p style={{ fontSize: 11, color: C.sub, lineHeight: 1.5, margin: 0 }}>{latestFeedback.tip}</p>
                    </div>
                  )}
                </div>
              )}

              <div style={{ padding: 16 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>参加者</div>
                {characters.map((c) => {
                  const s = getSettings(c.id);
                  const cm = colorMap[c.color];
                  const st = stanceStyle[s.stance];
                  return (
                    <button key={c.id} onClick={() => setModalCharacter(c)}
                      style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, width: "100%", padding: 8, borderRadius: 10, border: `1px solid ${C.border}`, background: C.bg, cursor: "pointer", transition: "background 0.15s" }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: cm.icon, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#fff", flexShrink: 0 }}>{c.emoji}</div>
                      <span style={{ fontSize: 12, color: C.text, flex: 1, textAlign: "left" }}>{c.name}</span>
                      <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 20, background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontWeight: 700 }}>{s.stance}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* スマホ用スコアモーダル */}
      {scoreModalOpen && (
        <ScoreModal
          scores={scores} totalScore={totalScore} latestFeedback={latestFeedback}
          characterSettings={characterSettings}
          onClose={() => setScoreModalOpen(false)}
          onOpenCharacter={(c) => setModalCharacter(c)}
        />
      )}

      {/* キャラ設定モーダル */}
      {modalCharacter && (
        <CharacterModal
          character={modalCharacter}
          settings={getSettings(modalCharacter.id)}
          onSave={(s) => setCharacterSettings((prev) => prev.map((p) => p.characterId === s.characterId ? s : p))}
          onClose={() => setModalCharacter(null)}
        />
      )}
    </div>
  );
}