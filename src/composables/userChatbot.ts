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
  lclsSystm1?: string;
  lclsSystm2?: string;
  lclsSystm3?: string;
  [key: string]: any;
}

export interface TourApiDataset {
  region: string;
  contentType: string;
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

  // 💡 [개선] 시스템 프롬프트: 데이터가 너무 많을 경우를 대비해 
  // 정보를 인덱싱하듯 압축하되, 식당명은 누락되지 않게 합니다.
  const systemMessage = computed<ChatMessage>(() => {
    const data = currentData.value;
    const datasets = Array.isArray(data?.datasets) ? data.datasets : [];

    const cleanDatasets = datasets.map((dataset) => {
      // 데이터가 20개 이상일 경우, 검색 효율을 위해 이름과 카테고리/주소 중심으로 압축
      const rawItems = (dataset as any).items || [];
      
      const items = rawItems.map((item: TourApiItem) => ({
        n: item.title, // 이름 (n)
        c: [item.lclsSystm2, item.lclsSystm3, item.cat2].filter(Boolean).join('>'), // 카테고리 (c)
        a: [item.addr1, item.addr2].filter(Boolean).join(' '), // 주소 (a)
        t: item.tel || '', // 연락처 (t)
        i: item.firstimage || '' // 이미지 (i)
      }));

      return {
        reg: dataset.region,
        type: dataset.contentType,
        list: items
      };
    });

    return {
      role: 'system',
      content: `
너는 대전·충청권 관광/맛집 가이드 AI야.
사용자가 특정 메뉴나 식당을 물어보면 제공된 [데이터베이스]를 철저히 검색해.
데이터는 JSON 형식이며 {n: 이름, c: 카테고리, a: 주소, t: 전화번호, i: 이미지} 형태로 구성되어 있어.

[검색 규칙]
1. 사용자가 언급한 단어(예: "갈비김치찌개")를 데이터의 이름(n) 뿐만 아니라 설명이나 맥락에서도 찾아야 해.
2. 만약 데이터셋에 정보가 있다면 절대 없다고 하지 마. 
3. 답변 시 [데이터베이스]에 있는 내용을 기반으로 이름, 분류, 주소, 연락처를 정갈하게 출력해.
4. 이미지가 있다면 ![이미지](URL) 형태로 포함해.

[데이터베이스]
${JSON.stringify(cleanDatasets)}
      `.trim(),
    };
  });

  async function sendMessage(userText: string) {
    errorMessage.value = null;
    isLoading.value = true;

    messages.value.push({ role: 'user', content: userText });

    const apiKey = (import.meta.env.VITE_OPENAI_API_KEY || '').trim();
    const model = (import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini').trim();

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: [systemMessage.value, ...messages.value],
          max_completion_tokens: 4000, 
        }),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const resData = await response.json();
      const assistantText = resData?.choices?.[0]?.message?.content || '응답을 생성하지 못했습니다.';

      messages.value.push({ role: 'assistant', content: assistantText });
    } catch (error) {
      errorMessage.value = String(error);
      messages.value.push({ role: 'assistant', content: '데이터 검색 중 오류가 발생했습니다.' });
    } finally {
      isLoading.value = false;
    }
  }

  return { messages, isLoading, errorMessage, sendMessage };
}