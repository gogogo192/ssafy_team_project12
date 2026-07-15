<script setup lang="ts">
import { ref } from 'vue';
import { passwordService } from '../utils/password';

interface Props {
  isOpen: boolean;
  storedPassword: string; // 저장된 암호화 비밀번호
  title?: string;
  actionText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: '비밀번호 확인',
  actionText: '확인'
});

const emit = defineEmits<{
  'confirm': [];
  'cancel': [];
}>();

const inputPassword = ref('');
const errorMessage = ref('');
const isLoading = ref(false);

const handleConfirm = async () => {
  errorMessage.value = '';
  
  if (!inputPassword.value.trim()) {
    errorMessage.value = '비밀번호를 입력하세요';
    return;
  }

  isLoading.value = true;
  
  // 비밀번호 검증
  if (passwordService.comparePassword(inputPassword.value, props.storedPassword)) {
    emit('confirm');
    resetModal();
  } else {
    errorMessage.value = '비밀번호가 일치하지 않습니다';
  }
  
  isLoading.value = false;
};

const handleCancel = () => {
  resetModal();
  emit('cancel');
};

const resetModal = () => {
  inputPassword.value = '';
  errorMessage.value = '';
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    handleConfirm();
  } else if (e.key === 'Escape') {
    handleCancel();
  }
};
</script>

<template>
  <div v-if="isOpen" class="modal-overlay" @click="handleCancel">
    <div class="modal-content" @click.stop>
      <h2 class="modal-title">{{ title }}</h2>
      
      <div class="modal-body">
        <p class="modal-message">이 작업을 수행하기 위해 비밀번호를 입력하세요</p>
        
        <input
          v-model="inputPassword"
          type="password"
          placeholder="비밀번호 입력"
          class="password-input"
          :class="{ error: errorMessage }"
          @keydown="handleKeyDown"
          autofocus
        />
        
        <p v-if="errorMessage" class="error-message">
          ⚠️ {{ errorMessage }}
        </p>
      </div>

      <div class="modal-actions">
        <button
          class="btn btn-cancel"
          @click="handleCancel"
          :disabled="isLoading"
        >
          취소
        </button>
        <button
          class="btn btn-confirm"
          @click="handleConfirm"
          :disabled="isLoading"
        >
          {{ isLoading ? '확인 중...' : actionText }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.modal-content {
  background: white;
  border-radius: 8px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  max-width: 400px;
  width: 90%;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-title {
  padding: 1.5rem 1.5rem 0;
  font-size: 1.3rem;
  color: #333;
}

.modal-body {
  padding: 1.5rem;
}

.modal-message {
  color: #666;
  margin-bottom: 1rem;
  font-size: 0.95rem;
}

.password-input {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  transition: border-color 0.2s;
}

.password-input:focus {
  outline: none;
  border-color: #667eea;
}

.password-input.error {
  border-color: #e74c3c;
}

.error-message {
  color: #e74c3c;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  padding: 0 1.5rem 1.5rem;
}

.btn {
  flex: 1;
  padding: 0.75rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-cancel {
  background: #f0f0f0;
  color: #333;
}

.btn-cancel:hover:not(:disabled) {
  background: #e0e0e0;
}

.btn-confirm {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-confirm:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}
</style>