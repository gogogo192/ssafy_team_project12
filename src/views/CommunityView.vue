<script setup lang="ts">
import { ref, onMounted } from 'vue';
import ListView from '../components/ListView.vue'
import DetailView from '../components/DetailView.vue'
import CreateEditView from '../components/CreateEditView.vue'
import { storageService } from '../utils/storage'
import type { PageType } from '../types/index'

const currentPage = ref<PageType>('list');
const selectedPostId = ref<string | null>(null);
const editPostId = ref<string | null>(null);

const goToCreate = () => {
  currentPage.value = 'create';
  editPostId.value = null;
};

const goToDetail = (postId: string) => {
  selectedPostId.value = postId;
  currentPage.value = 'detail';
};

const goToEdit = (postId: string) => {
  editPostId.value = postId;
  currentPage.value = 'edit';
};

const goToList = () => {
  currentPage.value = 'list';
  selectedPostId.value = null;
  editPostId.value = null;
};

onMounted(() => {
  // 신규 방문이거나 기본 게시글 세트가 갱신된 경우 기본 데이터를 심는다.
  storageService.ensureSeedData();
});
</script>

<template>
  <div class="community-shell">
    <!-- 히어로 배너 -->
    <section class="community-hero">
      <div class="community-hero__inner">
        <p class="section-eyebrow">COMMUNITY BOARD</p>
        <h1>동네 이야기</h1>
        <p class="hero-description">
          대전·충청 지역 주민과 관광객이 자유롭게 정보를 나눠보세요.
        </p>
      </div>
    </section>

    <!-- 메인 콘텐츠 -->
    <main class="community-main">
      <!-- 목록 페이지 -->
      <ListView
        v-if="currentPage === 'list'"
        @view-detail="goToDetail"
        @create-post="goToCreate"
      />

      <!-- 상세 페이지 -->
      <DetailView
        v-if="currentPage === 'detail' && selectedPostId"
        :post-id="selectedPostId"
        @back="goToList"
        @edit="goToEdit"
      />

      <!-- 작성 페이지 -->
      <CreateEditView
        v-if="currentPage === 'create'"
        mode="create"
        @save="goToList"
        @cancel="goToList"
      />

      <!-- 수정 페이지 -->
      <CreateEditView
        v-if="currentPage === 'edit' && editPostId"
        mode="edit"
        :post-id="editPostId"
        @save="goToList"
        @cancel="goToList"
      />
    </main>
  </div>
</template>

<style scoped>
.community-shell {
  min-height: calc(100vh - 66px);
  background: var(--background);
}

/* ── 히어로 배너 ── */
.community-hero {
  background: linear-gradient(112deg, #eef9f3 0%, #f8fcfb 48%, #e2f0fb 100%);
  border-bottom: 1px solid rgba(188, 214, 203, 0.75);
  padding: 48px 20px 40px;
}

.community-hero__inner {
  max-width: min(900px, calc(100% - 40px));
  margin: 0 auto;
}

.section-eyebrow {
  margin: 0 0 8px;
  color: var(--brand);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.community-hero h1 {
  margin: 0 0 10px;
  color: var(--navy);
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 900;
  letter-spacing: -1px;
  line-height: 1.15;
}

.hero-description {
  margin: 0;
  color: var(--muted);
  font-size: 1rem;
  line-height: 1.6;
}

/* ── 메인 콘텐츠 ── */
.community-main {
  max-width: min(900px, calc(100% - 40px));
  margin: 0 auto;
  padding: 2.5rem 0 4rem;
}

@media (max-width: 640px) {
  .community-hero {
    padding: 32px 20px 28px;
  }

  .community-main {
    padding: 1.5rem 0 3rem;
  }
}
</style>