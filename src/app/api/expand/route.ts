import { NextRequest, NextResponse } from "next/server";
import {
  type TemplateCategory,
  TEMPLATES,
} from "@/lib/templates";
import {
  buildProloguePrompt,
  generateMockExpansion,
  type ExpansionResult,
  type PrologueScene,
  type GeneratedPersona,
  type GeneratedMission,
  WEBTOON_ART_STYLE,
  CATEGORY_VISUAL_THEMES,
} from "@/lib/expansion";

// OpenAI API 호출을 위한 타입
interface OpenAIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenAIResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

/**
 * AI 확장 API 엔드포인트
 * POST /api/expand
 *
 * Request body:
 * - category: TemplateCategory
 * - topic: string
 * - fileContent?: string (업로드된 파일 내용)
 * - useMock?: boolean (Mock 데이터 사용 여부)
 * - mode?: "solo" | "party" (학습 모드)
 * - partyTheme?: "SCIENCE" | "ECONOMY" | "HISTORY" (파티 테마)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { category, topic, fileContent, useMock = false, mode = "solo", partyTheme } = body;

    // 유효성 검사
    if (!category || !TEMPLATES[category as TemplateCategory]) {
      return NextResponse.json(
        { error: "유효하지 않은 카테고리입니다." },
        { status: 400 }
      );
    }

    if (!topic && !fileContent) {
      return NextResponse.json(
        { error: "주제 또는 파일 내용이 필요합니다." },
        { status: 400 }
      );
    }

    const templateCategory = category as TemplateCategory;
    const inputContent = fileContent || topic;

    // Mock 모드 또는 API 키가 없으면 Mock 데이터 반환
    const apiKey = process.env.OPENAI_API_KEY;
    if (useMock || !apiKey) {
      console.log("Using mock expansion data...");

      // 파티 모드일 경우 파티용 Mock 데이터 생성
      if (mode === "party" && partyTheme) {
        const mockResult = generateMockPartyExpansion(templateCategory, inputContent, partyTheme);
        const response = transformPartyToClientFormat(mockResult, templateCategory, partyTheme);
        return NextResponse.json(response);
      }

      const mockResult = generateMockExpansion(templateCategory, inputContent);

      // Mock 데이터를 프론트엔드 형식에 맞게 변환
      const response = transformToClientFormat(mockResult, templateCategory);
      return NextResponse.json(response);
    }

    // 실제 AI API 호출
    console.log("Calling AI API for expansion...");

    // 파티 모드일 경우 파티용 프롬프트로 생성
    if (mode === "party" && partyTheme) {
      const result = await generatePartyWithAI(templateCategory, inputContent, apiKey, partyTheme);
      const response = transformPartyToClientFormat(result, templateCategory, partyTheme);
      return NextResponse.json(response);
    }

    const result = await generateWithAI(templateCategory, inputContent, apiKey);
    const response = transformToClientFormat(result, templateCategory);

    return NextResponse.json(response);
  } catch (error) {
    console.error("Expansion API error:", error);
    return NextResponse.json(
      { error: "스토리 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * AI API를 사용하여 확장 콘텐츠 생성
 */
async function generateWithAI(
  category: TemplateCategory,
  topic: string,
  apiKey: string
): Promise<ExpansionResult> {
  const template = TEMPLATES[category];
  const visualTheme = CATEGORY_VISUAL_THEMES[category];

  // 전체 확장을 위한 통합 프롬프트
  const systemPrompt = buildExpansionSystemPrompt(category, template, visualTheme);
  const userPrompt = buildExpansionUserPrompt(category, topic);

  const messages: OpenAIMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages,
        temperature: 0.8,
        max_tokens: 3000,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("OpenAI API error:", errorData);
      throw new Error("AI API 호출 실패");
    }

    const data: OpenAIResponse = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("AI 응답이 비어있습니다.");
    }

    const parsed = JSON.parse(content) as ExpansionResult;
    return validateAndFillExpansion(parsed, category, topic);
  } catch (error) {
    console.error("AI generation error:", error);
    // 실패 시 Mock 데이터로 폴백
    return generateMockExpansion(category, topic);
  }
}

