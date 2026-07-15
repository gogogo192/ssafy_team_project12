import { ref, computed, unref, type Ref } from 'vue';

type Role = 'system' | 'user' | 'assistant';

interface ChatMessage {
  role: Role;
  content: string;
}

export interface TourApiItem {
  contentid: string;
  contenttypeid: string;
  title: string;
  addr1: string;
  addr2: string;
  zipcode: string;
  tel: string;
  mapx: string;
  mapy: string;
  mlevel: string;
  areacode: string;
  sigungucode: string;
  lDongRegnCd: string;
  lDongSignguCd: string;
  cat1: string;
  cat2: string;
  cat3: string;
  lclsSystm1: string;
  lclsSystm2: string;
  lclsSystm3: string;
  firstimage: string;
  firstimage2: string;
  cpyrhtDivCd: string;
  createdtime: string;
  modifiedtime: string;
}

export interface TourApiDataset {
  region: string;
  contentType: string;
  contentTypeId: string | number;
  total: number;
  items: TourApiItem[];
}

export interface LocalData {
  datasets?: TourApiDataset[];
  [key: string]: unknown;
}

export interface SendMessageOptions {
  apiKey?: string;
  model?: string;
}

const contentTypeMap: Record<string, string> = {
  '12': '관광지',
  '14': '문화시설',
  '15': '축제공연행사',
  '25': '여행코스',
  '28': '레포츠',
  '32': '숙박',
  '38': '쇼핑',
  '39': '음식점',
};

