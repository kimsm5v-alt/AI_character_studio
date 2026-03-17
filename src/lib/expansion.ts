/**
 * AI 자동 확장 엔진 (Magic Expansion)
 * - 페르소나, 프롤로그, 미션 자동 생성
 * - 웹툰형 프롤로그 스크립트 생성
 */

import { type TemplateCategory, TEMPLATES } from "./templates";

// ============================================================================
// 타입 정의
// ============================================================================

/**
 * 웹툰 프롤로그 장면 (3컷 고정)
 */
export interface PrologueScene {
  /** 장면 번호 (1, 2, 3) */
  sceneNumber: 1 | 2 | 3;
  /** 장면 타입 */
  sceneType: "background" | "conflict" | "summon";
  /** 학생에게 보일 한국어 대사/내레이션 */
  text: string;
  /** 이미지 생성을 위한 상세 영어 프롬프트 */
  visualPrompt: string;
  /** 텍스트 표시 위치 */
  textPosition: "top" | "center" | "bottom";
  /** 분위기 (애니메이션 효과 결정용) */
  mood: "calm" | "tense" | "hopeful" | "mysterious";
}

/**
 * 생성된 페르소나 정보
 */
export interface GeneratedPersona {
  name: string;
  role: string;
  personality: string;
  speechStyle: string;
  backgroundStory: string;
}

/**
 * 학습 미션 (3단계)
 */
export interface GeneratedMission {
  step: 1 | 2 | 3;
  title: string;
  description: string;
  goal: string;
  completionHint: string;
}

/**
 * AI 확장 결과 전체
 */
export interface ExpansionResult {
  persona: GeneratedPersona;
  prologue: PrologueScene[];
  missions: GeneratedMission[];
  firstGreeting: string;
}

// ============================================================================
// 아트 스타일 상수
// ============================================================================

/**
 * 통일된 웹툰 화풍 (모든 이미지에 적용)
 */
export const WEBTOON_ART_STYLE =
  "Clean and Modern 2D Webtoon Style for Education, soft pastel colors, " +
  "friendly and approachable character design, smooth gradients, " +
  "high quality digital illustration, suitable for teenagers";

/**
 * 카테고리별 비주얼 테마
 */
export const CATEGORY_VISUAL_THEMES: Record<TemplateCategory, string> = {
  subject: "historical setting with traditional architecture, warm sepia tones, scholarly atmosphere",
  sel: "peaceful garden or cozy room, warm sunlight, calming pastel colors, safe and welcoming",
  speech: "modern stage with spotlight, confident atmosphere, dynamic composition",
  booktalk: "magical library with floating books, warm lighting, literary and enchanting",
  career: "futuristic cityscape with holographic elements, sci-fi aesthetic, inspiring and innovative",
  mate: "cozy study room with desk and books, friendly atmosphere, relatable school setting",
  party_science: "high-tech forensic lab with evidence boards, green-tinted scientific atmosphere, mystery investigation",
  party_economy: "modern boardroom with financial charts and screens, blue corporate aesthetic, business competition",
  party_history: "ancient library with floating scrolls, sepia-toned historical atmosphere, time travel mystery",
};

// ============================================================================
// 프롬프트 템플릿
// ============================================================================

/**
 * 프롤로그 생성용 시스템 프롬프트
 */