// 파티 테마별 설정
const PARTY_THEME_CONFIG = {
  SCIENCE: {
    name: "화학 수사대",
    icon: "🔬",
    color: "green",
    description: "과학적 추론으로 미스터리를 해결하는 협동 퀘스트",
    aiRole: "과학 수사 본부장",
    questType: "미스터리 해결",
  },
  ECONOMY: {
    name: "우리 반 창업",
    icon: "💰",
    color: "blue",
    description: "경제 원리를 배우며 사업을 운영하는 협동 퀘스트",
    aiRole: "벤처 투자자/멘토",
    questType: "사업 운영",
  },
  HISTORY: {
    name: "역사 복원",
    icon: "📜",
    color: "sepia",
    description: "흩어진 역사 조각을 맞추는 협동 퀘스트",
    aiRole: "시간 여행자/역사 복원가",
    questType: "역사 퍼즐 해결",
  },
};

// 파티 확장 결과 타입
interface PartyExpansionResult {
  questTitle: string;
  questDescription: string;
  aiModerator: {
    name: string;
    role: string;
    personality: string;
    speechStyle: string;
  };
  prologue: PrologueScene[];
  teamMissions: {
    phase: number;
    title: string;
    description: string;
    teamGoal: string;
    successCriteria: string;
    hints: string[];
  }[];
  firstGreeting: string;
}

/**
 * 파티 모드 AI API 생성
 */
async function generatePartyWithAI(
  category: TemplateCategory,
  topic: string,
  apiKey: string,
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY"
): Promise<PartyExpansionResult> {
  const template = TEMPLATES[category];
  const themeConfig = PARTY_THEME_CONFIG[partyTheme];

  const systemPrompt = buildPartyExpansionSystemPrompt(category, template, partyTheme, themeConfig);
  const userPrompt = buildPartyExpansionUserPrompt(category, topic, partyTheme, themeConfig);

  const messages: OpenAIMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages,
        temperature: 0.8,
        max_tokens: 3500,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("OpenAI API error:", errorData);
      throw new Error("AI API 호출 실패");
    }

    const data: OpenAIResponse = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("AI 응답이 비어있습니다.");
    }

    const parsed = JSON.parse(content) as PartyExpansionResult;
    return validateAndFillPartyExpansion(parsed, category, topic, partyTheme);
  } catch (error) {
    console.error("Party AI generation error:", error);
    return generateMockPartyExpansion(category, topic, partyTheme);
  }
}

/**
 * 파티 모드 시스템 프롬프트 생성
 */
function buildPartyExpansionSystemPrompt(
  category: TemplateCategory,
  template: typeof TEMPLATES[TemplateCategory],
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY",
  themeConfig: typeof PARTY_THEME_CONFIG["SCIENCE"]
): string {
  return `당신은 교육용 협동 퀘스트(파티챗) 시나리오 생성 전문가입니다.
여러 학생이 팀으로 참여하여 함께 문제를 해결하는 "학급 공동 미션" 시나리오를 JSON 형식으로 생성합니다.

## 파티 테마 정보
- 테마: ${themeConfig.name} ${themeConfig.icon}
- 설명: ${themeConfig.description}
- AI 역할: ${themeConfig.aiRole}
- 퀘스트 유형: ${themeConfig.questType}

## 카테고리 정보
- 카테고리: ${template.name}
- 설명: ${template.description}

## 핵심 원칙 (파티챗)
1. **협동**: 혼자가 아닌 팀으로 해결해야 하는 미션
2. **역할 분담**: 각 학생이 기여할 수 있는 부분이 있어야 함
3. **실시간 소통**: 팀원들끼리 의견을 나누며 진행
4. **AI 중재자**: AI가 힌트를 주고, 토론을 이끌고, 피드백 제공
5. **공동 목표**: 개인 점수가 아닌 팀 전체의 성공

## 생성 규칙

### 1. 퀘스트 정보
- questTitle: 흥미로운 퀘스트 제목
- questDescription: 퀘스트 상황 설명 (팀이 해결해야 할 문제)

### 2. AI 중재자 (aiModerator)
- name: AI 캐릭터 이름
- role: 역할 설명 (${themeConfig.aiRole})
- personality: 성격 특징 (학생들을 격려하고 협동을 이끄는)
- speechStyle: 말투 (친근하면서도 전문적인)

### 3. 웹툰 프롤로그 (prologue) - 3컷
- sceneNumber: 1, 2, 3
- sceneType: "background" | "conflict" | "summon"
- text: 한국어 내레이션 (팀 상황 설정)
- visualPrompt: 영어 이미지 생성 프롬프트
- textPosition: "top" | "center" | "bottom"
- mood: "calm" | "tense" | "hopeful" | "mysterious"

### 4. 팀 미션 (teamMissions) - 3단계
- phase: 1, 2, 3 (단계)
- title: 미션 제목
- description: 팀이 함께 해결해야 할 과제 설명
- teamGoal: 팀 공동 목표 (개인이 아닌 팀 전체)
- successCriteria: 성공 조건 (팀원들의 협력이 필요한)
- hints: 팀이 막혔을 때 AI가 제공할 힌트 (3개)

### 5. 첫 인사 (firstGreeting)
- 팀 전체에게 하는 환영 인사
- 협동의 중요성 강조

## 출력 형식 (JSON)
{
  "questTitle": "",
  "questDescription": "",
  "aiModerator": { "name": "", "role": "", "personality": "", "speechStyle": "" },
  "prologue": [
    { "sceneNumber": 1, "sceneType": "background", "text": "", "visualPrompt": "", "textPosition": "bottom", "mood": "mysterious" },
    { "sceneNumber": 2, "sceneType": "conflict", "text": "", "visualPrompt": "", "textPosition": "center", "mood": "tense" },
    { "sceneNumber": 3, "sceneType": "summon", "text": "", "visualPrompt": "", "textPosition": "bottom", "mood": "hopeful" }
  ],
  "teamMissions": [
    { "phase": 1, "title": "", "description": "", "teamGoal": "", "successCriteria": "", "hints": ["", "", ""] },
    { "phase": 2, "title": "", "description": "", "teamGoal": "", "successCriteria": "", "hints": ["", "", ""] },
    { "phase": 3, "title": "", "description": "", "teamGoal": "", "successCriteria": "", "hints": ["", "", ""] }
  ],
  "firstGreeting": ""
}

JSON만 출력하세요.`;
}

