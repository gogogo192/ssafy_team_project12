<script setup>
import { computed, ref } from 'vue'

import touristData from '../data/대전_충청권_관광지.json'
import leisureData from '../data/대전_충청권_레포츠.json'
import cultureData from '../data/대전_충청권_문화시설.json'
import shoppingData from '../data/대전_충청권_쇼핑.json'
import accommodationData from '../data/대전_충청권_숙박.json'
import courseData from '../data/대전_충청권_여행코스.json'
import restaurantData from '../data/대전_충청권_음식점.json'
import festivalData from '../data/대전_충청권_축제공연행사.json'

// 검색창에 입력한 내용
const searchText = ref('')

// 각 JSON 파일과 카테고리를 연결
const categorySources = [
  {
    id: 'tourist',
    label: '관광지',
    icon: '🗺️',
    items: touristData.items ?? [],
  },
  {
    id: 'leisure',
    label: '레포츠',
    icon: '🏃',
    items: leisureData.items ?? [],
  },
  {
    id: 'culture',
    label: '문화시설',
    icon: '🏛️',
    items: cultureData.items ?? [],
  },
  {
    id: 'shopping',
    label: '쇼핑',
    icon: '🛍️',
    items: shoppingData.items ?? [],
  },
  {
    id: 'accommodation',
    label: '숙박',
    icon: '🏨',
    items: accommodationData.items ?? [],
  },
  {
    id: 'course',
    label: '여행코스',
    icon: '🧭',
    items: courseData.items ?? [],
  },
  {
    id: 'restaurant',
    label: '음식점',
    icon: '🍽️',
    items: restaurantData.items ?? [],
  },
  {
    id: 'festival',
    label: '축제·공연',
    icon: '🎉',
    items: festivalData.items ?? [],
  },
]

// 카테고리 버튼에 표시할 정보
const categories = categorySources.map((category) => ({
  id: category.id,
  label: category.label,
  icon: category.icon,
  count: category.items.length,
}))

// 처음 화면에서 선택될 카테고리
const selectedCategory = ref('tourist')

// 모든 JSON 데이터를 하나로 합치면서 카테고리 정보를 추가
const allCards = categorySources.flatMap((category) =>
  category.items.map((item) => ({
    ...item,
    category: category.id,
    categoryLabel: category.label,
  })),
)

// 현재 선택된 카테고리 이름
const selectedCategoryLabel = computed(() => {
  const category = categories.find(
    (item) => item.id === selectedCategory.value,
  )

  return category?.label ?? '관광지'
})

// 선택한 카테고리와 검색어에 맞는 데이터만 추출
const cards = computed(() => {
  const keyword = searchText.value.trim().toLowerCase()

  return allCards.filter((item) => {
    // 현재 선택된 카테고리인지 확인
    const matchesCategory =
      item.category === selectedCategory.value

    // 검색어가 없다면 검색 조건은 통과
    if (!keyword) {
      return matchesCategory
    }

    // 제목과 주소를 합쳐서 검색
    const searchableText = [
      item.title,
      item.addr1,
      item.addr2,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch =
      searchableText.includes(keyword)

    return matchesCategory && matchesSearch
  })
})

console.log('전체 데이터:', allCards)
console.log('카테고리 정보:', categories)
</script>

<template>
  <main class="page">
    <!-- 1. 화면 제목 -->
    <h1 class="page-title">지역 관광 정보</h1>

    <!-- 2. 검색창 -->
    <input
      v-model="searchText"
      class="search-input"
      type="text"
      placeholder="지역명 또는 관광지명을 검색하세요"
    />

<!-- 카테고리 필터 -->
<section class="category-section">
  <h2 class="category-heading">
    유형 선택
  </h2>

  <div class="category-list">
    <button
      v-for="category in categories"
      :key="category.id"
      type="button"
      class="category-button"
      :class="{
        'category-button--active':
          selectedCategory === category.id,
      }"
      @click="selectedCategory = category.id"
    >
      <span class="category-icon">
        {{ category.icon }}
      </span>

      <span class="category-name">
        {{ category.label }}
      </span>

      <span class="category-count">
        {{ category.count }}
      </span>
    </button>
  </div>
</section>
    <!-- 3. 총 개수 -->
    <p class="count-text">
  {{ selectedCategoryLabel }}
  {{ cards.length }}개
</p>

    <!-- 4. 카드 목록이 들어갈 영역 -->
<section class="card-list">
 <article
  v-for="item in cards"
  :key="`${item.category}-${item.contentid}`"
  class="card"
