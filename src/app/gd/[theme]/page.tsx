"use client";

import { use, useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { themes } from "@/data/themes";
import { characters, defaultSettings } from "@/data/characters";
import { CharacterSettings } from "@/types";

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
  blue:   { bubble: "bg-blue-50 border-blue-200",       icon: "bg-blue-500",    border: "border-blue-400" },
  red:    { bubble: "bg-rose-50 border-rose-200",       icon: "bg-rose-500",    border: "border-rose-400" },
  green:  { bubble: "bg-emerald-50 border-emerald-200", icon: "bg-emerald-500", border: "border-emerald-400" },
  yellow: { bubble: "bg-amber-50 border-amber-200",     icon: "bg-amber-400",   border: "border-amber-400" },
};

const stanceStyle: Record<string, string> = {
  賛成: "bg-emerald-100 text-emerald-700 border-emerald-200",
  反対: "bg-rose-100 text-rose-700 border-rose-200",
  中立: "bg-gray-100 text-gray-600 border-gray-200",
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
  { key: "listening"   as const, label: "傾聴力",     icon: "👂", color: "bg-blue-500",    track: "bg-blue-100" },
  { key: "logic"       as const, label: "論理性",     icon: "🧠", color: "bg-violet-500",  track: "bg-violet-100" },
  { key: "empathy"     as const, label: "包容力",     icon: "🤝", color: "bg-emerald-500", track: "bg-emerald-100" },
  { key: "redirect"    as const, label: "軌道修正",   icon: "🧭", color: "bg-orange-500",  track: "bg-orange-100" },
  { key: "timing"      as const, label: "タイミング", icon: "⏱", color: "bg-sky-500",     track: "bg-sky-100" },
  { key: "specificity" as const, label: "具体性",     icon: "📌", color: "bg-pink-500",    track: "bg-pink-100" },
];