/**
 * 파티 모드 사용자 프롬프트 생성
 */
function buildPartyExpansionUserPrompt(
  category: TemplateCategory,
  topic: string,
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY",
  themeConfig: typeof PARTY_THEME_CONFIG["SCIENCE"]
): string {
  return `다음 주제에 대한 협동 퀘스트(파티챗) 시나리오를 생성해주세요:

주제: ${topic}
테마: ${themeConfig.name} (${themeConfig.description})

학생들이 팀으로 함께 이 주제에 대해 탐구하고, 협동하여 문제를 해결할 수 있도록 해주세요.
각 미션은 반드시 팀원들의 협력이 필요한 구조로 설계해주세요.`;
}

/**
 * 파티 확장 결과 검증 및 필수 필드 채우기
 */
function validateAndFillPartyExpansion(
  result: Partial<PartyExpansionResult>,
  category: TemplateCategory,
  topic: string,
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY"
): PartyExpansionResult {
  const mockResult = generateMockPartyExpansion(category, topic, partyTheme);

  return {
    questTitle: result.questTitle || mockResult.questTitle,
    questDescription: result.questDescription || mockResult.questDescription,
    aiModerator: result.aiModerator || mockResult.aiModerator,
    prologue: result.prologue?.length === 3 ? result.prologue : mockResult.prologue,
    teamMissions: result.teamMissions?.length === 3 ? result.teamMissions : mockResult.teamMissions,
    firstGreeting: result.firstGreeting || mockResult.firstGreeting,
  };
}

/**
 * 파티 모드 Mock 데이터 생성
 */
