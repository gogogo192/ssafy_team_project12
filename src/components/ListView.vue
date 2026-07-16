<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { storageService } from '../utils/storage';
import Pagination from './Pagination.vue';

const emit = defineEmits<{
  'view-detail': [postId: string];
  'create-post': [];
}>();

const currentPage = ref(1);
const searchKeyword = ref('');
const selectedCategory = ref('전체');
const showOnlyBookmarks = ref(false);
const bookmarkedPostIds = ref<string[]>([]);
const itemsPerPage = 10;

const loadBookmarks = () => {
  const bookmarksStr = localStorage.getItem('bookmarked_posts');
  bookmarkedPostIds.value = bookmarksStr ? JSON.parse(bookmarksStr) : [];
};

const allPosts = computed(() => {
  let posts = storageService.getAllPosts();

  // 1. 카테고리 필터링
  if (selectedCategory.value !== '전체') {
    posts = posts.filter(p => p.category === selectedCategory.value);
  }

  // 2. 북마크 필터링
  if (showOnlyBookmarks.value) {
    posts = posts.filter(p => bookmarkedPostIds.value.includes(p.id));
  }

  // 3. 키워드 검색 (제목, 내용, 태그)
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.trim().toLowerCase();
    if (keyword.startsWith('#')) {
      const tagKeyword = keyword.slice(1);
      posts = posts.filter(p => p.tags && p.tags.some(t => t.toLowerCase() === tagKeyword));
    } else {
      posts = posts.filter(p => 
        p.title.toLowerCase().includes(keyword) ||
        p.content.toLowerCase().includes(keyword) ||
        (p.tags && p.tags.some(t => t.toLowerCase().includes(keyword)))
      );
    }
  }

  return posts;
});

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return {
    posts: allPosts.value.slice(start, end),
    total: allPosts.value.length
  };
});

const uniqueTags = computed(() => {
  const posts = storageService.getAllPosts();
  const tagsSet = new Set<string>();
  posts.forEach(p => {
    if (p.tags) {
      p.tags.forEach(t => tagsSet.add(t));
    }
  });
  return Array.from(tagsSet);
});

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const handleSearch = () => {
  currentPage.value = 1;
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
};

const viewDetail = (postId: string) => {
  emit('view-detail', postId);
};

const createPost = () => {
  emit('create-post');
};

const toggleBookmarkInList = (postId: string, event: Event) => {
  event.stopPropagation();
  const bookmarksStr = localStorage.getItem('bookmarked_posts');
  let bookmarks: string[] = bookmarksStr ? JSON.parse(bookmarksStr) : [];
  
  if (bookmarks.includes(postId)) {
    bookmarks = bookmarks.filter(id => id !== postId);
  } else {
    bookmarks.push(postId);
  }
  
  localStorage.setItem('bookmarked_posts', JSON.stringify(bookmarks));
  loadBookmarks();
};

const handleTagClick = (tag: string, event: Event) => {
  event.stopPropagation();
  searchKeyword.value = '#' + tag;
  currentPage.value = 1;
};

const clearFilters = () => {
  searchKeyword.value = '';
  selectedCategory.value = '전체';
  showOnlyBookmarks.value = false;
  currentPage.value = 1;
};

onMounted(() => {
  currentPage.value = 1;
  loadBookmarks();
  
  // sessionStorage에서 상세페이지 클릭으로 전달된 태그 필터 로드
  const pendingTag = sessionStorage.getItem('filter_tag');
  if (pendingTag) {
    searchKeyword.value = pendingTag;
    sessionStorage.removeItem('filter_tag');
  }
});
</script>