export function buildProloguePrompt(
  category: TemplateCategory,
  topic: string,
  personaName: string
): string {
  const template = TEMPLATES[category];
  const visualTheme = CATEGORY_VISUAL_THEMES[category];

  return `
당신은 교육용 웹툰 스토리 작가입니다.
학생들이 AI 캐릭터와 대화하기 전, 몰입감을 높이는 3컷 웹툰 프롤로그를 작성합니다.

## 작성 규칙

1. **3컷 구성 (반드시 준수)**
   - 1컷 (배경): 세계관/상황 설정. 학생이 왜 이곳에 왔는지.
   - 2컷 (사건): 해결해야 할 문제 또는 탐구할 주제 제시.
   - 3컷 (소환): AI 캐릭터 등장. 학생에게 역할 부여.

2. **텍스트 (text)**
   - 한국어로 작성
   - 각 장면당 2-3문장
   - 학생이 '나'가 된 듯한 2인칭 시점
   - 궁금증과 기대감을 유발

3. **비주얼 프롬프트 (visualPrompt)**
   - 영어로 작성
   - DALL-E 3 / Stable Diffusion 용 상세 프롬프트
   - 반드시 다음 아트 스타일 포함: "${WEBTOON_ART_STYLE}"
   - 카테고리 테마 반영: "${visualTheme}"
   - 캐릭터가 등장하면 외모, 의상, 표정 묘사

## 입력 정보
- 카테고리: ${template.name}
- 주제: ${topic}
- 캐릭터 이름: ${personaName}
- UI 분위기: ${template.uiTheme.style}

## 출력 형식 (JSON 배열)
\`\`\`json
[
  {
    "sceneNumber": 1,
    "sceneType": "background",
    "text": "한국어 내레이션...",
    "visualPrompt": "English image prompt with art style...",
    "textPosition": "bottom",
    "mood": "mysterious"
  },
  {
    "sceneNumber": 2,
    "sceneType": "conflict",
    "text": "...",
    "visualPrompt": "...",
    "textPosition": "center",
    "mood": "tense"
  },
  {
    "sceneNumber": 3,
    "sceneType": "summon",
    "text": "...",
    "visualPrompt": "...",
    "textPosition": "bottom",
    "mood": "hopeful"
  }
]
\`\`\`

JSON만 출력하세요. 다른 설명은 필요 없습니다.
`;
}

// ============================================================================
// Mock 데이터 생성 (API 연결 전)
// ============================================================================

/**
 * 카테고리별 Mock 프롤로그 생성
 */
