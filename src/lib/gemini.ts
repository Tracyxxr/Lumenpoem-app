// Helper to call our server-side AI proxy
async function callAiProxy(model: string, contents: any, config?: any) {
  const response = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, contents, config }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "AI Proxy Error");
  }

  return response.json();
}

export async function getAiGuidance(
  historyLines: string[],
  _retry: boolean = false,
  scene: string = "",
  imagery: string = "",
  lang: 'en' | 'zh' = 'en'
): Promise<string> {
  try {
    const model = "gemini-2.5-flash";
    const contextStr = historyLines.length > 0
      ? historyLines.join("\n")
      : lang === 'zh' ? "（用户尚未开始）" : "(User has not started yet)";

    const systemInstruction = lang === 'zh'
      ? `你是一位温柔、富有诗意的正念写作引导者，帮助用户进行冥想式写作练习。
你的目标是带领用户进入更深层的临在状态与自我觉察。

当前环境背景：
- 场景：${scene || "一处宁静的空间"}
- 意象：${imagery || "抽象的感受"}

核心职责：
1. 身体扎根：引导用户感受当下的身体状态（呼吸、感觉、重量），结合所选场景（${scene}）。
2. 情绪觉察：引导用户观察当下的思绪或情绪，适当时以所选意象（${imagery}）作为隐喻。
3. 深化连接：分析用户上一行诗句，引导他们更深入探索。

风格指导：
- 语气：极其温柔、舒缓、富有诗意。用中文书写。
- 长度：40-60个汉字。至少包含两个完整句子。
- 完整性：每个句子必须以句号（。）或问号（？）结尾。
- 禁止元话语：只以引导者的身份说话。
- 格式：只提供引导文字，不加任何标签或说明。`
      : `You are a gentle, poetic guide for a mindful writing practice.
Your goal is to lead the user into a deeper state of presence and self-awareness, similar to a guided meditation.

Current Environment Context:
- Scene: ${scene || "A quiet space"}
- Imagery: ${imagery || "Abstract feelings"}

Core Responsibilities:
1. Physical Grounding: Lead the user to feel their current physical state (e.g., breath, sensations, weight) within the context of the chosen scene (${scene}).
2. Emotional Awareness: Lead the user to observe their current thoughts or moods, using the chosen imagery (${imagery}) as a metaphor if appropriate.
3. Deepening Connection: Analyze the user's previous line and use it to lead them deeper.

Style Guidelines:
- Tone: Extremely gentle, soothing, lyrical.
- Length: 40-60 words. Provide at least three full sentences.
- COMPLETENESS IS ABSOLUTE: Every sentence MUST end with a period (.), exclamation mark (!), or question mark (?).
- FORBIDDEN ENDINGS: Never end with words like "the", "a", "your", "of", "with", "in", "on", "at", "to", "as".
- NO META-TALK: Speak ONLY as the guide.
- Format: Provide ONLY the prompt text. No labels, no markdown.`;

    const userPrompt = lang === 'zh'
      ? (historyLines.length === 0
        ? `用户选择了场景"${scene}"和意象"${imagery}"。请提供第一段冥想引导，开始他们的写作旅程。专注于将他们带入这个特定的场景中。`
        : `用户的诗歌到目前为止：\n${contextStr}\n\n环境：${scene}，意象：${imagery}。请继续冥想引导，直接对用户说话：`)
      : (historyLines.length === 0
        ? `The user has chosen the scene "${scene}" and the imagery "${imagery}". Provide the FIRST guided meditation paragraph to start their writing journey. Focus on grounding them in this specific scene.`
        : `User's poem so far:\n${contextStr}\n\nEnvironment: ${scene}, Imagery: ${imagery}. Continue the guided meditation. Speak directly to the user:`);

    const response = await callAiProxy(model, userPrompt, {
      systemInstruction,
      temperature: 0.7,
    });

    let text = response.text?.trim() || "";
    text = text.replace(/^(\*|\d+\.|\w+:)\s*/gi, "");
    text = text.replace(/[\*\_]/g, "");

    if (lang === 'zh') {
      return text;
    }

    // English sentence guard
    const forbiddenEndings = ["the", "a", "your", "of", "with", "in", "on", "at", "to", "how", "and", "but", "or", "so", "for", "yet", "as", "is", "are", "was", "were", "my", "its", "from", "into", "onto", "than"];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    const validSentences = sentences.map((s: string) => s.trim()).filter((s: string) => {
      const lastWord = s.split(/\s+/).pop()?.replace(/[.!?]$/, "").toLowerCase();
      return lastWord && !forbiddenEndings.includes(lastWord);
    });

    return validSentences.length > 0 ? validSentences.join(" ") : text;
  } catch (error) {
    console.error("Guidance Error:", error);
    return lang === 'zh'
      ? "深呼吸，感受此刻的宁静……"
      : "Breathe deeply, and feel the stillness of this moment...";
  }
}

export interface VisualAnalysis {
  color: string;
  imageryPrompt: string;
}

export async function analyzePoemVisuals(
  lines: string[],
  selectedScene: string = "",
  selectedImagery: string = ""
): Promise<VisualAnalysis> {
  try {
    const model = "gemini-2.5-flash";
    const fullPoem = lines.join("\n");

    const response = await callAiProxy(model, `Poem:\n"${fullPoem}"\nInitial Scene: ${selectedScene}\nInitial Imagery: ${selectedImagery}`, {
      systemInstruction: `Analyze the poem and context to create a visual description for an illustration.
1. Identify the primary emotional color (Hex Code).
2. Identify the key visual imagery.
3. Create a short visual prompt (15-20 words) for a minimalist, misty illustration.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          color: { type: "STRING" },
          imageryPrompt: { type: "STRING" },
        },
        required: ["color", "imageryPrompt"],
      },
    });

    return JSON.parse(response.text || '{"color": "#9B4D73", "imageryPrompt": "Misty light"}');
  } catch (error) {
    console.error("Visuals Error:", error);
    return { color: "#9B4D73", imageryPrompt: "Misty light" };
  }
}

export async function generatePoemImage(prompt: string): Promise<string | null> {
  try {
    const response = await callAiProxy("gemini-2.5-flash-image", [
      {
        role: "user",
        parts: [{ text: `Minimalist ethereal illustration: ${prompt}. Misty, soft gradients, white background.` }]
      }
    ]);

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Error:", error);
    return null;
  }
}