function generateMockPartyExpansion(
  category: TemplateCategory,
  topic: string,
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY"
): PartyExpansionResult {
  const themeConfig = PARTY_THEME_CONFIG[partyTheme];
  const topicDisplay = topic || "새로운 학습 주제";

  const mockData: Record<"SCIENCE" | "ECONOMY" | "HISTORY", PartyExpansionResult> = {
    SCIENCE: {
      questTitle: `${topicDisplay} 미스터리 수사`,
      questDescription: `과학 수사대에 새로운 의뢰가 들어왔습니다. "${topicDisplay}"와 관련된 미스터리 사건을 팀과 함께 과학적 추론으로 해결해야 합니다.`,
      aiModerator: {
        name: "김철수 박사",
        role: "과학 수사 본부장",
        personality: "날카로운 분석력과 따뜻한 격려를 겸비한",
        speechStyle: "전문적이지만 친근하게, '팀원들' '우리'라는 표현을 자주 사용",
      },
      prologue: [
        {
          sceneNumber: 1,
          sceneType: "background",
          text: "과학 수사 본부에 긴급 알람이 울립니다. 새로운 미스터리 사건이 발생했습니다.",
          visualPrompt: "High-tech forensic lab with screens and equipment, red alert light, green-tinted sci-fi atmosphere, team of young detectives gathering.",
          textPosition: "bottom",
          mood: "mysterious",
        },
        {
          sceneNumber: 2,
          sceneType: "conflict",
          text: `"${topicDisplay}"와 관련된 단서들이 발견되었지만, 혼자서는 도저히 풀 수 없는 복잡한 사건입니다.`,
          visualPrompt: "Evidence board with photos and strings connecting clues, magnifying glass examining documents, tense atmosphere.",
          textPosition: "center",
          mood: "tense",
        },
        {
          sceneNumber: 3,
          sceneType: "summon",
          text: '"이번 사건은 팀워크가 필수입니다. 여러분 각자의 관점을 모아 진실을 밝혀주세요!"',
          visualPrompt: "Scientist addressing a team with hopeful expression, pointing at a case board, collaborative atmosphere, green glowing effects.",
          textPosition: "bottom",
          mood: "hopeful",
        },
      ],
      teamMissions: [
        {
          phase: 1,
          title: "단서 수집",
          description: "팀원들이 각자 발견한 단서를 공유하고, 중요한 정보를 모읍니다.",
          teamGoal: "최소 5개의 핵심 단서를 팀 전체가 공유하기",
          successCriteria: "모든 팀원이 각자 하나 이상의 단서를 제시해야 합니다",
          hints: [
            "단서를 찾을 때 '왜?'라는 질문을 해보세요",
            "다른 팀원의 의견에서 새로운 관점을 발견할 수 있어요",
            "작은 정보도 중요할 수 있으니 모두 공유해보세요",
          ],
        },
        {
          phase: 2,
          title: "가설 토론",
          description: "수집된 단서를 바탕으로 팀원들과 함께 가능한 가설을 세우고 토론합니다.",
          teamGoal: "팀 전체가 동의하는 2-3개의 유력한 가설 도출",
          successCriteria: "각 가설에 대해 찬반 의견을 나누고 근거를 제시해야 합니다",
          hints: [
            "다른 의견도 존중하면서 자신의 생각을 말해보세요",
            "가설을 검증할 방법을 생각해보세요",
            "단서들 사이의 연결고리를 찾아보세요",
          ],
        },
        {
          phase: 3,
          title: "결론 도출",
          description: "팀의 토론 결과를 종합하여 최종 결론을 내리고 발표합니다.",
          teamGoal: "팀 전체가 합의한 최종 결론과 그 근거 정리",
          successCriteria: "결론은 수집된 단서와 논리적으로 연결되어야 합니다",
          hints: [
            "결론을 뒷받침하는 핵심 증거 3가지를 정리해보세요",
            "다른 가설이 틀린 이유도 설명할 수 있어야 해요",
            "팀원 모두가 발표에 참여할 수 있도록 역할을 나눠보세요",
          ],
        },
      ],
      firstGreeting: `안녕하세요, 수사대원 여러분! 김철수 박사입니다. 오늘 "${topicDisplay}" 관련 중요한 사건이 발생했어요. 이 미스터리는 혼자의 힘으로는 절대 풀 수 없습니다. 팀원들의 다양한 관점과 협력이 필수예요! 자, 모두 준비됐나요? 함께 진실을 밝혀봅시다! 🔬`,
    },
    ECONOMY: {
      questTitle: `${topicDisplay} 스타트업 챌린지`,
      questDescription: `여러분은 "${topicDisplay}"를 주제로 한 스타트업을 창업했습니다. 100만원의 초기 자본으로 성공적인 사업을 만들어 보세요.`,
      aiModerator: {
        name: "박투자",
        role: "벤처 투자자 겸 멘토",
        personality: "날카로운 비즈니스 감각과 따뜻한 격려를 겸비한",
        speechStyle: "프로페셔널하면서도 응원하는 톤, '우리 팀' '여러분'이라는 표현 사용",
      },
      prologue: [
        {
          sceneNumber: 1,
          sceneType: "background",
          text: "번화한 도시의 스타트업 허브, 젊은 창업가들의 열정이 가득합니다.",
          visualPrompt: "Modern startup hub with glass walls, young entrepreneurs working, blue corporate aesthetic, whiteboard with business plans.",
          textPosition: "bottom",
          mood: "hopeful",
        },
        {
          sceneNumber: 2,
          sceneType: "conflict",
          text: `"${topicDisplay}" 시장은 기회가 많지만, 경쟁도 치열합니다. 팀의 지혜를 모아야 합니다.`,
          visualPrompt: "Stock charts on screens, team having intense discussion, financial documents spread on table, tense but exciting atmosphere.",
          textPosition: "center",
          mood: "tense",
        },
        {
          sceneNumber: 3,
          sceneType: "summon",
          text: '"100만원을 투자합니다. 팀워크로 이걸 성공적인 비즈니스로 만들어 보여주세요!"',
          visualPrompt: "Investor in a suit smiling and extending hand for handshake, startup team looking excited and determined, blue and gold colors.",
          textPosition: "bottom",
          mood: "hopeful",
        },
      ],
      teamMissions: [
        {
          phase: 1,
          title: "아이디어 브레인스토밍",
          description: "팀원들과 함께 사업 아이디어를 내고, 가장 좋은 아이디어를 선정합니다.",
          teamGoal: "팀 전체가 동의하는 하나의 사업 아이디어 선정",
          successCriteria: "모든 팀원이 각자 아이디어를 제시하고, 투표로 결정",
          hints: [
            "고객의 불편함(페인 포인트)을 먼저 찾아보세요",
            "우리가 가진 강점을 활용할 수 있는 아이디어를 생각해보세요",
            "작은 시장부터 시작해도 괜찮아요",
          ],
        },
        {
          phase: 2,
          title: "사업 계획 수립",
          description: "선정된 아이디어를 바탕으로 팀원들이 역할을 나눠 사업 계획을 세웁니다.",
          teamGoal: "제품/서비스, 마케팅, 재무 계획 완성",
          successCriteria: "각 팀원이 맡은 영역의 계획을 발표하고 연결",
          hints: [
            "100만원을 어떻게 효율적으로 쓸지 생각해보세요",
            "첫 고객은 누구일까요?",
            "경쟁사와 다른 점을 찾아보세요",
          ],
        },
        {
          phase: 3,
          title: "투자 발표(피칭)",
          description: "팀 전체가 협력하여 투자자에게 사업 아이디어를 발표합니다.",
          teamGoal: "설득력 있는 팀 프레젠테이션 완성",
          successCriteria: "모든 팀원이 발표에 참여하고, 질문에 답변",
          hints: [
            "왜 이 사업이 성공할 것인지 수치로 보여주세요",
            "팀의 강점을 어필하세요",
            "발표 역할을 나눠서 연습해보세요",
          ],
        },
      ],
      firstGreeting: `반갑습니다, 창업가 여러분! 박투자입니다. "${topicDisplay}" 분야는 정말 매력적인 시장이에요. 오늘 여러분 팀에 100만원을 투자하려고 합니다. 하지만 성공은 팀워크에 달려 있어요! 각자의 아이디어를 자유롭게 나누고, 함께 최고의 사업 계획을 만들어 봅시다. 준비되셨나요? 💰`,
    },
    HISTORY: {
      questTitle: `${topicDisplay} 역사 복원 퀘스트`,
      questDescription: `시간의 균열로 "${topicDisplay}"와 관련된 역사가 뒤섞여버렸습니다. 팀과 함께 흩어진 역사 조각을 맞춰 올바른 역사를 복원해주세요.`,
      aiModerator: {
        name: "이역사",
        role: "시간 여행자 겸 역사 복원가",
        personality: "지혜롭고 인내심 있으며, 팀원들의 발견을 격려하는",
        speechStyle: "약간의 고어체를 섞으면서도 친근하게, '여러분' '우리 함께'라는 표현 사용",
      },
      prologue: [
        {
          sceneNumber: 1,
          sceneType: "background",
          text: "시간의 도서관, 고문서들이 빛을 내며 떠다니고 있습니다.",
          visualPrompt: "Mystical library with floating ancient scrolls and documents, sepia tones, magical atmosphere, golden light rays.",
          textPosition: "bottom",
          mood: "mysterious",
        },
        {
          sceneNumber: 2,
          sceneType: "conflict",
          text: `"${topicDisplay}"의 역사가 뒤섞여 조각조각 흩어졌습니다. 혼자의 힘으로는 복원이 불가능합니다.`,
          visualPrompt: "Scattered historical fragments floating in the air, confused timeline, broken pieces of ancient artifacts, urgent atmosphere.",
          textPosition: "center",
          mood: "tense",
        },
        {
          sceneNumber: 3,
          sceneType: "summon",
          text: '"여러분의 지혜를 모아야 합니다. 함께 올바른 역사를 되찾아주세요!"',
          visualPrompt: "Time traveler in traditional Korean clothing reaching out to viewers, hopeful expression, historical fragments starting to glow and connect.",
          textPosition: "bottom",
          mood: "hopeful",
        },
      ],
      teamMissions: [
        {
          phase: 1,
          title: "역사 조각 발견",
          description: "팀원들이 각자 역사 조각(사건, 인물, 장소)을 찾아 공유합니다.",
          teamGoal: "팀 전체가 관련 역사 조각 5개 이상 발견",
          successCriteria: "각 팀원이 최소 1개의 역사 조각을 찾아 설명",
          hints: [
            "이 시대에 어떤 일들이 있었는지 생각해보세요",
            "중요한 인물은 누구였을까요?",
            "그 사건이 왜 일어났는지 원인을 찾아보세요",
          ],
        },
        {
          phase: 2,
          title: "연대기 토론",
          description: "발견한 역사 조각들을 올바른 순서로 배치하기 위해 팀원들과 토론합니다.",
          teamGoal: "역사적 사건의 올바른 순서 합의",
          successCriteria: "각 사건의 인과관계를 설명할 수 있어야 함",
          hints: [
            "원인과 결과의 관계를 생각해보세요",
            "비슷한 시기에 일어난 다른 사건은 없었나요?",
            "후대에 어떤 영향을 미쳤는지 생각해보세요",
          ],
        },
        {
          phase: 3,
          title: "역사 복원 완성",
          description: "팀이 함께 복원한 역사를 정리하고 발표합니다.",
          teamGoal: "완전한 역사 서사 완성 및 발표",
          successCriteria: "역사적 사실과 의미를 팀원 모두가 설명 가능",
          hints: [
            "이 역사에서 배울 수 있는 교훈은 무엇일까요?",
            "현재와 어떤 연결점이 있을까요?",
            "팀원들이 가장 인상 깊었던 부분을 나눠보세요",
          ],
        },
      ],
      firstGreeting: `여러분, 환영하오! 나는 시간 여행자 이역사라 하오. "${topicDisplay}"의 역사가 뒤섞여 큰 일이 났소. 혼자의 힘으로는 도저히 복원할 수 없어, 여러분의 지혜를 빌리고자 하오. 각자 알고 있는 것을 나누고, 함께 토론하면 반드시 진실을 찾을 수 있을 것이오. 자, 함께 역사를 바로잡아 봅시다! 📜`,
    },
  };

  return mockData[partyTheme];
}

