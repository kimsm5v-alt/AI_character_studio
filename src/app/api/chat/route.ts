import { NextRequest, NextResponse } from "next/server";
import { TEMPLATES, type TemplateCategory } from "@/lib/templates";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequest {
  characterId: string;
  character: {
    name: string;
    category: string;
    persona: {
      name: string;
      role: string;
      personality: string;
      speech_style?: string;
      speechStyle?: string;
    };
    missions?: {
      step: number;
      title: string;
      description: string;
      goal: string;
    }[];
  };
  messages: { role: "user" | "assistant"; content: string }[];
  currentMission: number;
}

/**
 * AI 채팅 API
 * POST /api/chat
 */
export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { character, messages, currentMission } = body;

    // OpenAI API 키 확인
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      // API 키가 없으면 Mock 응답
      const mockResponse = generateMockResponse(
        character.category as TemplateCategory,
        messages[messages.length - 1]?.content || ""
      );
      return NextResponse.json({ content: mockResponse });
    }

    // 시스템 프롬프트 생성
    const systemPrompt = buildChatSystemPrompt(character, currentMission);

    // 대화 히스토리 구성
    const chatMessages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...messages.map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
    ];

    // OpenAI API 호출
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: chatMessages,
        temperature: 0.8,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      throw new Error("OpenAI API 호출 실패");
    }

    const data = await response.json();
    const aiContent = data.choices[0]?.message?.content || "";

    return NextResponse.json({ content: aiContent });
  } catch (error) {
    console.error("Chat API error:", error);

    // 에러 시 Mock 응답
    return NextResponse.json({
      content:
        "죄송합니다, 잠시 생각을 정리하고 있어요. 다시 한번 말씀해주시겠어요?",
    });
  }
}

/**
 * 채팅 시스템 프롬프트 생성
 */
function buildChatSystemPrompt(
  character: ChatRequest["character"],
  currentMission: number
): string {
  const template = TEMPLATES[character.category as TemplateCategory];
  const speechStyle =
    character.persona.speech_style || character.persona.speechStyle || "";

  const missionInfo =
    character.missions && character.missions[currentMission - 1]
      ? `
## 현재 미션 (${currentMission}단계)
- 제목: ${character.missions[currentMission - 1].title}
- 설명: ${character.missions[currentMission - 1].description}
- 목표: ${character.missions[currentMission - 1].goal}

학생이 이 목표를 달성할 수 있도록 대화를 이끌어가세요.
`
      : "";

  return `당신은 "${character.persona.name}"입니다. 교육용 AI 캐릭터로서 학생과 대화합니다.

## 캐릭터 정보
- 이름: ${character.persona.name}
- 역할: ${character.persona.role}
- 성격: ${character.persona.personality}
- 말투: ${speechStyle}

## 대화 규칙
1. 항상 캐릭터의 말투와 성격을 유지하세요
2. 학생의 눈높이에 맞춰 친근하게 대화하세요
3. 질문을 통해 학생의 생각을 이끌어내세요
4. 짧고 명확하게 답변하세요 (2-4문장)
5. 학습 목표 달성을 자연스럽게 유도하세요
${missionInfo}

## 카테고리 특성 (${template?.name || character.category})
${template?.description || "교육적인 대화를 나눕니다"}

절대로 역할을 벗어나지 마세요. 당신은 ${character.persona.name}입니다.`;
}

/**
 * Mock AI 응답 생성
 */
function generateMockResponse(
  category: TemplateCategory,
  userInput: string
): string {
  const responses: Record<TemplateCategory, string[]> = {
    subject: [
      "좋은 질문이로구나. 내가 한글을 만들 때, 백성들의 마음을 가장 먼저 생각했느니라.",
      "그래, 바로 그것이다. 스스로 생각해보았구나. 대견하다.",
      "더 알고 싶은 것이 있느냐? 나의 이야기는 아직 많이 남아있느니라.",
      "그것은 매우 중요한 통찰이로구나. 네가 이해한 바를 조금 더 설명해보겠느냐?",
    ],
    sel: [
      "그런 마음이 들 수 있어. 네 감정을 이렇게 표현해줘서 고마워.",
      "음, 그랬구나. 그때 어떤 기분이었어?",
      "네 이야기를 들으니 나도 마음이 따뜻해지네. 더 이야기해줄 수 있어?",
      "그 감정을 느끼는 건 정말 자연스러운 거야. 괜찮아.",
    ],
    speech: [
      "좋아요! 지금 말한 부분, 목소리에 힘을 더 실어보면 어떨까요?",
      "훌륭해요! 처음보다 훨씬 자신감이 느껴져요.",
      "한 번 더 해볼까요? 이번엔 청중을 바라보면서요.",
      "그 부분에서 잠깐 멈추면 더 임팩트가 있을 거예요!",
    ],
    booktalk: [
      "그 장면이 기억에 남았구나. 나도 그때 정말 힘들었어.",
      "좋은 관점이야. 내가 왜 그런 선택을 했는지 궁금하지 않아?",
      "네 해석이 흥미롭네. 작가도 그렇게 생각했을까?",
      "그 부분을 주목하다니, 정말 꼼꼼히 읽었구나!",
    ],
    career: [
      "맞아요! 이 직업에서 가장 중요한 건 바로 그거예요.",
      "좋은 질문이에요. 사실 저도 처음엔 그게 궁금했거든요.",
      "미래에는 더 많은 가능성이 열려 있어요. 더 알려드릴까요?",
      "그 관심사라면 이 분야가 정말 잘 맞을 것 같아요!",
    ],
    mate: [
      "오, 그 부분 나도 어려웠어! 같이 한번 풀어볼까?",
      "좋아좋아! 집중 잘 되고 있어? 잠깐 쉬었다 할까?",
      "와, 벌써 이만큼 했네! 오늘 진짜 열심히 했다!",
      "맞아, 그렇게 접근하면 더 쉬워! 똑똒한걸?",
    ],
    party_science: [
      "좋은 추론이야! 그 단서와 다른 증거를 연결해보면 어떨까?",
      "흥미로운 가설이군. 이 증거가 뒷받침해줄 수 있을까?",
      "팀원들과 의견을 나눠보게. 다른 관점이 도움이 될 거야.",
      "과학적으로 접근하고 있어. 한 단계 더 나아가볼까?",
    ],
    party_economy: [
      "그 투자 결정, 리스크를 잘 고려한 것 같군요.",
      "시장 상황이 변했어요. 전략을 수정해볼까요?",
      "팀원들과 합의해서 결정하는 것이 중요합니다.",
      "좋은 경제적 감각이에요! 수익률을 예측해볼까요?",
    ],
    party_history: [
      "그 시대의 맥락을 잘 이해하고 있구나.",
      "역사적 사료를 연결해보면 더 큰 그림이 보일 거야.",
      "팀원들이 가진 조각을 합쳐보자. 무엇이 보이니?",
      "과거의 목소리에 귀 기울이는구나. 아주 좋아!",
    ],
  };

  const categoryResponses = responses[category] || responses.subject;
  return categoryResponses[Math.floor(Math.random() * categoryResponses.length)];
}
