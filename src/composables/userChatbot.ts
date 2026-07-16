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

  // 1. 💡 [1단계] 최소한의 탐색을 위해 질문에 매칭되는 JSON 파일만 분류하는 사전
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

  // 2. 💡 지정된 JSON 파일에서 최소 필드만 가공해 통째로 수집하는 로직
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
        rawDataSubset.push({
          id: item.contentid,
          n: item.title, // 장소명 (자연어 검색 대상)
          a: [item.addr1, item.addr2].filter(Boolean).join(' '), // 주소 (지역 자연어 검색 대상)
          t: item.tel || '', // 전화번호
          i: item.firstimage || '', // 대표 이미지 (답변 출력을 위한 데이터 보관)
          cat: [item.lclsSystm2, item.lclsSystm3, item.cat2].filter(Boolean).join(' > ') // 분류 정보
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

    // 1단계 & 2단계: 최적 타겟팅된 파일의 경량 데이터베이스 확보
    const { items: relevantData, classifiedNames } = getFilteredContext(userText);

    console.log(`[선택된 분석 대상 파일]:`, classifiedNames);
    console.log(`[OpenAI에 전달되는 데이터 후보 수]: ${relevantData.length}개`);

    // 💡 [핵심] 자연어 분석과 필터링 역할을 OpenAI에게 전면 위임하는 프롬프트
    const systemPromptContent = `
너는 대한민국 대전·충청권의 가이드 AI야.
제공하는 [데이터베이스]는 사용자의 질문 키워드에 따라 선별된 카테고리의 실제 업소 원본 리스트야.

[가이드 및 답변 규칙]
1. 사용자의 자연어 질문(예: "돼지고기 맛집 추천해줘", "유성 근처 공원")을 스스로 해석해.
2. 질문에서 핵심 의도(예: 돼지고기/삼겹살/갈비/목살 등 고기 메뉴)와 지역(예: 유성, 청주 등)을 파악한 뒤, 제공된 [데이터베이스] 내부의 이름(n)과 주소(a), 상세분류(cat)를 자연어 검색하듯 꼼꼼하게 비교해서 조건에 가장 부합하는 알맞은 매장들만 엄선하여 안내해줘.
3. 관련이 전혀 없거나 억지로 매칭되는 엉뚱한 업소(예: 돼지고기를 찾는데 '장어집'이나 '염소집')는 반드시 걸러내고 추천 목록에서 제외해.
4. 추천할 때는 명칭(n), 주소(a), 카테고리(cat), 연락처(t)를 다정하고 정갈하게 안내하고, 이미지 URL(i)이 비어있지 않다면 반드시 마크다운 이미지 문법(![이미지](URL))으로 본문에 삽입해줘.
5. 만약 사용자의 의도와 정확히 일치하는 매장이 [데이터베이스] 내에 존재하지 않는다면, 억지로 유사 데이터를 끼워 맞추지 말고 "제공된 로컬 데이터에는 정확히 일치하는 매장이 없다"고 먼저 투명하게 언급해줘. 그 뒤에 네가 평소에 대전·충청권에 대해 축적하고 있는 정확한 외부 지식(예: 대전 삼겹살 명가, 성심당 등 진짜 유명한 곳)을 꺼내서 상세히 추천과 방문 팁을 전해줘.

[데이터베이스]
${JSON.stringify(relevantData)}
    `.trim();

    const systemMessage: ChatMessage = {
      role: 'system',
      content: systemPromptContent
    };

    const apiKey = (import.meta.env.VITE_OPENAI_API_KEY || '').trim();
    const model = (import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini').trim();

    if (!apiKey) {
      const err = 'API Key가 누락되었습니다. .env 설정을 확인하세요.';
      errorMessage.value = err;
      messages.value.push({ role: 'assistant', content: err });
      isLoading.value = false;
      return;
    }

    try {
      const requestBody = {
        model: model,
        messages: [systemMessage, ...messages.value],
        max_completion_tokens: 3000, 
      };

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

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