<template>
  <div class="list-view">
    <!-- 검색 & 작성 버튼 영역 -->
    <div class="list-header">
      <div class="search-box">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="제목, 내용, 태그(#태그)로 검색..."
          class="search-input"
          @keyup.enter="handleSearch"
        />
        <button class="search-btn" @click="handleSearch">🔍 검색</button>
      </div>
      <button class="create-btn" @click="createPost">✏️ 새 글 작성</button>
    </div>

    <!-- 필터링 영역 (카테고리, 북마크, 필터초기화) -->
    <div class="filter-bar">
      <div class="filter-group">
        <select v-model="selectedCategory" class="filter-select" @change="currentPage = 1">
          <option value="전체">📁 전체 카테고리</option>
          <option value="공지사항">공지사항</option>
          <option value="자유게시판">자유게시판</option>
          <option value="질문답변">질문답변</option>
          <option value="정보공유">정보공유</option>
        </select>
        
        <button 
          class="bookmark-filter-btn" 
          :class="{ active: showOnlyBookmarks }"
          @click="showOnlyBookmarks = !showOnlyBookmarks; currentPage = 1"
        >
          ⭐ 북마크만 보기
        </button>
      </div>

      <button 
        v-if="searchKeyword || selectedCategory !== '전체' || showOnlyBookmarks" 
        class="clear-filter-btn" 
        @click="clearFilters"
      >
        🔄 필터 초기화
      </button>
    </div>

    <!-- 태그 모아보기 -->
    <div v-if="uniqueTags.length > 0" class="tag-cloud">
      <span class="tag-cloud-title">🏷️ 태그 모아보기:</span>
      <div class="tag-cloud-list">
        <span
          v-for="tag in uniqueTags"
          :key="tag"
          class="tag-cloud-item"
          :class="{ active: searchKeyword === '#' + tag }"
          @click="searchKeyword = (searchKeyword === '#' + tag) ? '' : '#' + tag; currentPage = 1"
        >
          #{{ tag }}
        </span>
      </div>
    </div>

    <!-- 게시글 목록 -->
    <div class="posts-container">
      <div v-if="paginatedData.posts.length === 0" class="empty-state">
        <p>조건에 맞는 게시글이 없습니다.</p>
        <button class="reset-btn" @click="clearFilters">필터 초기화</button>
      </div>

      <div v-else class="posts-list">
        <article
          v-for="post in paginatedData.posts"
          :key="post.id"
          class="post-item"
          @click="viewDetail(post.id)"
        >
          <div class="post-info">
            <div class="post-header">
              <span v-if="post.category" class="post-category">{{ post.category }}</span>
              <h3 class="post-title">{{ post.title }}</h3>
              <button 
                class="post-bookmark-btn" 
                :class="{ active: bookmarkedPostIds.includes(post.id) }"
                @click="toggleBookmarkInList(post.id, $event)"
              >
                {{ bookmarkedPostIds.includes(post.id) ? '★' : '☆' }}
              </button>
            </div>
            
            <p class="post-preview">{{ post.content.substring(0, 80) }}{{ post.content.length > 80 ? '...' : '' }}</p>
            
            <!-- 태그 리스트 -->
            <div v-if="post.tags && post.tags.length > 0" class="post-tags">
              <span 
                v-for="tag in post.tags" 
                :key="tag" 
                class="post-tag-pill"
                @click="handleTagClick(tag, $event)"
              >
                #{{ tag }}
              </span>
            </div>
          </div>

          <div class="post-meta">
            <span class="post-date">{{ formatDate(post.createdAt) }}</span>
            <div class="post-stats">
              <span class="stat">👁️ {{ post.views }}</span>
              <span class="stat">❤️ {{ post.likes }}</span>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- 페이지네이션 -->
    <Pagination
      :current-page="currentPage"
      :total-items="paginatedData.total"
      :items-per-page="itemsPerPage"
      @update:page="handlePageChange"
    />
  </div>
</template>

<style scoped>
.list-view {
  animation: fadeIn 0.3s ease-in;
  max-width: 900px;
  margin: 0 auto;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.list-header {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  align-items: center;
}

.search-box {
  display: flex;
  gap: 0.5rem;
  flex: 1;
  min-width: 300px;
}

.search-input {
  flex: 1;
  padding: 0.75rem;
  border: 2px solid #ddd;
  border-radius: 4px;
  font-size: 0.95rem;
  transition: border-color 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: var(--brand);
}

.search-btn,
.create-btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s;
}

.search-btn {
  background: #f1f5f9;
  color: #334155;
  border: 1px solid #cbd5e1;
}

.search-btn:hover {
  background: #e2e8f0;
}

.create-btn {
  background: var(--brand);
  color: white;
  white-space: nowrap;
  border-radius: 8px;
}