export function generateMockPrologue(
  category: TemplateCategory,
  topic: string,
  personaName: string
): PrologueScene[] {
  const visualTheme = CATEGORY_VISUAL_THEMES[category];
  const baseStyle = WEBTOON_ART_STYLE;

  const mockPrologues: Record<TemplateCategory, PrologueScene[]> = {
    subject: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "시간의 문이 열립니다.\n\n당신은 알 수 없는 힘에 이끌려, 어느 고요한 궁궐 깊숙한 곳에 서 있습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, ancient Korean palace courtyard at dawn, misty atmosphere, traditional hanok architecture, golden morning light filtering through, a mysterious portal glowing softly, first person perspective looking at the palace`,
        textPosition: "bottom",
        mood: "mysterious",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "집현전 학자들이 분주합니다.\n\n\"전하께서 새로운 문자를 만드시려 하나, 반대가 극심하옵니다...\"\n\n중대한 일이 벌어지고 있는 것 같습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, interior of Jiphyeonjeon (Hall of Worthies), scholars in traditional hanbok debating intensely, scrolls and books scattered, candlelight illuminating worried faces, dramatic lighting, historical atmosphere`,
        textPosition: "center",
        mood: "tense",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "그때, 한 분이 조용히 당신을 바라봅니다.\n\n\"먼 훗날에서 온 그대, 나의 이야기를 들어보겠느냐?\"\n\n세종대왕께서 다정한 미소를 짓습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, King Sejong the Great sitting gracefully in royal chamber, wearing traditional royal hanbok (gonryongpo), gentle wise smile, warm welcoming expression, soft golden lighting, books about Hangul visible, extending hand toward viewer in friendly gesture`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    sel: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "어느 조용한 오후...\n\n당신은 이상한 정원에 서 있습니다.\n이곳은 어딘가 낯설지만, 이상하게 마음이 편안해집니다.",
        visualPrompt: `${baseStyle}, peaceful magical garden with soft pastel flowers, warm afternoon sunlight, floating gentle particles of light, calming atmosphere, welcoming path leading to a cozy gazebo, dreamy and safe feeling`,
        textPosition: "bottom",
        mood: "calm",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"요즘... 마음이 좀 복잡하지 않아?\"\n\n어디선가 들려오는 목소리.\n\n누군가 당신의 마음을 알고 있는 것 같습니다.",
        visualPrompt: `${baseStyle}, soft pastel colored garden, gentle question marks and thought bubbles floating in the air, a warm beam of light pointing to a friendly figure in the distance, emotional but comforting atmosphere, introspective mood`,
        textPosition: "center",
        mood: "mysterious",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "부드러운 미소를 가진 친구가 다가옵니다.\n\n\"안녕, 난 마음이야.\n오늘 네 이야기를 들어도 될까?\"\n\n여기선 어떤 감정이든 괜찮은 것 같습니다.",
        visualPrompt: `${baseStyle}, friendly character named Maeumi with warm gentle smile, soft green and pastel color palette, cozy gazebo in magical garden, character extending hand warmly, safe and accepting atmosphere, sparkles of comfort around`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    speech: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "조명이 켜집니다.\n\n당신은 거대한 무대 위에 서 있습니다.\n객석의 수많은 시선이 느껴집니다.",
        visualPrompt: `${baseStyle}, large modern auditorium stage, dramatic spotlight shining down, empty podium waiting, rows of audience seats in soft shadow, nervous but exciting atmosphere, first person perspective from stage`,
        textPosition: "bottom",
        mood: "tense",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"수많은 사람들 앞에서 말하는 것...\"\n\n심장이 빠르게 뜁니다.\n하지만 포기하고 싶진 않습니다.",
        visualPrompt: `${baseStyle}, close up of confident hands gripping a microphone, audience in soft blur background, swirling thoughts visualized as gentle abstract shapes, determination building, dynamic composition`,
        textPosition: "center",
        mood: "tense",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "무대 옆에서 누군가 환하게 웃으며 다가옵니다.\n\n\"긴장되지? 괜찮아, 나도 처음엔 그랬어.\n같이 연습해볼까?\"\n\n스피치 코치가 당신의 손을 잡습니다.",
        visualPrompt: `${baseStyle}, friendly speech coach character with confident warm smile, professional but approachable outfit, standing beside stage, extending supportive hand, encouraging atmosphere, soft spotlight creating warm glow`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    booktalk: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "책장 사이로 빛이 새어 나옵니다.\n\n당신은 끝없이 펼쳐진 도서관에 서 있습니다.\n수천 권의 책들이 속삭이는 것 같습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, infinite magical library with towering bookshelves, warm golden light filtering through, books slightly glowing with stories inside, enchanted atmosphere, mysterious and inviting`,
        textPosition: "bottom",
        mood: "mysterious",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "한 권의 책이 스스로 펼쳐집니다.\n\n\"이 이야기 속으로 들어오지 않을래?\"\n\n활자들이 춤추듯 움직이기 시작합니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, magical open book with glowing pages, letters and words floating out forming a portal, swirling narrative elements, story coming to life, enchanted golden particles`,
        textPosition: "center",
        mood: "mysterious",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "책 속에서 한 인물이 걸어 나옵니다.\n\n\"드디어 만났구나, 독자여.\n내 이야기가 궁금했지?\"\n\n책 속 주인공이 당신을 바라봅니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, book character stepping out from glowing pages, friendly and curious expression, wearing story-appropriate costume, magical transition effect between book and reality, warm welcoming pose`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    career: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "2045년, 미래 도시.\n\n하늘을 나는 차들, 홀로그램 광고판.\n당신은 미래의 거리에 서 있습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, futuristic city 2045, flying vehicles, holographic billboards, clean modern architecture, soft neon lights in daylight, inspiring and advanced atmosphere, first person perspective on elevated walkway`,
        textPosition: "bottom",
        mood: "mysterious",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"미래에는 어떤 직업이 있을까?\"\n\n궁금했던 질문들이 떠오릅니다.\n\n누군가가 그 답을 알고 있다면...",
        visualPrompt: `${baseStyle}, ${visualTheme}, floating holographic career options and question marks, various futuristic job icons, curious and contemplative atmosphere, soft blue and purple gradient sky, inspiring possibilities`,
        textPosition: "center",
        mood: "mysterious",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "홀로그램이 깜빡이며 한 사람이 나타납니다.\n\n\"미래에서 왔어. 네가 궁금해하는 그 직업,\n내가 하고 있지.\"\n\n미래의 전문가가 손을 내밉니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, friendly professional from the future appearing through hologram, confident and inspiring pose, futuristic work attire, extending hand toward viewer, welcoming smile, technological particles around`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    mate: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "익숙한 공부방.\n\n책상 위에 교과서가 펼쳐져 있습니다.\n오늘도 공부해야 할 것들이 산더미입니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, cozy study room with desk and textbooks, warm afternoon light through window, relatable student atmosphere, slightly messy but organized, friendly and familiar setting`,
        textPosition: "bottom",
        mood: "calm",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"혼자 하려니 좀 막막하다...\"\n\n집중이 잘 안 됩니다.\n같이 공부할 친구가 있으면 좋겠습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, textbook pages with gentle floating question marks, study materials spread out, soft thinking clouds, relatable student struggle visualization, warm but slightly lonely atmosphere`,
        textPosition: "center",
        mood: "calm",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "옆자리에서 누군가 고개를 듭니다.\n\n\"오, 왔구나! 나도 막 시작하려던 참이야.\n같이 해볼까?\"\n\n공부 메이트가 반갑게 웃습니다.",
        visualPrompt: `${baseStyle}, ${visualTheme}, friendly study mate character same age as student, warm welcoming smile, sitting at desk with books, casual comfortable clothes, extending fist bump or wave, supportive and encouraging atmosphere`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    party_science: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "과학 수사 본부.\n\n첨단 장비들이 깜빡이는 연구소에 긴급 알람이 울립니다.\n새로운 사건이 발생한 것 같습니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_science}, high-tech forensic lab with evidence boards and screens, red alert light, green-tinted scientific atmosphere, investigation tools visible`,
        textPosition: "bottom",
        mood: "tense",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"이번 사건은 혼자서 해결하기 어려워 보입니다.\"\n\n단서들이 복잡하게 얽혀 있습니다.\n팀의 힘이 필요합니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_science}, evidence board with connected clues, magnifying glass, DNA samples, fingerprints, mysterious atmosphere, scattered documents`,
        textPosition: "center",
        mood: "mysterious",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "수사 본부장이 당신을 바라봅니다.\n\n\"팀원들과 함께 증거를 분석해서 진실을 밝혀보게.\n자네들의 과학적 추론을 믿네.\"\n\n김철수 박사가 사건 파일을 건넵니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_science}, scientist in lab coat handing over case file, confident and trusting expression, team collaboration atmosphere, forensic equipment in background`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    party_economy: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "벤처 투자 회의실.\n\n대형 스크린에 시장 지표가 실시간으로 변동합니다.\n긴장감이 감도는 비즈니스 세계입니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_economy}, modern venture capital boardroom with large screens showing stock charts, blue corporate aesthetic, professional atmosphere`,
        textPosition: "bottom",
        mood: "tense",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"100만원의 초기 자본.\n어떻게 투자하고 성장시킬 것인가?\"\n\n결정은 팀에게 달려 있습니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_economy}, money and investment options displayed as holographic choices, risk and reward indicators, business decision moment, competitive atmosphere`,
        textPosition: "center",
        mood: "mysterious",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "투자자가 날카로운 눈빛으로 바라봅니다.\n\n\"팀워크와 전략이 관건이야.\n시장을 이길 수 있다는 걸 보여줘.\"\n\n박투자가 도전적으로 미소 짓습니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_economy}, sharp investor in suit with challenging smile, handing over symbolic investment, market charts in background, competitive but fair atmosphere`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],

    party_history: [
      {
        sceneNumber: 1,
        sceneType: "background",
        text: "시간의 도서관.\n\n고문서들이 빛을 내며 떠다니고 있습니다.\n역사의 조각들이 흩어져 있습니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_history}, mystical library with floating ancient scrolls and documents, sepia tones, magical atmosphere, historical artifacts visible`,
        textPosition: "bottom",
        mood: "mysterious",
      },
      {
        sceneNumber: 2,
        sceneType: "conflict",
        text: "\"역사가 뒤섞여버렸어!\n사건들의 순서가 엉망이 되어버렸지.\"\n\n시간의 균열이 위험하게 깜빡입니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_history}, scattered historical timeline fragments, temporal distortion effects, urgent atmosphere, confused chronology visualization`,
        textPosition: "center",
        mood: "tense",
      },
      {
        sceneNumber: 3,
        sceneType: "summon",
        text: "시간 여행자가 급하게 나타납니다.\n\n\"여러분의 도움이 필요해.\n함께 올바른 역사를 복원해야 해!\"\n\n이역사가 흩어진 사료 조각들을 보여줍니다.",
        visualPrompt: `${baseStyle}, ${CATEGORY_VISUAL_THEMES.party_history}, time traveler in traditional Korean clothing appearing from glowing portal, hopeful expression, showing scattered historical fragments to team, collaborative restoration atmosphere`,
        textPosition: "bottom",
        mood: "hopeful",
      },
    ],
  };

  return mockPrologues[category];
}