/**
 * 파티 데이터를 클라이언트 형식으로 변환
 */
function transformPartyToClientFormat(
  result: PartyExpansionResult,
  category: TemplateCategory,
  partyTheme: "SCIENCE" | "ECONOMY" | "HISTORY"
) {
  const themeConfig = PARTY_THEME_CONFIG[partyTheme];

  return {
    mode: "party" as const,
    partyTheme,
    themeConfig,
    questTitle: result.questTitle,
    questDescription: result.questDescription,
    aiModerator: result.aiModerator,
    prologue: result.prologue.map((scene) => scene.text).join("\n\n"),
    webtoonScenes: result.prologue.map((scene) => ({
      scene_number: scene.sceneNumber as 1 | 2 | 3,
      text: scene.text,
      visual_prompt: scene.visualPrompt,
    })),
    teamMissions: result.teamMissions,
    firstGreeting: result.firstGreeting,
    // 원본 데이터도 포함 (DB 저장용)
    _raw: result,
  };
}

/**
 * 통합 확장 시스템 프롬프트 생성
 */
function buildExpansionSystemPrompt(
  category: TemplateCategory,
  template: typeof TEMPLATES[TemplateCategory],
  visualTheme: string
): string {
  return `당신은 교육용 AI 캐릭터 및 웹툰 스토리 생성 전문가입니다.
학생들이 몰입할 수 있는 페르소나, 웹툰 프롤로그, 학습 미션을 JSON 형식으로 생성합니다.

## 카테고리 정보
- 카테고리: ${template.name}
- 설명: ${template.description}
- UI 스타일: ${template.uiTheme.style}

## 생성 규칙

### 1. 페르소나 (persona)
- name: 캐릭터 이름 (친근하고 기억하기 쉬운)
- role: 캐릭터의 역할 설명
- personality: 성격 특징 (2-3가지)
- speechStyle: 말투 스타일 (존댓말/반말, 특징적 표현)
- backgroundStory: 배경 스토리 (2-3문장)

### 2. 웹툰 프롤로그 (prologue) - 3컷
- sceneNumber: 1, 2, 3
- sceneType: "background" | "conflict" | "summon"
- text: 한국어 내레이션 (2-3문장, 2인칭 시점)
- visualPrompt: 영어 이미지 생성 프롬프트 (아트 스타일 포함)
  - 반드시 포함: "${WEBTOON_ART_STYLE}"
  - 테마 반영: "${visualTheme}"
- textPosition: "top" | "center" | "bottom"
- mood: "calm" | "tense" | "hopeful" | "mysterious"

### 3. 학습 미션 (missions) - 3단계
- step: 1, 2, 3
- title: 미션 제목
- description: 미션 설명
- goal: 달성 목표
- completionHint: 완료 힌트

### 4. 첫 인사 (firstGreeting)
- 캐릭터가 학생에게 처음 하는 인사
- 캐릭터의 말투 반영
- 친근하고 환영하는 느낌

## 출력 형식 (JSON)
{
  "persona": { "name": "", "role": "", "personality": "", "speechStyle": "", "backgroundStory": "" },
  "prologue": [
    { "sceneNumber": 1, "sceneType": "background", "text": "", "visualPrompt": "", "textPosition": "bottom", "mood": "mysterious" },
    { "sceneNumber": 2, "sceneType": "conflict", "text": "", "visualPrompt": "", "textPosition": "center", "mood": "tense" },
    { "sceneNumber": 3, "sceneType": "summon", "text": "", "visualPrompt": "", "textPosition": "bottom", "mood": "hopeful" }
  ],
  "missions": [
    { "step": 1, "title": "", "description": "", "goal": "", "completionHint": "" },
    { "step": 2, "title": "", "description": "", "goal": "", "completionHint": "" },
    { "step": 3, "title": "", "description": "", "goal": "", "completionHint": "" }
  ],
  "firstGreeting": ""
}

JSON만 출력하세요. 다른 설명은 필요 없습니다.`;
}