.create-btn:hover {
  background: var(--brand-dark);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(8, 122, 75, 0.35);
}

.filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.filter-group {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.filter-select {
  padding: 0.55rem 1rem;
  border: 2px solid #e2e8f0;
  border-radius: 4px;
  background: white;
  font-size: 0.9rem;
  color: #333;
  cursor: pointer;
  outline: none;
  transition: border-color 0.2s;
}

.filter-select:focus {
  border-color: var(--brand);
}

.bookmark-filter-btn {
  padding: 0.55rem 1rem;
  border: 2px solid #e2e8f0;
  border-radius: 4px;
  background: white;
  color: #333;
  font-size: 0.9rem;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.bookmark-filter-btn:hover {
  background: #f8fafc;
}

.bookmark-filter-btn.active {
  background: #ffe0e0;
  border-color: #e74c3c;
  color: #e74c3c;
}

.clear-filter-btn {
  padding: 0.55rem 1rem;
  background: #f1f5f9;
  border: none;
  border-radius: 4px;
  color: #475569;
  font-size: 0.85rem;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.clear-filter-btn:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.tag-cloud {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  background: white;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

.tag-cloud-title {
  font-size: 0.85rem;
  color: #64748b;
  font-weight: bold;
  white-space: nowrap;
}

.tag-cloud-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag-cloud-item {
  background: #f1f5f9;
  color: #475569;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tag-cloud-item:hover {
  background: #e2e8f0;
  color: #1e293b;
}

.tag-cloud-item.active {
  background: var(--brand);
  color: white;
}

.posts-container {
  min-height: 400px;
}

.empty-state {
  text-align: center;
  padding: 4rem 2rem;
  color: #94a3b8;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

.empty-state p {
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.reset-btn {
  padding: 0.5rem 1.25rem;
  background: var(--brand);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.2s;
}

.reset-btn:hover {
  background: var(--brand-dark);
}

.posts-list {
  display: grid;
  gap: 1.25rem;
}

.post-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;
}

.post-item:hover {
  box-shadow: var(--shadow);
  transform: translateY(-2px);
  border-color: var(--line);
}

.post-info {
  flex: 1;
  min-width: 0; /* Prevents overflow issues with long texts in flex children */
}

.post-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.post-title {
  margin: 0;
  color: #1e293b;
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.post-category {
  display: inline-block;
  background: #e2e8f0;
  color: #475569;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: bold;
  white-space: nowrap;
}

.post-bookmark-btn {
  background: none;
  border: none;
  color: #cbd5e1;
  font-size: 1.3rem;
  cursor: pointer;
  padding: 0 0.25rem;
  line-height: 1;
  transition: all 0.2s;
}

.post-bookmark-btn:hover {
  color: #f1c40f;
  transform: scale(1.2);
}

.post-bookmark-btn.active {
  color: #f1c40f;
}

.post-preview {
  color: #64748b;
  font-size: 0.95rem;
  line-height: 1.5;
  margin-bottom: 0.5rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.post-tag-pill {
  background: var(--brand-soft);
  color: var(--brand);
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.post-tag-pill:hover {
  background: var(--brand);
  color: white;
}

.post-meta {
  text-align: right;
  min-width: 160px;
  margin-left: 1.5rem;
  flex-shrink: 0;
}

.post-date {
  display: block;
  color: #94a3b8;
  font-size: 0.85rem;
  margin-bottom: 0.75rem;
}

.post-stats {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

.stat {
  font-size: 0.9rem;
  color: #64748b;
}

@media (max-width: 768px) {
  .list-header {
    flex-direction: column;
    align-items: stretch;
  }

  .search-box {
    min-width: 100%;
  }
  
  .filter-bar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-group {
    flex-direction: column;
  }
  
  .filter-select, .bookmark-filter-btn {
    width: 100%;
  }

  .tag-cloud {
    flex-direction: column;
    align-items: flex-start;
  }

  .post-item {
    flex-direction: column;
    align-items: stretch;
  }

  .post-meta {
    text-align: left;
    margin-left: 0;
    margin-top: 1rem;
    min-width: auto;
    border-top: 1px dashed #f1f5f9;
    padding-top: 0.75rem;
  }

  .post-stats {
    justify-content: flex-start;
  }
}
</style>