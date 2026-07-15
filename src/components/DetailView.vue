<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { storageService } from '../utils/storage';
import PasswordModal from './PasswordModal.vue';
import type { Post } from '../types/index';

interface Props {
  postId: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'back': [];
  'edit': [postId: string];
}>();

const post = ref<Post | null>(null);
const showPasswordModal = ref(false);
const passwordModalAction = ref<'edit' | 'delete'>('edit');
const likedPosts = ref<Set<string>>(new Set());

const hasLiked = computed(() => {
  return likedPosts.value.has(props.postId);
});

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const loadPost = () => {
  post.value = storageService.getPostById(props.postId);
  if (post.value) {
    storageService.incrementViews(props.postId);
    post.value.views = (post.value.views || 0) + 1;
  }
};

const handleLike = () => {
  if (!hasLiked.value) {
    storageService.incrementLikes(props.postId);
    likedPosts.value.add(props.postId);
    if (post.value) {
      post.value.likes = (post.value.likes || 0) + 1;
    }
  }
};

const openPasswordModal = (action: 'edit' | 'delete') => {
  passwordModalAction.value = action;
  showPasswordModal.value = true;
};

const handlePasswordConfirm = () => {
  if (passwordModalAction.value === 'edit') {
    emit('edit', props.postId);
  } else if (passwordModalAction.value === 'delete') {
    handleDelete();
  }
  showPasswordModal.value = false;
};

const handleDelete = () => {
  if (confirm('정말 삭제하시겠습니까?')) {
    const success = storageService.deletePost(props.postId);
    if (success) {
      alert('게시글이 삭제되었습니다');
      emit('back');
    } else {
      alert('삭제에 실패했습니다');
    }
  }
};

onMounted(() => {
  loadPost();
  // sessionStorage에서 좋아요한 게시글 로드
  const likedData = sessionStorage.getItem('liked_posts');
  if (likedData) {
    likedPosts.value = new Set(JSON.parse(likedData));
  }
});
</script>

<template>
  <div class="detail-view">
    <div v-if="post" class="detail-container">
      <!-- 헤더 -->
      <div class="detail-header">
        <button class="back-btn" @click="emit('back')">← 돌아가기</button>
        <div class="header-actions">
          <button class="action-btn edit-btn" @click="openPasswordModal('edit')">
            ✏️ 수정
          </button>
          <button class="action-btn delete-btn" @click="openPasswordModal('delete')">
            🗑️ 삭제
          </button>
        </div>
      </div>

      <!-- 메인 콘텐츠 -->
      <article class="detail-article">
        <h1 class="detail-title">{{ post.title }}</h1>

        <div class="detail-meta">
          <span class="meta-item">{{ formatDate(post.createdAt) }}</span>
          <span class="meta-divider">|</span>
          <span class="meta-item">👁️ {{ post.views }} 조회</span>
          <span class="meta-divider">|</span>
          <span class="meta-item">❤️ {{ post.likes }} 좋아요</span>
        </div>

        <div class="detail-divider"></div>

        <div class="detail-content">
          {{ post.content }}
        </div>

        <div class="detail-divider"></div>

        <!-- 상호작용 버튼 -->
        <div class="detail-actions">
          <button
            class="like-btn"
            :class="{ liked: hasLiked }"
            @click="handleLike"
          >
            {{ hasLiked ? '❤️' : '🤍' }} {{ hasLiked ? '좋아요 취소' : '좋아요' }}
          </button>
        </div>
      </article>
    </div>

    <div v-else class="loading">
      게시글을 불러오는 중...
    </div>

    <!-- 비밀번호 모달 -->
    <PasswordModal
      v-if="post"
      :is-open="showPasswordModal"
      :stored-password="post.password"
      :title="passwordModalAction === 'edit' ? '수정 비밀번호 확인' : '삭제 비밀번호 확인'"
      :action-text="passwordModalAction === 'edit' ? '수정' : '삭제'"
      @confirm="handlePasswordConfirm"
      @cancel="showPasswordModal = false"
    />
  </div>
</template>

<style scoped>
.detail-view {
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

.detail-container {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #f0f0f0;
  flex-wrap: wrap;
  gap: 1rem;
}

.back-btn {
  padding: 0.5rem 1rem;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.back-btn:hover {
  background: #e0e0e0;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s;
}

.edit-btn {
  background: #667eea;
  color: white;
}

.edit-btn:hover {
  background: #5568d3;
  transform: translateY(-2px);
}

.delete-btn {
  background: #e74c3c;
  color: white;
}

.delete-btn:hover {
  background: #c0392b;
  transform: translateY(-2px);
}

.detail-article {
  padding: 2rem;
}

.detail-title {
  font-size: 1.8rem;
  margin-bottom: 1rem;
  color: #333;
}

.detail-meta {
  display: flex;
  gap: 0.5rem;
  color: #999;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.meta-item {
  white-space: nowrap;
}

.meta-divider {
  color: #ddd;
}

.detail-divider {
  height: 1px;
  background: #f0f0f0;
  margin: 1.5rem 0;
}

.detail-content {
  font-size: 1rem;
  line-height: 1.8;
  color: #333;
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-actions {
  display: flex;
  gap: 1rem;
}

.like-btn {
  flex: 1;
  padding: 0.75rem;
  background: #f0f0f0;
  border: 2px solid transparent;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s;
}

.like-btn:hover {
  background: #e8e8e8;
}

.like-btn.liked {
  background: #ffe0e0;
  border-color: #e74c3c;
  color: #e74c3c;
}

.loading {
  text-align: center;
  padding: 2rem;
  color: #999;
}

@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
    align-items: stretch;
  }

  .back-btn,
  .header-actions {
    width: 100%;
  }

  .header-actions {
    justify-content: stretch;
  }

  .action-btn {
    flex: 1;
  }

  .detail-article {
    padding: 1rem;
  }

  .detail-title {
    font-size: 1.4rem;
  }
}
</style>