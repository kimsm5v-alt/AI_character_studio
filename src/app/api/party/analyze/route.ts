import { NextRequest, NextResponse } from "next/server";
import {
  getPartyRoomById,
  getPartyMessages,
  getPartyStats,
  updatePartyStats,
  addPartyMessage,
} from "@/lib/party/store";
import { THEME_CONFIGS, THEME_SCENARIOS, type PartyTheme } from "@/lib/party/types";

interface AnalyzeRequest {
  room_id: string;
  trigger?: "message" | "action" | "timer";
  action_type?: string;
}

/**
 * 파티챗 분석 및 AI 개입 API
 * POST /api/party/analyze
 *
 * 이 API는:
 * 1. 현재 대화 내용을 분석
 * 2. 게이지를 업데이트
 * 3. 필요시 AI 메시지(힌트, 돌발 퀴즈 등) 생성
 */
export async function POST(request: NextRequest) {
  try {
    const body: AnalyzeRequest = await request.json();
    const { room_id, trigger = "message", action_type } = body;

    const room = getPartyRoomById(room_id);
    if (!room) {
      return NextResponse.json(
        { error: "파티 방을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const messages = getPartyMessages(room_id);
    const stats = getPartyStats(room_id);
    const config = THEME_CONFIGS[room.template_type];
    const scenario = THEME_SCENARIOS[room.template_type];

    // OpenAI API 키 확인
    const apiKey = process.env.OPENAI_API_KEY;

    let aiResponse: string | null = null;
    let progressIncrease = 0;
    let newStats: Partial<typeof stats> = {};

    // 트리거 타입에 따른 처리
    if (trigger === "action" && action_type) {
      const result = await handleAction(
        room.template_type,
        action_type,
        messages,
        stats,
        scenario,
        config,
        apiKey
      );
      aiResponse = result.aiResponse;
      progressIncrease = result.progressIncrease;
      newStats = result.newStats;
    } else if (trigger === "message") {
      // 최근 메시지 분석
      const recentMessages = messages.slice(-5);
      const userMessages = recentMessages.filter((m) => m.type === "USER");

      if (userMessages.length > 0) {
        const result = await analyzeConversation(
          room.template_type,
          userMessages.map((m) => m.content),
          stats,
          config,
          apiKey
        );
        aiResponse = result.aiResponse;
        progressIncrease = result.progressIncrease;
        newStats = result.newStats;
      }
    } else if (trigger === "timer") {
      // 주기적 개입 (돌발 퀴즈 등)
      aiResponse = generateRandomEvent(room.template_type, scenario, config);
    }

    // 게이지 업데이트
    if (stats && (progressIncrease > 0 || Object.keys(newStats).length > 0)) {
      const updatedProgress = Math.min(
        (stats.current_progress || 0) + progressIncrease,
        100
      );
      updatePartyStats(room_id, {
        current_progress: updatedProgress,
        ...newStats,
      });
    }

    // AI 메시지 추가
    if (aiResponse) {
      addPartyMessage(
        room_id,
        "ai",
        config.aiPersona,
        aiResponse,
        "AI"
      );
    }

    return NextResponse.json({
      success: true,
      aiResponse,
      progressIncrease,
      newStats,
    });
  } catch (error) {
    console.error("Party analyze error:", error);
    return NextResponse.json(
      { error: "분석 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 액션 처리
 */
async function handleAction(
  theme: PartyTheme,
  actionType: string,
  messages: { content: string; type: string }[],
  stats: { current_progress?: number; solved_clues?: number; restored_sentences?: number } | null | undefined,
  scenario: { clues: string[]; solution: string },
  config: { systemPrompt: string; aiPersona: string },
  apiKey: string | undefined
): Promise<{ aiResponse: string | null; progressIncrease: number; newStats: Record<string, unknown> }> {
  let aiResponse: string | null = null;
  let progressIncrease = 0;
  const newStats: Record<string, unknown> = {};

  switch (theme) {
    case "SCIENCE":
      if (actionType === "share_clue") {
        progressIncrease = 5;
        newStats.solved_clues = (stats?.solved_clues || 0) + 1;
        aiResponse = "좋아, 새로운 단서가 공유되었군. 이 단서가 사건과 어떤 관련이 있는지 생각해보게.";
      } else if (actionType === "propose_hypothesis") {
        progressIncrease = 10;
        aiResponse = "흥미로운 가설이군. 하지만 이 가설을 증명하려면 어떤 증거가 더 필요할까?";
      } else if (actionType === "request_analysis") {
        aiResponse = await generateAIResponse(config, messages, apiKey);
      }
      break;

    case "ECONOMY":
      if (actionType === "propose_investment") {
        progressIncrease = 8;
        aiResponse = "새로운 투자 제안이군요. 리스크와 기대 수익률을 함께 고려해보세요.";
      } else if (actionType === "call_vote") {
        aiResponse = "좋습니다. 팀의 의견을 모아보죠. 각자 생각을 말해주세요.";
      } else if (actionType === "check_market") {
        const marketChange = (Math.random() - 0.5) * 20;
        aiResponse = `현재 시장 상황: ${marketChange > 0 ? "📈" : "📉"} ${Math.abs(marketChange).toFixed(1)}% ${marketChange > 0 ? "상승" : "하락"} 중입니다.`;
      }
      break;

    case "HISTORY":
      if (actionType === "share_fragment") {
        progressIncrease = 5;
        aiResponse = "새로운 사료가 공유되었구나. 이것이 어느 시점의 기록인지 추측해보렴.";
      } else if (actionType === "propose_order") {
        progressIncrease = 10;
        newStats.restored_sentences = (stats?.restored_sentences || 0) + 1;
        aiResponse = "순서 제안을 받았어. 역사적 맥락을 생각해보면, 이 순서가 맞을까?";
      } else if (actionType === "final_decision") {
        progressIncrease = 15;
        aiResponse = "최종 결정이군! 모든 팀원이 동의하는지 확인해보자.";
      }
      break;
  }

  return { aiResponse, progressIncrease, newStats };
}

/**
 * 대화 분석
 */
async function analyzeConversation(
  theme: PartyTheme,
  recentContents: string[],
  stats: { current_progress?: number } | null | undefined,
  config: { systemPrompt: string; aiPersona: string },
  apiKey: string | undefined
): Promise<{ aiResponse: string | null; progressIncrease: number; newStats: Record<string, unknown> }> {
  // 대화가 활발하면 진행도 증가
  const progressIncrease = recentContents.length >= 3 ? 3 : 1;

  // 5번째 메시지마다 AI 개입
  const shouldIntervene = (stats?.current_progress || 0) % 20 < 5;

  let aiResponse: string | null = null;
  if (shouldIntervene) {
    aiResponse = await generateAIResponse(config, recentContents.map(c => ({ content: c, type: "USER" })), apiKey);
  }

  return { aiResponse, progressIncrease, newStats: {} };
}

/**
 * AI 응답 생성
 */
async function generateAIResponse(
  config: { systemPrompt: string; aiPersona: string },
  messages: { content: string; type: string }[],
  apiKey: string | undefined
): Promise<string> {
  if (!apiKey) {
    // Mock 응답
    const mockResponses = [
      "좋은 진행이야! 계속해서 팀원들과 의견을 나눠보렴.",
      "흥미로운 관점이군. 다른 친구들은 어떻게 생각하니?",
      "조금 더 깊이 생각해볼 필요가 있어 보여. 힌트를 줄까?",
      "훌륭해! 거의 정답에 가까워지고 있어.",
    ];
    return mockResponses[Math.floor(Math.random() * mockResponses.length)];
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          { role: "system", content: config.systemPrompt },
          ...messages.slice(-5).map((m) => ({
            role: m.type === "USER" ? "user" : "assistant",
            content: m.content,
          })),
        ],
        temperature: 0.8,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      throw new Error("OpenAI API 호출 실패");
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || "흥미로운 논의야! 계속해보자.";
  } catch (error) {
    console.error("AI response generation error:", error);
    return "좋아, 계속 진행해보자!";
  }
}

/**
 * 랜덤 이벤트 생성 (타이머 트리거)
 */
function generateRandomEvent(
  theme: PartyTheme,
  scenario: { clues: string[] },
  config: { icon: string }
): string {
  const events: Record<PartyTheme, string[]> = {
    SCIENCE: [
      "⚡ 돌발 퀴즈! 이 화학 물질의 특성을 맞춰보세요.",
      "🔔 새로운 증거가 발견되었습니다! 모두 주목해주세요.",
      "💡 힌트: 범인은 과학실에 자주 드나들었습니다.",
    ],
    ECONOMY: [
      "📢 긴급 속보! 시장에 새로운 트렌드가 나타났습니다.",
      "⚠️ 경쟁사가 새로운 제품을 출시했습니다. 대응 전략을 세워보세요.",
      "💰 투자자 회의가 10분 후 시작됩니다. 발표를 준비하세요.",
    ],
    HISTORY: [
      "📜 새로운 문헌이 발견되었습니다! 이것이 역사를 바꿀 수 있을까요?",
      "⏰ 타임 캡슐 발견! 과거의 메시지를 해독해보세요.",
      "🏛️ 역사학자의 힌트: 날씨 기록을 참고해보세요.",
    ],
  };

  const themeEvents = events[theme];
  return themeEvents[Math.floor(Math.random() * themeEvents.length)];
}
