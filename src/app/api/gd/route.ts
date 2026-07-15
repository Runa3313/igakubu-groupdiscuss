import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { characters } from "@/data/characters";
import { themes } from "@/data/themes";
import { CharacterSettings } from "@/types";

const client = new Anthropic();

export async function POST(req: NextRequest) {
  const { themeId, messages, userMessage, scores, characterSettings, mode, secondsLeft } = await req.json();

  const theme = themes.find((t) => t.id === themeId);
  if (!theme) return NextResponse.json({ error: "Theme not found" }, { status: 400 });

  const settings: CharacterSettings[] = characterSettings ?? [];

  const characterList = characters.map((c) => {
    const s = settings.find((s) => s.characterId === c.id);
    const smartStr = s ? `賢さ${"★".repeat(s.smartness)}${"☆".repeat(5 - s.smartness)}` : "";
    const stanceStr = s ? `スタンス:${s.stance}` : "";
    const quirksStr = s?.quirks?.length ? `癖:${s.quirks.join("・")}` : "";
    return `・${c.name}（${c.emoji}）: ${c.personality} ${smartStr} ${stanceStr} ${quirksStr}`;
  }).join("\n");

  const timeInfo = mode === "time"
    ? `残り時間: ${Math.floor((secondsLeft ?? 0) / 60)}分${(secondsLeft ?? 0) % 60}秒`
    : "";
  const nearEnd = mode === "time" && secondsLeft < 120;

  const systemPrompt = `あなたはグループディスカッション練習のシミュレーターです。

## 今日のテーマ
「${theme.title}」
${theme.description}

## 議論のポイント
${theme.points.map((p) => `・${p}`).join("\n")}

## 参加キャラクター
${characterList}

## 返答フォーマット（必ずこの形式で）

TURN_1_SPEAKER: [キャラクター名]
TURN_1_MESSAGE: [発言（2〜3文）]
TURN_1_INNER_VOICE: [心の本音（1文、タメ口）]

TURN_2_SPEAKER: [キャラクター名 or NONE]
TURN_2_MESSAGE: [発言 or NONE]
TURN_2_INNER_VOICE: [心の本音 or NONE]

TURN_3_SPEAKER: [キャラクター名 or NONE]
TURN_3_MESSAGE: [発言 or NONE]
TURN_3_INNER_VOICE: [心の本音 or NONE]

USER_TURN: [YES or NO]
NEXT_PROMPT: [ユーザーへの問いかけ or NONE]

SCORE_LISTENING: [0-100]
SCORE_LOGIC: [0-100]
SCORE_EMPATHY: [0-100]
SCORE_REDIRECT: [0-100]
SCORE_TIMING: [0-100]
SCORE_SPECIFICITY: [0-100]

FEEDBACK_GOOD: [良かった点 or NONE]
FEEDBACK_IMPROVE: [改善提案 or NONE]
FEEDBACK_TIP: [次へのヒント or NONE]

## USER_TURNの判断基準
- YES: 議論が一段落、重要な論点が出た（2〜3ターンに1回）
- NO: キャラ同士の議論が盛り上がっている
- ${nearEnd ? "残り時間が少ないため必ずYESにして、まとめを促す問いかけをする" : ""}

## スコアリング
現在: 傾聴${scores?.listening ?? 50} 論理${scores?.logic ?? 50} 包容力${scores?.empathy ?? 50} 軌道修正${scores?.redirect ?? 50} タイミング${scores?.timing ?? 50} 具体性${scores?.specificity ?? 50}
${timeInfo}

ユーザー発言がある場合のみ±5〜15点で増減。発言がない場合は現在値をそのまま返す。

## ルール
- 最初は田中くんから1人で発言しUSER_TURN: YES
- 同じキャラを連続TURNに使わない
- キャラのスタンス・癖・賢さを忠実に反映
- 日本語で返答`;

  const formattedMessages = messages.map((m: { role: string; content: string }) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  if (userMessage) {
    formattedMessages.push({ role: "user", content: userMessage });
  }

  const response = await client.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 1800,
    system: systemPrompt,
    messages:
      formattedMessages.length > 0
        ? formattedMessages
        : [{ role: "user", content: "GDを始めてください。田中くんから発言してください。" }],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";

  const get = (key: string) => {
    const m = text.match(new RegExp(`${key}:\\s*(.+)`));
    return m?.[1]?.trim() ?? "";
  };

  const turns = [1, 2, 3].map((n) => {
    const speaker = get(`TURN_${n}_SPEAKER`);
    const message = get(`TURN_${n}_MESSAGE`);
    const innerVoice = get(`TURN_${n}_INNER_VOICE`);
    if (!speaker || speaker === "NONE" || !message || message === "NONE") return null;
    const character = characters.find((c) => c.name === speaker);
    const s = settings.find((s) => s.characterId === character?.id);
    return {
      speaker,
      characterId: character?.id ?? "serious",
      emoji: character?.emoji ?? "🎓",
      color: character?.color ?? "blue",
      stance: s?.stance ?? "中立",
      message,
      innerVoice: innerVoice === "NONE" ? "" : innerVoice,
    };
  }).filter(Boolean);

  const userTurn = get("USER_TURN") === "YES";
  const feedbackGood    = get("FEEDBACK_GOOD")    === "NONE" ? "" : get("FEEDBACK_GOOD");
  const feedbackImprove = get("FEEDBACK_IMPROVE") === "NONE" ? "" : get("FEEDBACK_IMPROVE");
  const feedbackTip     = get("FEEDBACK_TIP")     === "NONE" ? "" : get("FEEDBACK_TIP");

  return NextResponse.json({
    turns,
    userTurn,
    nextPrompt: userTurn ? get("NEXT_PROMPT") : "",
    scores: {
      listening:   Math.min(100, Math.max(0, parseInt(get("SCORE_LISTENING"))   || scores?.listening   || 50)),
      logic:       Math.min(100, Math.max(0, parseInt(get("SCORE_LOGIC"))       || scores?.logic       || 50)),
      empathy:     Math.min(100, Math.max(0, parseInt(get("SCORE_EMPATHY"))     || scores?.empathy     || 50)),
      redirect:    Math.min(100, Math.max(0, parseInt(get("SCORE_REDIRECT"))    || scores?.redirect    || 50)),
      timing:      Math.min(100, Math.max(0, parseInt(get("SCORE_TIMING"))      || scores?.timing      || 50)),
      specificity: Math.min(100, Math.max(0, parseInt(get("SCORE_SPECIFICITY")) || scores?.specificity || 50)),
    },
    feedback: { good: feedbackGood, improve: feedbackImprove, tip: feedbackTip },
    rawMessages: [...formattedMessages, { role: "assistant", content: text }],
  });
}