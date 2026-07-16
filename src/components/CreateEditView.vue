<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { storageService } from '../utils/storage';
import { passwordService } from '../utils/password';
import type { Post } from '../types/index';

interface Props {
  mode: 'create' | 'edit';
  postId?: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'save': [];
  'cancel': [];
}>();

const form = ref({
  title: '',
  content: '',
  password: '',
  category: '자유게시판',
  tags: ''
});

const errors = ref({
  title: '',
  content: '',
  password: '',
  category: '',
  tags: ''
});

const isSubmitting = ref(false);
const existingPost = ref<Post | null>(null);

const isEditMode = computed(() => props.mode === 'edit');

const validateForm = (): boolean => {
  errors.value = { title: '', content: '', password: '', category: '', tags: '' };
  let isValid = true;

  if (!form.value.title.trim()) {
    errors.value.title = '제목을 입력하세요';
    isValid = false;
  }

  if (!form.value.content.trim()) {
    errors.value.content = '내용을 입력하세요';
    isValid = false;
  }

  const passwordValidation = passwordService.validatePassword(form.value.password);
  if (!passwordValidation.valid) {
    errors.value.password = passwordValidation.message;
    isValid = false;
  }

  return isValid;
};

const parseTags = (tagsStr: string): string[] => {
  return tagsStr
    .split(/[\s,]+/)
    .map(t => t.trim().replace(/^#+/, ''))
    .filter(t => t.length > 0);
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  isSubmitting.value = true;
  const parsedTags = parseTags(form.value.tags);

  try {
    if (isEditMode.value && props.postId && existingPost.value) {
      // 수정 모드
      const updated = storageService.updatePost(props.postId, {
        title: form.value.title,
        content: form.value.content,
        password: passwordService.hashPassword(form.value.password),
        category: form.value.category,
        tags: parsedTags,
        updatedAt: new Date().toISOString()
      });

      if (updated) {
        alert('게시글이 수정되었습니다');
        emit('save');
      } else {
        alert('수정에 실패했습니다');
      }
    } else {
      // 작성 모드
      storageService.createPost({
        title: form.value.title,
        content: form.value.content,
        password: passwordService.hashPassword(form.value.password),
        createdAt: new Date().toISOString(),
        views: 0,
        likes: 0,
        category: form.value.category,
        tags: parsedTags
      });

      alert('게시글이 작성되었습니다');
      emit('save');
    }
  } catch (error) {
    console.error('Submit error:', error);
    alert('오류가 발생했습니다');
  } finally {
    isSubmitting.value = false;
  }
};

const handleCancel = () => {
  if (form.value.title || form.value.content || form.value.password) {
    if (confirm('작성 중인 내용이 있습니다. 취소하시겠습니까?')) {
      emit('cancel');
    }
  } else {
    emit('cancel');
  }
};

onMounted(() => {
  if (isEditMode.value && props.postId) {
    existingPost.value = storageService.getPostById(props.postId);
    if (existingPost.value) {
      form.value.title = existingPost.value.title;
      form.value.content = existingPost.value.content;
      form.value.category = existingPost.value.category || '자유게시판';
      form.value.tags = existingPost.value.tags ? existingPost.value.tags.map(t => '#' + t).join(' ') : '';
      // 비밀번호는 표시하지 않음 (새로 입력 필요)
    }
  }
});
</script>

<template>
  <div class="create-edit-view">
    <div class="form-container">
      <h1 class="form-title">
        {{ isEditMode ? '✏️ 게시글 수정' : '✍️ 새 게시글 작성' }}
      </h1>

      <form @submit.prevent="handleSubmit" class="post-form">
        <!-- 제목 입력 -->
        <div class="form-group">
          <label for="title" class="form-label">제목</label>
          <input
            id="title"
            v-model="form.title"
            type="text"
            placeholder="제목을 입력하세요"
            class="form-input"
            :class="{ error: errors.title }"
            maxlength="100"
          />
          <p v-if="errors.title" class="error-message">{{ errors.title }}</p>
          <p class="char-count">{{ form.title.length }}/100</p>
        </div>

        <!-- 내용 입력 -->
        <div class="form-group">
          <label for="content" class="form-label">내용</label>
          <textarea
            id="content"
            v-model="form.content"
            placeholder="내용을 입력하세요"
            class="form-textarea"
            :class="{ error: errors.content }"
            rows="12"
          ></textarea>
          <p v-if="errors.content" class="error-message">{{ errors.content }}</p>
          <p class="char-count">{{ form.content.length }}/5000</p>
        </div>

        <!-- 비밀번호 입력 -->
        <div class="form-group">
          <label for="password" class="form-label">비밀번호</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            placeholder="비밀번호를 입력하세요 (4자 이상)"
            class="form-input"
            :class="{ error: errors.password }"
          />
          <p v-if="errors.password" class="error-message">{{ errors.password }}</p>
          <p v-if="isEditMode" class="password-note">
            ⓘ 수정/삭제 시 필요한 비밀번호를 다시 입력하세요
          </p>
        </div>

        <!-- 카테고리 선택 -->
        <div class="form-group">
          <label for="category" class="form-label">카테고리</label>
          <select
            id="category"
            v-model="form.category"
            class="form-input"
          >
            <option value="공지사항">공지사항</option>
            <option value="자유게시판">자유게시판</option>
            <option value="질문답변">질문답변</option>
            <option value="정보공유">정보공유</option>
          </select>
        </div>

        <!-- 태그 입력 -->
        <div class="form-group">
          <label for="tags" class="form-label">태그</label>
          <input
            id="tags"
            v-model="form.tags"
            type="text"
            placeholder="태그 입력 (공백이나 쉼표로 구분, 예: #대전 #맛집 #축제)"
            class="form-input"
          />
          <p class="password-note">ⓘ 태그는 공백이나 쉼표로 구분하여 입력할 수 있습니다.</p>
        </div>

        <!-- 버튼 -->
        <div class="form-actions">
          <button
            type="button"
            class="btn btn-cancel"
            @click="handleCancel"
            :disabled="isSubmitting"
          >
            취소
          </button>
          <button
            type="submit"
            class="btn btn-submit"
            :disabled="isSubmitting"
          >
            {{ isSubmitting ? '저장 중...' : isEditMode ? '수정 완료' : '작성 완료' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.create-edit-view {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.form-container {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  overflow: hidden;
  max-width: 800px;
  margin: 0 auto;
}

.form-title {
  padding: 1.5rem;
  background: linear-gradient(112deg, var(--brand) 0%, var(--brand-dark) 100%);
  color: white;
  font-size: 1.5rem;
}

.post-form {
  padding: 2rem;
}

.form-group {
  margin-bottom: 2rem;
}

.form-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: bold;
  color: #333;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  font-family: inherit;
  transition: border-color 0.2s;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--brand);
}

.form-input.error,
.form-textarea.error {
  border-color: #e74c3c;
}

.form-textarea {
  resize: vertical;
  min-height: 200px;
}

.error-message {
  color: #e74c3c;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

.char-count {
  text-align: right;
  color: #999;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

.password-note {
  color: var(--brand);
  font-size: 0.85rem;
  margin-top: 0.5rem;
  font-style: italic;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
}

.btn {
  flex: 1;
  padding: 0.75rem;
  border: none;
  border-radius: 4px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 1rem;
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

.btn-submit {
  background: var(--brand);
  color: white;
}

.btn-submit:hover:not(:disabled) {
  background: var(--brand-dark);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(8, 122, 75, 0.35);
}

@media (max-width: 768px) {
  .form-container {
    border-radius: 0;
  }

  .post-form {
    padding: 1.5rem;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
  }
}
</style>