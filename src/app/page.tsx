"use client";

import { themes } from "@/data/themes";
import { useRouter } from "next/navigation";

const categoryColors: Record<string, string> = {
  医療: "bg-blue-100 text-blue-800",
  倫理: "bg-purple-100 text-purple-800",
  政策: "bg-green-100 text-green-800",
  社会: "bg-orange-100 text-orange-800",
};

export default function Home() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            🏥 医学部GD練習
          </h1>
          <p className="text-gray-500">テーマを選んでグループディスカッションを始めよう</p>
        </div>

        <div className="grid gap-4">
          {themes.map((theme) => (
            <button
              key={theme.id}
              onClick={() => router.push(`/gd/${theme.id}`)}
              className="bg-white rounded-xl p-5 text-left shadow-sm border border-gray-200 hover:border-blue-400 hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${categoryColors[theme.category]}`}
                    >
                      {theme.category}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {theme.title}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">{theme.description}</p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {theme.points.map((point, i) => (
                      <span
                        key={i}
                        className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
                      >
                        {point}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-gray-300 group-hover:text-blue-400 text-xl transition-colors">
                  →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}