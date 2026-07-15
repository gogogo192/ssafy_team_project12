// useChatbot 내부 혹은 별도 파일로 분리
export function useChatHistory() {
  const saveHistory = (messages: any[]) => {
    localStorage.setItem('chat_history', JSON.stringify(messages));
  };

  const loadHistory = () => {
    const saved = localStorage.getItem('chat_history');
    return saved ? JSON.parse(saved) : [];
  };

  return { saveHistory, loadHistory };
}