export type Character = {
  id: string;
  name: string;
  personality: string;
  emoji: string;
  color: string;
};

export type CharacterSettings = {
  characterId: string;
  smartness: number;
  stance: "賛成" | "反対" | "中立";
  quirks: string[];  // ← quirkを配列に変更
};

export type Theme = {
  id: string;
  title: string;
  category: "医療" | "社会" | "倫理" | "政策";
  description: string;
  points: string[];
};

export type Message = {
  id: string;
  characterId: string;
  content: string;
  timestamp: Date;
};