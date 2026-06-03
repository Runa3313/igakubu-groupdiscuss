import { Character, CharacterSettings } from "@/types";

export const characters: Character[] = [
  {
    id: "serious",
    name: "田中くん",
    personality: "真面目・データ重視・論理的に話す・少し堅い",
    emoji: "🎓",
    color: "blue",
  },
  {
    id: "assertive",
    name: "佐藤さん",
    personality: "積極的・自分の意見をはっきり言う・時々強引・リーダー気質",
    emoji: "💪",
    color: "red",
  },
  {
    id: "cautious",
    name: "鈴木さん",
    personality: "慎重・反論より質問が多い・バランス重視・まとめ役",
    emoji: "🤔",
    color: "green",
  },
  {
    id: "creative",
    name: "山田くん",
    personality: "発想が豊か・突飛なアイデアを出す・少し話が飛ぶ",
    emoji: "💡",
    color: "yellow",
  },
];

export const defaultSettings: CharacterSettings[] = [
  { characterId: "serious",   smartness: 4, stance: "中立", quirks: ["データや統計を引用しがち"] },
  { characterId: "assertive", smartness: 3, stance: "賛成", quirks: ["結論を先に言いすぎる"] },
  { characterId: "cautious",  smartness: 3, stance: "中立", quirks: ["「でも〜」から話し始めがち"] },
  { characterId: "creative",  smartness: 2, stance: "反対", quirks: ["話が突然飛ぶ"] },
];