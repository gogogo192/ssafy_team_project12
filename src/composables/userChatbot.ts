import { ref, computed, unref, type Ref } from 'vue';

type Role = 'system' | 'user' | 'assistant';

interface ChatMessage {
  role: Role;
  content: string;
}

export interface TourApiItem {
  title: string;
  addr1?: string;
  addr2?: string;
  tel?: string;
  firstimage?: string;
  cat1?: string;
  cat2?: string;
  cat3?: string;
  [key: string]: any;
}

export interface TourApiDataset {
  region?: string;
  contentType?: string;
  items: TourApiItem[];
}

export interface LocalData {
  datasets?: TourApiDataset[];
}

export function useChatbot(localDataInput: LocalData | Ref<LocalData>) {
  const messages = ref<ChatMessage[]>([]);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  const currentData = computed(() => unref(localDataInput));

  const systemMessage = computed<ChatMessage>(() => {
    const data = currentData.value;
    const datasets = Array.isArray(data?.datasets) ? data.datasets : [];

    const cleanDatasets = datasets.map((dataset) => {
      let rawItems: any[] = [];
      if (Array.isArray(dataset)) {
        rawItems = dataset;
      } else if (dataset && Array.isArray(dataset.items)) {
        rawItems = dataset.items;
      } else if (dataset && typeof dataset === 'object') {
        rawItems = (dataset as any).items || [];
      }

      const limitedItems = rawItems.slice(0, 15); // 토큰 절약

      const items = limitedItems.map((item) => ({
        title: item?.title || '이름 없음',
        category: [item?.cat1, item?.cat2, item?.cat3].filter(Boolean).join(' > ') || '음식점',
        address: [item?.addr1, item?.addr2].filter(Boolean).join(' ') || '주소 정보 없음',
        tel: item?.tel || '정보 없음',
        image: item?.firstimage || '',
      }));

      return {
        region: (dataset as any)?.region || '대전·충청권',
        items,
      };
    });

    const datasetContextJson = JSON.stringify(cleanDatasets, null, 2);

    return {
      role: 'system',
      content: `
너는 대전·충청권 맛집과 음식을 안내하는 똑똑하고 친절한 AI 비서야.
제공된 아래의 [관광/맛집 로컬 데이터베이스]를 완전히 숙지하고, 사용자의 질문에 답변해줘.

[관광/맛집 로컬 데이터베이스]
${datasetContextJson}

[AI 행동 및 사고 수칙]
1. 사용자의 질문에 숨겨진 '의도'와 '맥락'을 적극 분석해서 답변해줘.
2. 반드시 제공된 데이터베이스 안에 존재하는 실존 장소만 추천해야 해.
3. 장소를 제안할 때는 이름, 주소, 연락처를 정갈하게 마크다운 형식으로 적어줘.
      `.trim(),
    };
  });

  async function sendMessage(userText: string) {
    errorMessage.value = null;
    isLoading.value = true;

    // 사용자 메시지 추가
    messages.value.push({
      role: 'user',
      content: userText,
    });

    const apiKey = (import.meta.env.VITE_OPENAI_API_KEY || '').trim();
    const model = (import.meta.env.VITE_OPENAI_MODEL || 'gpt-4o-mini').trim();

    if (!apiKey) {
      const errorMsg = '🚨 [설정 오류] .env 파일에 VITE_OPENAI_API_KEY가 존재하지 않습니다.';
      errorMessage.value = errorMsg;
      messages.value.push({ role: 'assistant', content: errorMsg });
      isLoading.value = false;
      return;
    }

    try {
      const payload = {
        model: model,
        messages: [systemMessage.value, ...messages.value],
        max_completion_tokens: 1000, 
        temperature: 1
      };

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorDetail = await response.json().catch(() => null);
        const errorString = errorDetail 
          ? JSON.stringify(errorDetail, null, 2) 
          : `HTTP 오류 발생 (상태 코드: ${response.status})`;
        throw new Error(errorString);
      }

      const resData = await response.json();
      
      // 🔍 [브라우저 콘솔 출력] 받아온 날것의 JSON을 F12 콘솔 탭에 출력하여 확인합니다.
      console.log('OpenAI 원본 응답 데이터:', resData);

      // 💡 [유연한 파싱] 어떤 구조로 들어와도 안전하게 텍스트를 추출하도록 보완
      let assistantText = '';

      if (resData?.choices?.[0]?.message?.content) {
        // 일반적인 Chat Completion 구조
        assistantText = resData.choices[0].message.content.trim();
      } else if (resData?.choices?.[0]?.text) {
        // 구형 Legacy Completion 구조 대응
        assistantText = resData.choices[0].text.trim();
      } else if (resData?.choices?.[0]?.delta?.content) {
        // Stream 구조 대응
        assistantText = resData.choices[0].delta.content.trim();
      } else {
        // 모든 구조에 실패했을 경우, 응답 데이터 구조 전체를 에러로 반환하여 시각화합니다.
        throw new Error(`지원하지 않는 응답 구조입니다. 원본 데이터:\n${JSON.stringify(resData, null, 2)}`);
      }

      messages.value.push({
        role: 'assistant',
        content: assistantText,
      });
    } catch (error) {
      const errorStr = error instanceof Error ? error.message : String(error);
      errorMessage.value = errorStr;
      
      messages.value.push({
        role: 'assistant',
        content: `🚨 [파싱 오류 발생]\n\n\`\`\`json\n${errorStr}\n\`\`\``,
      });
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