export function useChatbot(localDataInput: LocalData | Ref<LocalData> | (() => LocalData)) {
  const messages = ref<ChatMessage[]>([]);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  const currentData = computed(() => {
    if (typeof localDataInput === 'function') return localDataInput();
    return unref(localDataInput);
  });

  // LLM에게 전달할 시스템 프롬프트 (최종 답변용)
  function buildSystemPrompt(matchedItemsJson: string) {
    return `
너는 대전·충청권 관광 안내 AI 비서야.
아래 제공된 [필터링된 로컬 데이터]만을 바탕으로 사용자의 질문에 친절하고 정중하게 답변해줘.

[필터링된 로컬 데이터]:
${matchedItemsJson}

[답변 규칙]:
1. 제공된 데이터 내의 장소명(title), 주소(addr1), 전화번호(tel)를 기반으로 핵심 정보를 먼저 제시해줘.
2. 이미지(firstimage) 정보가 존재한다면 마크다운 이미지 태그(![이미지](url)) 형식으로 답변에 포함시켜 줘.
3. 만약 제공된 데이터가 비어있거나 매칭되는 것이 전혀 없다면, "제공된 데이터에는 해당 정보가 없습니다"라고 정중히 답해줘. 절대 허위 정보를 지어내지 마.
    `.trim();
  }

  // 💡 [핵심] 사용자의 질문을 검색 가능한 키워드로 변환하도록 요청하는 프롬프트
  function buildQueryAnalysisPrompt(userText: string) {
    return `
사용자의 질문을 분석하여, 로컬 데이터베이스에서 검색할 수 있는 "구체적인 단어(음식 종류, 장소 종류, 카테고리 등)"를 1개에서 최대 3개까지만 추출해줘.

예시:
- "고기가 먹고 싶어" -> 갈비, 삼겹살, 육류, 고기
- "따뜻하고 든든한 거 없을까?" -> 국밥, 탕, 찌개, 해장국
- "아이들과 갈 만한 곳" -> 박물관, 공원, 체험, 동물원
- "바다가 보고싶어" -> 해수욕장, 해변, 바다
- "대천 맛집" -> 대천, 음식점, 맛집

주의: 오직 쉼표(,)로 구분된 키워드 리스트만 답변해줘. 다른 군더더기 말은 절대 하지 마.
사용자 질문: "${userText}"
    `.trim();
  }

  // 로컬 데이터 필터링 함수 (추출된 키워드들을 기준으로 검색)
  function filterLocalDataByKeywords(keywords: string[]): TourApiItem[] {
    const datasets = Array.isArray(currentData.value.datasets) ? currentData.value.datasets : [];
    const allItems = datasets.flatMap((d) => d.items);

    if (keywords.length === 0) return [];

    // 키워드가 장소명, 주소, 혹은 카테고리 명에 포함되는지 대조
    return allItems.filter((item) => {
      const targetText = [
        item.title,
        item.addr1,
        item.addr2,
        item.cat1,
        item.cat2,
        item.cat3
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return keywords.some((kw) => targetText.includes(kw.toLowerCase()));
    });
  }

  // API 키가 없을 때 작동하는 단순 폴백 검색
  function buildFallbackReply(userText: string) {
    const normalized = userText.toLowerCase();
    const datasets = Array.isArray(currentData.value.datasets) ? currentData.value.datasets : [];

    // "고기" -> "갈비", "삼겹살" 등을 매핑해주는 최소한의 로컬 사전 구축
    const simpleSynonyms: Record<string, string[]> = {
      '고기': ['갈비', '삼겹살', '구이', '고깃집', '한우', '육류'],
      '따뜻': ['국밥', '탕', '찌개', '수제비', '칼국수', '국물'],
      '국물': ['국밥', '탕', '찌개', '칼국수', '짬뽕'],
      '해장': ['국밥', '해장국', '짬뽕'],
      '산책': ['공원', '수목원', '둘레길', '산'],
    };

    let searchKeywords = [normalized];
    for (const [key, synonyms] of Object.entries(simpleSynonyms)) {
      if (normalized.includes(key)) {
        searchKeywords = [...searchKeywords, ...synonyms];
      }
    }

    const matched = datasets.flatMap((dataset) =>
      dataset.items.filter((item) => {
        const haystack = [item.title, item.addr1, item.addr2, dataset.contentType]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return searchKeywords.some((kw) => haystack.includes(kw));
      })
    );

    if (matched.length === 0) {
      return `현재 로컬 데이터에서 "${userText}"와 관련된 항목을 찾지 못했습니다. OpenAI API를 연결하면 의미를 해석하여 더 자연스럽게 추천해 드릴 수 있습니다.`;
    }

    return `[로컬 검색 결과] 연관된 정보를 찾았습니다.\n${matched
      .slice(0, 5)
      .map((item) => `- ${item.title} | ${item.addr1 || '주소 없음'} | ${item.tel || '전화번호 없음'}`)
      .join('\n')}`;
  }

  async function sendMessage(userText: string, options: SendMessageOptions = {}) {
    errorMessage.value = null;
    isLoading.value = true;

    // 1. 화면 UI에 유저 질문 추가
    messages.value.push({
      role: 'user',
      content: userText,
    });

    const resolvedApiKey = (options.apiKey ?? import.meta.env.VITE_OPENAI_API_KEY ?? '').trim();
    const resolvedModel = (options.model ?? import.meta.env.VITE_OPENAI_MODEL ?? 'gpt-4o-mini').trim() || 'gpt-4o-mini';

    // API Key가 없는 경우 로컬 시노님(유의어) 폴백 작동
    if (!resolvedApiKey) {
      messages.value.push({
        role: 'assistant',
        content: buildFallbackReply(userText),
      });
      isLoading.value = false;
      return;
    }

    try {
      // 💡 [STEP 1] OpenAI에게 사용자의 의도(자연어)를 분석해 검색 키워드로 변환해 달라고 요청
      const analyzeResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resolvedApiKey}`,
        },
        body: JSON.stringify({
          model: resolvedModel,
          messages: [
            {
              role: 'user',
              content: buildQueryAnalysisPrompt(userText),
            },
          ],
          temperature: 0.1, // 정밀한 키워드 추출을 위해 온도를 대폭 낮춤
          max_tokens: 50,
        }),
      });

      if (!analyzeResponse.ok) {
        throw new Error('의도 분석 단계에서 OpenAI 요청에 실패했습니다.');
      }

      const analyzeData = await analyzeResponse.json();
      const rawKeywords = analyzeData?.choices?.[0]?.message?.content || '';
      
      // 쉼표로 분리하여 검색 키워드 배열 생성 (예: ["국밥", "탕", "찌개"])
      const keywords = rawKeywords
        .split(',')
        .map((k: string) => k.trim())
        .filter(Boolean);

      console.log('AI가 분석한 유저 의도 키워드:', keywords);

      // 💡 [STEP 2] 추출된 키워드를 바탕으로 로컬 JSON 데이터 필터링 진행
      const matchedItems = filterLocalDataByKeywords(keywords).slice(0, 10);
      const matchedItemsJson = JSON.stringify(matchedItems, null, 2);

      // 💡 [STEP 3] 필터링된 결과물만 컨텍스트에 담아서 최종 답변 생성 요청
      const finalSystemMessage: ChatMessage = {
        role: 'system',
        content: buildSystemPrompt(matchedItemsJson),
      };

      const finalResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resolvedApiKey}`,
        },
        body: JSON.stringify({
          model: resolvedModel,
          // 대화 흐름 유지를 위해 시스템 프롬프트(동적 생성)와 대화 내역 전체 전달
          messages: [finalSystemMessage, ...messages.value],
          temperature: 0.4,
          max_tokens: 1000,
        }),
      });

      if (!finalResponse.ok) {
        const errorText = await finalResponse.text();
        throw new Error(`최종 응답 생성 실패: ${finalResponse.status} ${errorText}`);
      }

      const finalData = await finalResponse.json();
      const assistantText = finalData?.choices?.[0]?.message?.content?.trim() || '죄송합니다. 응답을 가져오지 못했습니다.';

      messages.value.push({
        role: 'assistant',
        content: assistantText,
      });

    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : String(error);
      console.error('Chatbot error:', error);
    } finally {
      isLoading.value = false;
    }
  }

  return {
    messages,
    isLoading,
    errorMessage,
    sendMessage,
  };
}