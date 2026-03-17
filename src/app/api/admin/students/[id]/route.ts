import { NextRequest, NextResponse } from "next/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface ChatMessage {
  id: string;
  role: "student" | "ai";
  content: string;
  timestamp: string;
}

// Mock 대화 내역 생성
function generateMockChatHistory(): ChatMessage[] {
  const conversations = [
    { role: "ai" as const, content: "안녕! 오늘 어떤 이야기를 나눠볼까?" },
    { role: "student" as const, content: "안녕하세요! 오늘 배울 내용이 궁금해요." },
    { role: "ai" as const, content: "좋아! 오늘은 정말 흥미로운 주제야. 먼저 네가 어떤 것에 관심이 있는지 말해줄래?" },
    { role: "student" as const, content: "저는 과학에 관심이 많아요. 특히 우주에 대해서요." },
    { role: "ai" as const, content: "우와, 우주! 정말 멋진 관심사야. 우주에서 가장 신기한 게 뭐라고 생각해?" },
    { role: "student" as const, content: "블랙홀이요! 빛도 빠져나올 수 없다는 게 신기해요." },
    { role: "ai" as const, content: "맞아, 블랙홀은 정말 신비로운 존재지. 그런데 왜 빛도 빠져나올 수 없을까? 네 생각을 말해줄래?" },
  ];

  const now = Date.now();
  return conversations.map((conv, index) => ({
    id: `msg-${index + 1}`,
    role: conv.role,
    content: conv.content,
    timestamp: new Date(now - (conversations.length - index) * 60000).toISOString(),
  }));
}

/**
 * 학생 상세 정보 API
 * GET /api/admin/students/:id
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Mock 상세 데이터
    const chatHistory = generateMockChatHistory();

    const aiAnalysis = {
      emotionalState: "긍정적",
      engagementLevel: Math.floor(Math.random() * 30) + 70,
      learningProgress: "순조로움",
      recommendations: [
        "현재 대화 흐름을 유지하며 심화 질문을 유도하세요",
        "학생의 호기심을 칭찬하며 동기부여를 해주세요",
        "다음 미션으로 자연스럽게 전환을 준비하세요",
      ],
    };

    return NextResponse.json({
      studentId: id,
      chatHistory,
      aiAnalysis,
    });
  } catch (error) {
    console.error("Student detail error:", error);
    return NextResponse.json(
      { error: "학생 상세 정보 조회 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

/**
 * 학생 행동 API (미션 완료, 대화 초기화 등)
 * POST /api/admin/students/:id
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case "complete_mission":
        console.log(`[Admin] Force completing mission for student ${id}`);
        return NextResponse.json({ success: true, message: "미션이 완료 처리되었습니다." });

      case "reset_conversation":
        console.log(`[Admin] Resetting conversation for student ${id}`);
        return NextResponse.json({ success: true, message: "대화가 초기화되었습니다." });

      case "send_feedback":
        console.log(`[Admin] Sending feedback to student ${id}:`, data?.message);
        return NextResponse.json({ success: true, message: "피드백이 전송되었습니다." });

      default:
        return NextResponse.json(
          { error: "알 수 없는 액션입니다." },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Student action error:", error);
    return NextResponse.json(
      { error: "작업 수행 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