/**
 * 사용자 입력 프롬프트 생성
 */
function buildExpansionUserPrompt(
  category: TemplateCategory,
  topic: string
): string {
  return `다음 주제에 대한 교육용 AI 캐릭터를 생성해주세요:

주제: ${topic}
카테고리: ${category}

학생들이 이 캐릭터와 대화하며 주제에 대해 깊이 있게 학습할 수 있도록 해주세요.`;
}

/**
 * AI 응답 검증 및 필수 필드 채우기
 */
function validateAndFillExpansion(
  result: Partial<ExpansionResult>,
  category: TemplateCategory,
  topic: string
): ExpansionResult {
  const mockResult = generateMockExpansion(category, topic);

  return {
    persona: result.persona || mockResult.persona,
    prologue: result.prologue?.length === 3 ? result.prologue : mockResult.prologue,
    missions: result.missions?.length === 3 ? result.missions : mockResult.missions,
    firstGreeting: result.firstGreeting || mockResult.firstGreeting,
  };
}

/**
 * 클라이언트 형식으로 변환
 */
function transformToClientFormat(
  result: ExpansionResult,
  category: TemplateCategory
) {
  return {
    persona: {
      name: result.persona.name,
      role: result.persona.role,
      personality: result.persona.personality,
      speechStyle: result.persona.speechStyle,
    },
    prologue: result.prologue.map((scene) => scene.text).join("\n\n"),
    webtoonScenes: result.prologue.map((scene) => ({
      scene_number: scene.sceneNumber as 1 | 2 | 3,
      text: scene.text,
      visual_prompt: scene.visualPrompt,
    })),
    missions: result.missions.map((mission) => ({
      step: mission.step,
      title: mission.title,
      description: mission.description,
      goal: mission.goal,
    })),
    firstGreeting: result.firstGreeting,
    // 원본 데이터도 포함 (DB 저장용)
    _raw: result,
  };
}