>
  <!-- 관광지 이미지 -->
  <img
    v-if="item.firstimage || item.firstimage2"
    :src="item.firstimage || item.firstimage2"
    :alt="item.title"
    class="card-image"
  />

  <!-- 이미지가 없는 경우 -->
  <div
    v-else
    class="image-placeholder"
  >
    이미지 없음
  </div>

  <!-- 관광지 정보 -->
  <div class="card-content">
    <h2 class="card-title">
      {{ item.title || '관광지 이름 없음' }}
    </h2>

    <p class="card-address">
      {{ item.addr1 || '주소 정보 없음' }}
    </p>

    <p
      v-if="item.addr2"
      class="card-address-detail"
    >
      {{ item.addr2 }}
    </p>
  </div>
</article>

  <p
    v-if="cards.length === 0"
    class="empty-message"
  >
    표시할 데이터가 없습니다.
  </p>
</section>
  </main>
</template>

<style scoped>
/* 기본 브라우저 여백과 크기 계산 설정 */
:global(*) {
  box-sizing: border-box;
}

:global(body) {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  display: block;
  background-color: #f5f7fa;
  color: #222;
  font-family: Arial, "Noto Sans KR", sans-serif;
}

:global(#app) {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
}

/* 전체 화면 영역 */
.page {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: 40px 20px;
}

/* 제목 */
.page-title {
  margin: 0 0 24px;
  font-size: 32px;
}

/* 검색창 */
.search-input {
  width: 100%;
  padding: 14px 16px;
  border: 1px solid #cccccc;
  border-radius: 8px;
  background-color: white;
  color: #222;
  font-size: 16px;
}

/* 검색창을 클릭했을 때 */
.search-input:focus {
  border-color: #555555;
  outline: none;
}

/* 총 개수 문구 */
.count-text {
  margin: 20px 0 12px;
  font-weight: bold;
}

/* 카드들이 들어갈 영역 */
.card-list {
  min-height: 220px;
  padding: 20px;
  border: 1px solid #dddddd;
  border-radius: 10px;
  background-color: white;
}

/* 나중에 만들어질 카드 */
.card {
  margin-bottom: 12px;
  padding: 16px;
  border: 1px solid #eeeeee;
  border-radius: 8px;
}

/* 데이터가 없을 때 문구 */
.empty-message {
  margin: 70px 0;
  color: #777777;
  text-align: center;
}
.card-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin-top: 20px;
}

.card {
  overflow: hidden;
  border: 1px solid #dddddd;
  border-radius: 12px;
  background-color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.card-image {
  display: block;
  width: 100%;
  height: 200px;
  object-fit: cover;
}

.image-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 200px;
  background-color: #eeeeee;
  color: #777777;
}

.card-content {
  padding: 16px;
}

.card-title {
  margin: 0 0 12px;
  font-size: 20px;
  line-height: 1.4;
}

.card-address {
  margin: 0;
  color: #555555;
  line-height: 1.6;
}

.card-address-detail {
  margin: 4px 0 0;
  color: #777777;
  line-height: 1.6;
}

.empty-message {
  grid-column: 1 / -1;
  padding: 40px;
  text-align: center;
  color: #777777;
}

@media (max-width: 900px) {
  .card-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .card-list {
    grid-template-columns: 1fr;
  }
}
/* 카테고리 필터 전체 영역 */
.category-section {
  margin-top: 28px;
  margin-bottom: 28px;
}

/* 유형 선택 제목 */
.category-heading {
  margin: 0 0 14px;
  font-size: 18px;
}

/* 카테고리 버튼 목록 */
.category-list {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
}

/* 각각의 카테고리 버튼 */
.category-button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 58px;
  padding: 12px 14px;
  border: 1px solid #d8dde6;
  border-radius: 10px;
  background-color: #ffffff;
  color: #263247;
  font: inherit;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background-color 0.2s,
    transform 0.2s;
}

.category-button:hover {
  border-color: #4f6fdc;
  transform: translateY(-2px);
}

/* 현재 선택된 버튼 */
.category-button--active {
  border-color: #315bd6;
  background-color: #edf2ff;
  color: #244fc4;
  font-weight: 700;
}

/* 버튼의 아이콘 */
.category-icon {
  font-size: 19px;
}

/* 버튼의 카테고리명 */
.category-name {
  flex: 1;
  text-align: left;
}

/* 버튼의 데이터 개수 */
.category-count {
  color: #315bd6;
  font-weight: 700;
}

/* 카드 안 카테고리 표시 */
.card-category {
  display: inline-block;
  margin-bottom: 8px;
  padding: 4px 8px;
  border-radius: 999px;
  background-color: #edf2ff;
  color: #315bd6;
  font-size: 12px;
  font-weight: 700;
}
</style>