function ScoreBar({ label, icon, value, color, track }: { label: string; icon: string; value: number; color: string; track: string }) {
  const grade = value >= 80 ? "text-emerald-600" : value >= 60 ? "text-blue-600" : value >= 40 ? "text-amber-600" : "text-rose-600";
  return (
    <div className="mb-2.5">
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-gray-500 flex items-center gap-1">{icon} {label}</span>
        <span className={`text-xs font-bold ${grade}`}>{value}</span>
      </div>
      <div className={`h-1.5 rounded-full ${track}`}>
        <div className={`h-full rounded-full transition-all duration-700 ease-out ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function FeedbackCard({ feedback }: { feedback: Feedback }) {
  if (!feedback.good && !feedback.improve) return null;
  return (
    <div className="mx-4 my-2 rounded-xl border border-gray-100 bg-white overflow-hidden animate-fade-in-up shadow-sm">
      {feedback.good && (
        <div className="flex gap-2 px-3 py-2.5 border-b border-gray-100">
          <span className="text-base">✅</span>
          <div>
            <div className="text-xs font-semibold text-emerald-700 mb-0.5">良かった点</div>
            <p className="text-xs text-gray-700 leading-relaxed">{feedback.good}</p>
          </div>
        </div>
      )}
      {feedback.improve && (
        <div className="flex gap-2 px-3 py-2.5 border-b border-gray-100">
          <span className="text-base">💡</span>
          <div>
            <div className="text-xs font-semibold text-blue-700 mb-0.5">こうするともっとgood</div>
            <p className="text-xs text-gray-700 leading-relaxed">{feedback.improve}</p>
          </div>
        </div>
      )}
      {feedback.tip && (
        <div className="flex gap-2 px-3 py-2.5">
          <span className="text-base">🎯</span>
          <div>
            <div className="text-xs font-semibold text-violet-700 mb-0.5">次の発言へのヒント</div>
            <p className="text-xs text-gray-700 leading-relaxed">{feedback.tip}</p>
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

  const toggleQuirk = (q: string) => {
    setLocal((prev) => ({
      ...prev,
      quirks: prev.quirks.includes(q) ? prev.quirks.filter((x) => x !== q) : [...prev.quirks, q],
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-80 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl text-white ${colorMap[character.color].icon}`}>{character.emoji}</div>
          <div>
            <div className="font-semibold text-gray-900">{character.name}</div>
            <div className="text-xs text-gray-400 leading-relaxed">{character.personality}</div>
          </div>
        </div>
        <div className="mb-4">
          <label className="text-xs font-semibold text-gray-500 block mb-2">賢さレベル</label>
          <div className="flex gap-2">
            {[1,2,3,4,5].map((v) => (
              <button key={v} onClick={() => setLocal({ ...local, smartness: v })}
                className={`flex-1 py-1.5 rounded-lg text-sm transition-all ${local.smartness >= v ? "bg-amber-400 text-white font-bold" : "bg-gray-100 text-gray-300"}`}>★</button>
            ))}
          </div>
        </div>
        <div className="mb-4">
          <label className="text-xs font-semibold text-gray-500 block mb-2">スタンス</label>
          <div className="flex gap-2">
            {(["賛成","中立","反対"] as const).map((s) => (
              <button key={s} onClick={() => setLocal({ ...local, stance: s })}
                className={`flex-1 py-1.5 rounded-lg text-sm font-medium border transition-all ${local.stance === s ? stanceStyle[s] : "bg-gray-50 text-gray-400 border-gray-200"}`}>{s}</button>
            ))}
          </div>
        </div>
        <div className="mb-5">
          <label className="text-xs font-semibold text-gray-500 block mb-1">
            癖 <span className="text-gray-400 font-normal">（複数選択OK）</span>
          </label>
          {local.quirks.length > 0 && (
            <div className="text-xs text-blue-500 mb-2">{local.quirks.length}個選択中</div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {quirkOptions.map((q) => {
              const selected = local.quirks.includes(q);
              return (
                <button key={q} onClick={() => toggleQuirk(q)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-all ${selected ? "bg-blue-50 text-blue-700 border-blue-300 font-medium" : "bg-gray-50 text-gray-500 border-gray-200"}`}>
                  {selected ? "✓ " : ""}{q}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">キャンセル</button>
          <button onClick={() => { onSave(local); onClose(); }} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700">保存</button>
        </div>
      </div>
    </div>
  );
}

// スマホ用スコアモーダル
function ScoreModal({
  scores, totalScore, gradeLabel, gradeColor, latestFeedback, characterSettings, onClose, onOpenCharacter,
}: {
  scores: Scores;
  totalScore: number;
  gradeLabel: string;
  gradeColor: string;
  latestFeedback: Feedback | null;
  characterSettings: CharacterSettings[];
  onClose: () => void;
  onOpenCharacter: (c: (typeof characters)[0]) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 z-40 flex items-end justify-center" onClick={onClose}>
      <div className="bg-white rounded-t-3xl w-full max-h-[80vh] overflow-y-auto pb-8" onClick={(e) => e.stopPropagation()}>
        {/* ハンドル */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        <div className="px-5 pb-2">
          {/* 総合スコア */}
          <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100 mb-4">
            <div className={`text-5xl font-bold leading-none mb-1 ${gradeColor}`}>{totalScore}</div>
            <div className={`text-xs font-semibold px-3 py-1 rounded-full inline-block ${
              totalScore >= 80 ? "bg-emerald-100 text-emerald-700" :
              totalScore >= 65 ? "bg-blue-100 text-blue-700" :
              totalScore >= 50 ? "bg-amber-100 text-amber-700" :
              "bg-rose-100 text-rose-700"
            }`}>{gradeLabel}</div>
          </div>

          {/* スコアバー */}
          <div className="mb-4">
            {scoreConfig.map(({ key, label, icon, color, track }) => (
              <ScoreBar key={key} label={label} icon={icon} value={scores[key]} color={color} track={track} />
            ))}
          </div>

          {/* フィードバック */}
          {latestFeedback && (latestFeedback.good || latestFeedback.improve) && (
            <div className="mb-4">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">最新フィードバック</div>
              {latestFeedback.good && (
                <div className="mb-2 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                  <div className="text-xs font-semibold text-emerald-700 mb-0.5">✅ 良かった点</div>
                  <p className="text-xs text-gray-600 leading-relaxed">{latestFeedback.good}</p>
                </div>
              )}
              {latestFeedback.improve && (
                <div className="mb-2 p-3 bg-blue-50 rounded-xl border border-blue-100">
                  <div className="text-xs font-semibold text-blue-700 mb-0.5">💡 改善ポイント</div>
                  <p className="text-xs text-gray-600 leading-relaxed">{latestFeedback.improve}</p>
                </div>
              )}
              {latestFeedback.tip && (
                <div className="p-3 bg-violet-50 rounded-xl border border-violet-100">
                  <div className="text-xs font-semibold text-violet-700 mb-0.5">🎯 次のヒント</div>
                  <p className="text-xs text-gray-600 leading-relaxed">{latestFeedback.tip}</p>
                </div>
              )}
            </div>
          )}

          {/* 参加者 */}
          <div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">参加者（タップで設定）</div>
            <div className="grid grid-cols-2 gap-2">
              {characters.map((c) => {
                const s = characterSettings.find((s) => s.characterId === c.id) ?? defaultSettings.find((s) => s.characterId === c.id)!;
                return (
                  <button key={c.id} onClick={() => { onOpenCharacter(c); onClose(); }}
                    className="flex items-center gap-2 p-2 bg-gray-50 rounded-xl border border-gray-100">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base text-white flex-shrink-0 ${colorMap[c.color].icon}`}>{c.emoji}</div>
                    <div className="text-left min-w-0">
                      <div className="text-xs font-semibold text-gray-700 truncate">{c.name}</div>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium ${stanceStyle[s.stance]}`}>{s.stance}</span>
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

  if (!theme) return <div className="p-8 text-center">テーマが見つかりません</div>;

  const totalScore = Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / Object.values(scores).length);
  const gradeLabel = totalScore >= 80 ? "優秀" : totalScore >= 65 ? "良好" : totalScore >= 50 ? "普通" : "要練習";
  const gradeColor = totalScore >= 80 ? "text-emerald-600" : totalScore >= 65 ? "text-blue-600" : totalScore >= 50 ? "text-amber-600" : "text-rose-600";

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
        body: JSON.stringify({ themeId, messages: rawMessages, userMessage, scores, characterSettings }),
      });
      const data = await res.json();

      const newChats: ChatMessage[] = [];

      if (userMessage) {
        newChats.push({ type: "user", content: userMessage, feedback: data.feedback });
        if (data.feedback?.good || data.feedback?.improve) {
          setLatestFeedback(data.feedback);
        }
      }

      for (const turn of data.turns) {
        const correctedTurn: Turn = {
          ...turn,
          stance: getStanceForCharacter(turn.characterId),
        };
        newChats.push({ type: "turn", turn: correctedTurn, showInner: false });
      }

      if (data.userTurn && data.nextPrompt) {
        newChats.push({ type: "prompt", text: data.nextPrompt });
      }

      setChatMessages((prev) => {
        const updated = [...prev, ...newChats];
        setTimeout(() => {
          setChatMessages((cur) =>
            cur.map((m, i) =>
              m.type === "turn" && i >= prev.length && i < prev.length + data.turns.length
                ? { ...m, showInner: true }
                : m
            )
          );
        }, 1000);
        return updated;
      });

      setRawMessages(data.rawMessages);
      setScores(data.scores);
      setLastSpeakers(data.turns.map((t: Turn) => t.speaker));
      setWaitingForUser(data.userTurn);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeId, rawMessages, scores, characterSettings]);

  const handleStart = () => { setStarted(true); callAPI(); };
  const handleSend = () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    callAPI(msg);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 z-10 shadow-sm">
        <button onClick={() => router.push("/")} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-400 flex-shrink-0">
          ←
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-gray-900 text-sm truncate">{theme.title}</h1>
          <p className="text-xs text-gray-400">{theme.category} · GD</p>
        </div>
        {started && (
          <div className="flex items-center gap-2">
            {/* スマホ: 丸いスコアボタン */}
            <button
              onClick={() => setScoreModalOpen(true)}
              className={`md:hidden w-11 h-11 rounded-full flex flex-col items-center justify-center shadow-md transition-all active:scale-95 ${
                totalScore >= 80 ? "bg-emerald-500" :
                totalScore >= 65 ? "bg-blue-500" :
                totalScore >= 50 ? "bg-amber-500" :
                "bg-rose-500"
              }`}
            >
              <span className="text-white text-sm font-bold leading-none">{totalScore}</span>
              <span className="text-white text-xs opacity-80 leading-none">pt</span>
            </button>

            {/* PC: スコア表示＋折りたたみボタン */}
            <div className="hidden md:flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-gray-50 rounded-xl px-3 py-1.5">
                <span className={`text-lg font-bold leading-none ${gradeColor}`}>{totalScore}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  totalScore >= 80 ? "bg-emerald-100 text-emerald-700" :
                  totalScore >= 65 ? "bg-blue-100 text-blue-700" :
                  totalScore >= 50 ? "bg-amber-100 text-amber-700" :
                  "bg-rose-100 text-rose-700"
                }`}>{gradeLabel}</span>
              </div>
              <button
                onClick={() => setScorePanelOpen((v) => !v)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-400 text-sm"
              >
                {scorePanelOpen ? "▶" : "◀"}
              </button>
            </div>
          </div>
        )}
      </div>

      {!started ? (
        <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
          <div className="text-center max-w-lg w-full">
            <div className="text-5xl mb-4">🗣️</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{theme.title}</h2>
            <p className="text-gray-500 text-sm mb-4">{theme.description}</p>
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {theme.points.map((p, i) => (
                <span key={i} className="text-xs bg-white border border-gray-200 text-gray-600 px-3 py-1 rounded-full">{p}</span>
              ))}
            </div>
            <p className="text-xs text-gray-400 mb-3">参加者をタップしてカスタマイズできます</p>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {characters.map((c) => {
                const s = getSettings(c.id);
                return (
                  <button key={c.id} onClick={() => setModalCharacter(c)}
                    className="bg-white border border-gray-200 rounded-2xl p-4 text-left hover:border-gray-300 hover:shadow-md transition-all group">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl text-white ${colorMap[c.color].icon}`}>{c.emoji}</div>
                      <div>
                        <div className="text-sm font-semibold text-gray-900">{c.name}</div>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${stanceStyle[s.stance]}`}>{s.stance}</span>
                      </div>
                    </div>
                    <div className="flex gap-0.5 mb-2">
                      {[1,2,3,4,5].map((v) => (
                        <span key={v} className={`text-sm ${v <= s.smartness ? "text-amber-400" : "text-gray-200"}`}>★</span>
                      ))}
                    </div>
                    <div className="text-xs text-gray-400 truncate">{s.quirks?.join("・") || "癖なし"}</div>
                    <div className="text-xs text-blue-400 mt-2 group-hover:text-blue-600">設定を変える →</div>
                  </button>
                );
              })}
            </div>
            <button onClick={handleStart}
              className="bg-blue-600 text-white px-10 py-3.5 rounded-full font-semibold text-base hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-200">
              GDスタート！
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {/* チャット */}
          <div className="flex-1 flex flex-col overflow-hidden min-w-0">
            <div className="flex-1 overflow-y-auto py-4 space-y-1">
              {chatMessages.map((msg, i) => {
                if (msg.type === "user") {
                  return (
                    <div key={i} className="animate-fade-in-up">
                      <div className="flex justify-end px-4 mb-1">
                        <div className="flex items-end gap-2">
                          <div className="bg-blue-600 text-white px-4 py-2.5 rounded-2xl rounded-br-sm max-w-xs text-sm leading-relaxed shadow-sm break-words whitespace-pre-wrap">
                            {msg.content}
                          </div>
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-base flex-shrink-0">🙋</div>
                        </div>
                      </div>
                      {msg.feedback && (msg.feedback.good || msg.feedback.improve) && (
                        <FeedbackCard feedback={msg.feedback} />
                      )}
                    </div>
                  );
                }
                if (msg.type === "prompt") {
                  return (
                    <div key={i} className="px-4 animate-fade-in-up">
                      <div className="bg-blue-600 text-white text-xs px-4 py-2.5 rounded-xl text-center font-medium">
                        💬 {msg.text}
                      </div>
                    </div>
                  );
                }
                const { turn, showInner } = msg;
                const cm = colorMap[turn.color] ?? colorMap.blue;
                return (
                  <div key={i} className="px-4 animate-fade-in-up">
                    <div className={`border rounded-2xl p-3 max-w-xs ${cm.bubble}`}>
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-lg text-white flex-shrink-0 ${cm.icon}`}>{turn.emoji}</div>
                        <span className="font-semibold text-sm text-gray-800">{turn.speaker}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${stanceStyle[turn.stance] ?? stanceStyle["中立"]}`}>{turn.stance}</span>
                      </div>
                      <p className="text-sm text-gray-800 leading-relaxed break-words">{turn.message}</p>
                    </div>
                    {showInner && turn.innerVoice && (
                      <div className="mt-1 ml-3 flex items-start gap-1.5 animate-fade-in-up">
                        <div className="flex flex-col items-center gap-0.5 mt-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-gray-200" />
                          <div className="w-2 h-2 rounded-full bg-gray-300" />
                        </div>
                        <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-3 py-2 max-w-xs shadow-sm">
                          <p className="text-xs text-gray-400 italic leading-relaxed">{turn.innerVoice}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="px-4 flex items-center gap-2">
                  <div className="flex gap-1 bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: "0s" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: "0.15s" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: "0.3s" }} />
                  </div>
                  <span className="text-xs text-gray-400">議論中...</span>
                </div>
              )}
              <div ref={bottomRef} className="h-2" />
            </div>

            {/* 入力欄 */}
            <div className="bg-white border-t border-gray-100 px-4 py-3">
              {!waitingForUser && !loading && (
                <p className="text-xs text-gray-400 text-center mb-2">他の参加者が話しています...</p>
              )}
              <div className="flex gap-2 items-end">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={waitingForUser ? "あなたの意見を入力... (Shift+Enterで改行)" : "他の人が話しています"}
                  rows={1}
                  className={`flex-1 rounded-2xl px-4 py-2.5 text-sm border transition-all focus:outline-none resize-none overflow-hidden
                    ${waitingForUser
                      ? "border-blue-200 focus:border-blue-400 bg-white"
                      : "border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed"}`}
                  disabled={loading || !waitingForUser}
                />
                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim() || !waitingForUser}
                  className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-40 transition-all active:scale-95 flex-shrink-0 mb-0.5">
                  ↑
                </button>
              </div>
            </div>
          </div>

          {/* PC用右パネル */}
          {scorePanelOpen && (
            <div className="hidden md:flex w-52 bg-white border-l border-gray-100 flex-col overflow-y-auto flex-shrink-0">
              <div className="p-4 border-b border-gray-100">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">スコア</div>
                <div className="bg-blue-50 rounded-2xl p-3 text-center border border-blue-100">
                  <div className={`text-4xl font-bold leading-none mb-1 ${gradeColor}`}>{totalScore}</div>
                  <div className={`text-xs font-semibold px-2 py-0.5 rounded-full inline-block ${
                    totalScore >= 80 ? "bg-emerald-100 text-emerald-700" :
                    totalScore >= 65 ? "bg-blue-100 text-blue-700" :
                    totalScore >= 50 ? "bg-amber-100 text-amber-700" :
                    "bg-rose-100 text-rose-700"
                  }`}>{gradeLabel}</div>
                </div>
              </div>
              <div className="p-4 border-b border-gray-100">
                {scoreConfig.map(({ key, label, icon, color, track }) => (
                  <ScoreBar key={key} label={label} icon={icon} value={scores[key]} color={color} track={track} />
                ))}
              </div>
              {latestFeedback && (latestFeedback.good || latestFeedback.improve) && (
                <div className="p-4 border-b border-gray-100">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">最新フィードバック</div>
                  {latestFeedback.good && (
                    <div className="mb-2 p-2 bg-emerald-50 rounded-xl border border-emerald-100">
                      <div className="text-xs font-semibold text-emerald-700 mb-0.5">✅ 良かった点</div>
                      <p className="text-xs text-gray-600 leading-relaxed">{latestFeedback.good}</p>
                    </div>
                  )}
                  {latestFeedback.improve && (
                    <div className="mb-2 p-2 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="text-xs font-semibold text-blue-700 mb-0.5">💡 改善ポイント</div>
                      <p className="text-xs text-gray-600 leading-relaxed">{latestFeedback.improve}</p>
                    </div>
                  )}
                  {latestFeedback.tip && (
                    <div className="p-2 bg-violet-50 rounded-xl border border-violet-100">
                      <div className="text-xs font-semibold text-violet-700 mb-0.5">🎯 次のヒント</div>
                      <p className="text-xs text-gray-600 leading-relaxed">{latestFeedback.tip}</p>
                    </div>
                  )}
                </div>
              )}
              <div className="p-4">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">参加者</div>
                {characters.map((c) => {
                  const s = getSettings(c.id);
                  return (
                    <button key={c.id} onClick={() => setModalCharacter(c)}
                      className="flex items-center gap-2 mb-2 w-full hover:bg-gray-50 rounded-xl p-2 transition-colors">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm text-white flex-shrink-0 ${colorMap[c.color].icon}`}>{c.emoji}</div>
                      <span className="text-xs text-gray-700 flex-1 text-left">{c.name}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium ${stanceStyle[s.stance]}`}>{s.stance}</span>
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
          scores={scores}
          totalScore={totalScore}
          gradeLabel={gradeLabel}
          gradeColor={gradeColor}
          latestFeedback={latestFeedback}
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