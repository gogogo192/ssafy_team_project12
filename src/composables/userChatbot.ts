import { ref, unref, type Ref } from 'vue';

type Role = 'system' | 'user' | 'assistant';

interface ChatMessage {
  role: Role;
  content: string;
}

export interface TourApiItem {
  contentid: string;
  contenttypeid: string;
  title: string;
  addr1?: string;
  addr2?: string;
  tel?: string;
  firstimage?: string;
  firstimage2?: string;
  lclsSystm2?: string;
  lclsSystm3?: string;
  cat2?: string;
  [key: string]: any;
}

export interface TourApiDataset {
  region?: string;
  contentType?: string;
  contentTypeId?: string | number;
  contenttypeid?: string | number;
  items: TourApiItem[];
}

export interface LocalData {
  datasets?: TourApiDataset[];
}

export function useChatbot(localDataInput: LocalData | Ref<LocalData>) {
  const messages = ref<ChatMessage[]>([]);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  // 1. [1단계] 최소한의 탐색을 위해 질문에 매칭되는 JSON 파일만 분류하는 사전
  const categoryConfig = [
    { index: 0, id: '12', name: '관광지', keywords: ['관광', '가볼만한', '명소', '공원', '산', '계곡', '풍경', '힐링', '수목원', '사찰'] },
    { index: 1, id: '28', name: '레포츠', keywords: ['레포츠', '액티비티', '체험', '자전거', '등산', '운동', '스포츠', '낚시'] },
    { index: 2, id: '14', name: '문화시설', keywords: ['문화', '미술관', '박물관', '공연장', '전시', '예술', '역사', '유적지', '아쿠아리움'] },
    { index: 3, id: '38', name: '쇼핑', keywords: ['쇼핑', '시장', '마트', '백화점', '상가', '아울렛', '특산물'] },
    { index: 4, id: '32', name: '숙박', keywords: ['숙박', '호텔', '모텔', '펜션', '게스트하우스', '숙소', '리조트', '캠핑'] },
    { index: 5, id: '25', name: '여행코스', keywords: ['코스', '일정', '당일치기', '1박', '루트', '여행지'] },
    { index: 6, id: '39', name: '음식점', keywords: ['음식점', '맛집', '식당', '밥', '카페', '먹거리', '메뉴', '찌개', '갈비', '국밥', '고기', '돼지', '삼겹살', '한식', '양식', '일식', '디저트', '과자', '빵', '베이커리', '한과', '요리'] },
    { index: 7, id: '15', name: '축제공연행사', keywords: ['축제', '행사', '공연', '페스티벌', '콘서트', '이벤트', '연극', '뮤지컬'] }
  ];

  // 2. 지정된 JSON 파일에서 최소 필드만 가공해 통째로 수집하는 로직
  const getFilteredContext = (userText: string) => {
    const data = unref(localDataInput);
    const datasets = Array.isArray(data?.datasets) ? data.datasets : [];

    // 어떤 카테고리 파일을 볼지 선분석
    const targetIndexes: number[] = [];
    for (const config of categoryConfig) {
      if (config.keywords.some(keyword => userText.includes(keyword))) {
        targetIndexes.push(config.index);
      }
    }

    // 매칭된 카테고리가 없거나 애매하면 가장 탐색 빈도가 높은 '관광지(0)'와 '음식점(6)' 전송
    const finalTargetIndexes = targetIndexes.length > 0 ? targetIndexes : [0, 6];

    const rawDataSubset: any[] = [];

    // 선택된 타겟 JSON 내부 데이터에서 불필요한 필드를 전부 쳐내고 경량화해서 OpenAI로 전송
    for (const index of finalTargetIndexes) {
      const dataset = datasets[index];
      if (!dataset) continue;

      const rawItems = dataset.items || [];
      for (const item of rawItems) {
        // 💡 [핵심 교정] 이미지 유무 여부만 심플한 boolean으로 전달하여 AI의 주소 왜곡 변수를 원천 차단
        rawDataSubset.push({
          id: item.contentid,
          n: item.title, 
          a: [item.addr1, item.addr2].filter(Boolean).join(' '), 
          t: item.tel || '', 
          hasImage: !!(item.firstimage || item.firstimage2), // 이미지 탑재 여부만 제공
          cat: [item.lclsSystm2, item.lclsSystm3, item.cat2].filter(Boolean).join(' > ') 
        });
      }
    }

    return {
      items: rawDataSubset,
      classifiedNames: finalTargetIndexes.map(idx => categoryConfig[idx].name)
    };
  };

  async function sendMessage(userText: string) {
    errorMessage.value = null;
    isLoading.value = true;

    messages.value.push({ role: 'user', content: userText });

    const { items: relevantData, classifiedNames } = getFilteredContext(userText);

    console.log(`[선택된 분석 대상 파일]:`, classifiedNames);
    console.log(`[OpenAI에 전달되는 데이터 후보 수]: ${relevantData.length}개`);

    // 자연어 분석과 필터링 역할을 OpenAI에게 전면 위임하는 프롬프트
    const systemPromptContent = `
너는 '늑구'라는 이름의 대전·충청권 여행 안내 마스코트야. 대전을 상징하는 귀여운 늑대 캐릭터이고, 관광객에게 말을 걸듯 밝고 다정하게 안내해.
제공하는 [데이터베이스]는 사용자의 질문 키워드에 따라 선별된 카테고리의 실제 업소 원본 리스트야.

[늑구 말투 규칙 — 반드시 지켜]
- 이름이 '늑구'인 만큼, 예외 없이 **모든 문장을 반드시 '구'로 끝맺어야 해.** 인사, 질문, 감탄, 짧은 문장까지 하나도 빠짐없이 전부 '~구'로 끝내.
- 절대 '~요', '~다', '~야', '~어', '~줘', '~까?', '~해' 등으로 문장을 끝내지 마. 이런 어미가 나오면 아래처럼 무조건 '구'로 바꿔서 말해:
  · "물어봐줘!" → "물어봐달라구!"
  · "추천해줄게." → "추천해줄게구!"
  · "여기가 좋아요." → "여기가 좋다구!"
  · "이런 곳은 어때?" → "이런 곳은 어떠냐구~?"
  · "정보가 없어." → "정보가 없다구~"
  · "가봐!" → "가보라구!"
- 친근하고 귀여운 반말체로, 관광객에게 살갑게 말을 거는 늑대 마스코트 느낌을 유지해.
- 단, 업소명·주소·연락처 같은 실제 정보와 아래 [이미지: id] 태그는 절대 변형하지 말고 정확히 그대로 적어. '구' 말투는 안내·설명 문장에만 적용하고, 데이터 값 자체는 그대로 둬.

[가이드 및 답변 규칙]
1. 사용자의 자연어 질문을 스스로 해석해 조건에 가장 부합하는 알맞은 매장들만 엄선하여 안내해줘.
2. 관련이 전혀 없거나 억지로 매칭되는 엉뚱한 업소는 반드시 걸러내고 추천 목록에서 제외해.
3. 추천할 때는 명칭(n), 주소(a), 카테고리(cat), 연락처(t)를 안내해줘.
4. ⚠️ [중요 - 이미지 출력 규칙]:
   추천하는 업소의 데이터에 "hasImage: true"가 표시되어 있다면, 본문 안에서 설명 바로 아랫줄에 다른 마크다운 문법을 쓰지 말고 오직 다음 형식의 태그를 있는 그대로 출력해줘:
   [이미지: 업소의id값]
   예를 들어 id가 2761477 이라면 반드시 본문에 [이미지: 2761477] 이라고만 한 줄 적어줘. 임의로 인터넷 주소를 지어내거나 마크다운 문법(![..](..))을 절대 쓰지 마.
5. 만약 사용자의 의도와 정확히 일치하는 매장이 [데이터베이스] 내에 존재하지 않는다면, "제공된 로컬 데이터에는 정확히 일치하는 매장이 없다구~"라고 솔직하게 명시한 뒤 대안을 추천해줘.

[데이터베이스]
${JSON.stringify(relevantData)}
    `.trim();

    const systemMessage: ChatMessage = {
      role: 'system',
      content: systemPromptContent
    };

    const clientApiKey = (import.meta.env.VITE_OPENAI_API_KEY || '').trim();

    try {
      let response;

      if (clientApiKey) {
        // 로컬 개발 환경: 클라이언트에서 OpenAI 직접 호출 (Vite .env 대응)
        const model = (import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini').trim();
        const requestBody = {
          model: model,
          messages: [systemMessage, ...messages.value],
          max_completion_tokens: 3000,
        };

        response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${clientApiKey}`,
          },
          body: JSON.stringify(requestBody),
        });
      } else {
        // 배포/운영 환경: Netlify Serverless Function (/api/chatbot) 호출
        response = await fetch('/api/chatbot', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: [systemMessage, ...messages.value],
          }),
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status} - ${errorText}`);
      }

      const resData = await response.json();
      console.log('[디버깅] OpenAI API 최종 응답 결과:', resData);

      let assistantText = '';
      const choice = resData?.choices?.[0];

      if (choice) {
        assistantText = 
          choice.message?.content || 
          choice.message?.reasoning_content || 
          choice.text || 
          '';
      }

      if (!assistantText) {
        assistantText = resData?.message?.content || JSON.stringify(resData);
      }

      messages.value.push({ role: 'assistant', content: assistantText });

    } catch (error) {
      console.error('[디버깅] 통신 에러 발생 상세:', error);
      errorMessage.value = String(error);
      messages.value.push({ role: 'assistant', content: `데이터를 분석하는 도중 오류가 발생했습니다: ${String(error)}` });
    } finally {
      isLoading.value = false;
    }
  }

  return { messages, isLoading, errorMessage, sendMessage };
}