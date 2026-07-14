import { ref, computed } from 'vue';

type Role = 'system' | 'user' | 'assistant';

interface ChatMessage {
  role: Role;
  content: string;
}

export interface LocalData {
  attractions?: Record<string, unknown>[];
  festivals?: Record<string, unknown>[];
  restaurants?: Record<string, unknown>[];
  communityPosts?: Record<string, unknown>[];
  [key: string]: unknown;
}

export function useChatbot(localData: LocalData) {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  const messages = ref<ChatMessage[]>([]);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  const hasApiKey = Boolean(apiKey);

  const systemMessage = computed<ChatMessage>(() => ({
    role: 'system',
    content: buildSystemPrompt(localData),
  }));

  function buildSystemPrompt(data: LocalData) {
    const sections = [
      { name: '관광지 정보', items: data.attractions },
      { name: '축제 일정', items: data.festivals },
      { name: '모범 음식점 위치', items: data.restaurants },
      { name: '커뮤니티 게시글 목록', items: data.communityPosts },
    ]
      .filter((section) => section.items && section.items.length > 0)
      .map(
        (section) =>
          `${section.name}:\n${JSON.stringify(section.items, null, 2)}`
      )
      .join('\n\n');

    return `
너는 지역 관광 안내 AI 비서야.
아래에 제공된 로컬 JSON 데이터만 참고해서 답변해줘.
제공된 데이터에 없는 정보는 절대 추론해서 말하지 말고,
정중하게 "제공된 데이터에는 해당 정보가 없습니다"라고 답해줘.

제공된 로컬 데이터:
${sections}

질문이 들어오면 다음과 같이 처리해줘:
- 관광지 추천: 관광지 정보에서 관련 지역/테마를 찾아 답변
- 축제 일정: 축제 일정 데이터를 기반으로 이번 달 또는 요청된 기간의 일정을 제공
- 맛집 위치: 음식점 데이터를 위치 중심으로 안내
- 커뮤니티 검색: 커뮤니티 게시글 목록에서 키워드가 포함된 글을 찾아 요약
- 요청에 맞는 데이터가 없으면 그대로 없다고 응답

대화의 맥락을 유지하고, 이전 대화 내용을 고려하여 자연스럽게 답변해줘.
    `.trim();
  }

  function buildUserPrompt(userText: string) {
    return `
다음 질문에 대해 로컬 데이터에서 가장 적절한 항목을 찾아 답변해줘.
사용자 질문: "${userText}"

- 질문 의도에 따라 관광지, 축제, 맛집, 커뮤니티 게시글 중 맞는 데이터를 사용
- 데이터 기반으로만 답변하고, 제공되지 않은 내용은 모른다고 말함
- 응답이 길어질 때는 핵심 정보를 먼저 제시
    `.trim();
  }

  async function sendMessage(userText: string) {
    if (!hasApiKey) {
      const msg = '[OpenAI API 오류] VITE_OPENAI_API_KEY가 설정되지 않았습니다.';
      console.error(msg);
      errorMessage.value = msg;
      return;
    }

    errorMessage.value = null;
    isLoading.value = true;

    const userMessage: ChatMessage = {
      role: 'user',
      content: buildUserPrompt(userText),
    };
    messages.value.push(userMessage);

    const payload = {
      model: 'gpt-4o-mini',
      messages: [systemMessage.value, ...messages.value],
      temperature: 0.2,
      max_tokens: 800,
    };

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API 요청 실패: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      const assistantText =
        data?.choices?.[0]?.message?.content?.trim() ??
        '죄송합니다. 응답을 생성하는 중 문제가 발생했습니다.';

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: assistantText,
      };
      messages.value.push(assistantMessage);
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