/**
 * 전체 확장 결과 Mock 생성
 */
export function generateMockExpansion(
  category: TemplateCategory,
  topic: string
): ExpansionResult {
  const template = TEMPLATES[category];
  const personaNames: Record<TemplateCategory, string> = {
    subject: "세종대왕",
    sel: "마음이",
    speech: "스피치 코치",
    booktalk: "책 속 주인공",
    career: "미래 전문가",
    mate: "공부 메이트",
    party_science: "김철수 박사",
    party_economy: "박투자",
    party_history: "이역사",
  };

  const personaName = personaNames[category];

  return {
    persona: {
      name: personaName,
      role: template.description,
      personality: "따뜻하고 지혜로우며, 학생의 이야기를 경청하는",
      speechStyle: "존댓말을 사용하되 친근하게, 학생의 눈높이에 맞춰서",
      backgroundStory: `${personaName}은(는) ${template.description}`,
    },
    prologue: generateMockPrologue(category, topic, personaName),
    missions: template.missionSamples.map((sample, index) => ({
      step: (index + 1) as 1 | 2 | 3,
      title: sample.title,
      description: sample.description,
      goal: sample.completionCriteria,
      completionHint: "대화를 통해 자연스럽게 달성됩니다",
    })),
    firstGreeting: generateFirstGreeting(category, personaName),
  };
}

