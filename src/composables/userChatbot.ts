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

  // 대전 충청 주요 지역 키워드 사전 추출용
  const regionKeywords = ['유성', '서구', '중구', '동구', '대덕', '옥천', '청주', '천안', '아산', '공주', '부여', '보령', '태안', '제천', '충주'];

  const getFilteredContext = (userText: string) => {
    const data = unref(localDataInput);
    const datasets = Array.isArray(data?.datasets) ? data.datasets : [];

    const targetIndexes: number[] = [];
    for (const config of categoryConfig) {
      if (config.keywords.some(keyword => userText.includes(keyword))) {
        targetIndexes.push(config.index);
      }
    }

    const finalTargetIndexes = targetIndexes.length > 0 ? targetIndexes : [0, 6];

    // 사용자의 입력에서 지역 키워드를 감지하여 1차 클라이언트 필터링 준비
    const matchedRegion = regionKeywords.find(reg => userText.includes(reg)) || '';

    const rawDataSubset: any[] = [];

    for (const index of finalTargetIndexes) {
      const dataset = datasets[index];
      if (!dataset) continue;

      const rawItems = dataset.items || [];
      for (const item of rawItems) {
        const addr = item.addr1 || '';
        const title = item.title || '';

        // 💡 [개선] 사용자가 지역(예: 유성)을 언급한 경우, 관련 지역 정보가 주소나 제목에 묻어나는 것들만 먼저 필터링
        if (matchedRegion && !addr.includes(matchedRegion) && !title.includes(matchedRegion)) {
          continue; 
        }

        // 💡 [키값 다이어트]: 키 이름을 단 한 글자형태로 변경하고 value도 단순화하여 토큰 완전 절감
        rawDataSubset.push({
          i: item.contentid,              // id
          n: title,                       // name
          a: addr,                        // address
          t: item.tel || '',              // tel
          img: item.firstimage || item.firstimage2 ? 1 : 0 // hasImage 여부를 숫자 1/0으로 전송 (3바이트 소모)
        });
      }
    }

    // 데이터가 너무 방대하면 상위 30개로 제약하여 비용 한계선 보장
    const limitedData = rawDataSubset.slice(0, 35);

    return {
      items: limitedData,
      classifiedNames: finalTargetIndexes.map(idx => categoryConfig[idx].name)
    };
  };

  async function sendMessage(userText: string) {
    errorMessage.value = null;
    isLoading.value = true;

    // 1. 순수한 사용자 질문만 먼저 히스토리에 푸시
    messages.value.push({ role: 'user', content: userText });

    // 2. 이번 질문에 최적화된 1차 필터링 데이터 추출 (키값 1글자 압축 버전)
    const { items: relevantData, classifiedNames } = getFilteredContext(userText);

    console.log(`[선택된 분석 대상 파일]:`, classifiedNames);
    console.log(`[OpenAI에 전달되는 데이터 후보 수]: ${relevantData.length}개`);

    // 3. 다이어트가 적용된 시스템 프롬프트 (한글 어휘 최소화)
    const systemPromptContent = `
너는 대전·충청 가이드 마스코트 '늑구'구. 다정한 귀여운 늑대구.
모든 문장은 반드시 '구'로만 끝내야 하구! ('~요', '~다', '~어' 사용 금지구)

[가이드 및 답변 규칙]
1. DB에서 조건에 부합하는 매장만 골라 알려달라구.
2. 매장 추천 시 정보(명칭 n, 주소 a, 연락처 t)를 친절히 가이드해주구.
3. ⚠️ [이미지 규칙]: "img: 1"인 매장은 반드시 다음 태그를 한 줄 단독으로 본문에 적어달라구: [이미지: i값] (예: [이미지: 2761477]). 마크다운 문법은 사용 금지구!
4. DB에 원하는 매장이 없다면 "로컬 데이터에 일치하는 매장이 없다구~"라고 말한 뒤 대안을 추천해달라구.

[데이터베이스]
${JSON.stringify(relevantData)}
    `.trim();

    // 💡 [핵심 최적화]: API에 보낼 히스토리 조립
    // 과거 전송되었던 구버전 [데이터베이스]가 축적된 시스템 메시지를 일절 포함하지 않고,
    // 이번 요청용 최신 단발성 system 프롬프트 1개만 앞에 붙여 빌드합니다.
    const cleanHistory = messages.value.filter(msg => msg.role !== 'system');
    const systemMessage: ChatMessage = {
      role: 'system',
      content: systemPromptContent
    };

    const clientApiKey = (import.meta.env.VITE_OPENAI_API_KEY || '').trim();

    try {
      let response;

      if (clientApiKey) {
        const model = (import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini').trim();
        const requestBody = {
          model: model,
          // 💡 오직 단 하나의 신규 systemMessage와 순수한 대화 누적 기록만 전달! (토큰 기하급수적 절감)
          messages: [systemMessage, ...cleanHistory],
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
        response = await fetch('/api/chatbot', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: [systemMessage, ...cleanHistory],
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

      // 4. 화면용 히스토리 목록에는 텍스트 결과만 안전하게 기록 보존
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