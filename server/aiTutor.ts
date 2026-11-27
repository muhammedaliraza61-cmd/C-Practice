import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export type TutorMode =
  | 'concept'
  | 'line_by_line'
  | 'error'
  | 'hint'
  | 'wrong_answer';

export async function runAiTutor(params: {
  mode: TutorMode;
  prompt: string;
  code?: string;
  errorText?: string;
  topicTitle?: string;
  studentAnswer?: string;
  expectedAnswer?: string;
}): Promise<string> {
  const ai = getAiClient();

  const systemInstruction = `You are a concise, pedagogical university C++ Programming Fundamentals Teaching Assistant.
Rules:
- Keep explanations clear, structured, and accurate for introductory C++ (variables, operators, type conversion, conditionals, switch, ternary, loops, functions, 1D arrays, ASCII chars, binary/decimal).
- Never give away full graded solutions when mode is "hint"; guide the student step-by-step instead.
- For "line_by_line", explain each significant line with line numbers and variable state changes.
- For "error", diagnose why the compiler or runtime failed and explain the exact fix.
- Keep responses focused and readable without unnecessary fluff.`;

  const parts: string[] = [`Mode: ${params.mode}`];
  if (params.topicTitle) parts.push(`Topic: ${params.topicTitle}`);
  if (params.prompt) parts.push(`Student Question / Context:\n${params.prompt}`);
  if (params.code) parts.push(`C++ Code:\n\`\`\`cpp\n${params.code}\n\`\`\``);
  if (params.errorText) parts.push(`Compiler / Runtime Error:\n${params.errorText}`);
  if (params.studentAnswer) parts.push(`Student's Answer:\n${params.studentAnswer}`);
  if (params.expectedAnswer) parts.push(`Expected Answer:\n${params.expectedAnswer}`);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: parts.join('\n\n'),
    config: {
      systemInstruction,
    },
  });

  return (response.text ?? '').trim();
}

export async function generateAiPracticeQuestion(params: {
  topicTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}) {
  const ai = getAiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate one original university-level C++ Programming Fundamentals multiple-choice practice question on the topic "${params.topicTitle}" at "${params.difficulty}" difficulty. Include a short valid C++ snippet if helpful, 4 distinct answer options, the zero-based correctIndex (0-3), a helpful hint, and a concise explanation.`,
    config: {
      systemInstruction:
        'You author exact, bug-free C++ Programming Fundamentals assessment items in structured JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Short descriptive question title.' },
          prompt: { type: Type.STRING, description: 'Clear question stem.' },
          code: { type: Type.STRING, description: 'Optional C++ snippet (empty string if conceptual).' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exactly 4 answer choices.',
          },
          correctIndex: {
            type: Type.INTEGER,
            description: 'Zero-based index (0..3) of the correct option.',
          },
          hint: { type: Type.STRING, description: 'Pedagogical hint without giving the answer.' },
          explanation: { type: Type.STRING, description: 'Clear explanation of why the answer is correct.' },
        },
        required: ['title', 'prompt', 'code', 'options', 'correctIndex', 'hint', 'explanation'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}