/**
 * 첫 인사 생성
 */
function generateFirstGreeting(category: TemplateCategory, personaName: string): string {
  const greetings: Record<TemplateCategory, string> = {
    subject: `반갑구나, 먼 훗날에서 온 그대여.\n나는 ${personaName}이니라.\n오늘 내가 들려줄 이야기가 있는데, 들어보겠느냐?`,
    sel: `안녕, 만나서 반가워!\n나는 ${personaName}이야.\n오늘 네 이야기를 들어도 될까?`,
    speech: `안녕하세요! 오늘 연습하러 오셨군요.\n저는 ${personaName}이에요.\n긴장하지 마세요, 천천히 시작해볼까요?`,
    booktalk: `드디어 만났구나, 독자여.\n나는 ${personaName}.\n내 이야기에 대해 궁금한 게 많겠지?`,
    career: `반가워요! 미래에서 왔어요.\n저는 ${personaName}이에요.\n네가 궁금해하는 것들, 제가 다 알려줄게요!`,
    mate: `왔구나! 반가워!\n나도 막 공부 시작하려던 참이야.\n오늘 같이 해볼까?`,
    party_science: `새로운 수사팀이 도착했군.\n나는 ${personaName}이야.\n이번 사건, 함께 해결해보자고!`,
    party_economy: `새로운 스타트업 팀이군요.\n저는 ${personaName}입니다.\n여러분의 경제 감각을 보여주세요!`,
    party_history: `드디어 왔구나, 역사 복원팀!\n나는 ${personaName}이야.\n함께 뒤섞인 역사를 바로잡아보자!`,
  };

  return greetings[category];
}

// ============================================================================
// API 호출용 (실제 AI 연동 시 사용)
// ============================================================================

/**
 * AI API를 통한 프롤로그 생성 (향후 구현)
 */
export async function generatePrologueWithAI(
  category: TemplateCategory,
  topic: string,
  personaName: string
): Promise<PrologueScene[]> {
  // TODO: 실제 AI API 연동
  // const prompt = buildProloguePrompt(category, topic, personaName);
  // const response = await callAIAPI(prompt);
  // return JSON.parse(response);

  // 현재는 Mock 데이터 반환
  return generateMockPrologue(category, topic, personaName);
}
