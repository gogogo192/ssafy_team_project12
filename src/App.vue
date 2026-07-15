<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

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

// 사용자가 클릭한 장소의 정보를 저장
// 아직 아무 카드도 선택하지 않았으므로 null
const selectedPlace = ref(null)

// 카드를 클릭했을 때 실행
const selectPlace = (place) => {
  selectedPlace.value = place
}

// 상세보기 닫기
const closeDetail = () => {
  selectedPlace.value = null
}
// 지도가 그려질 HTML 요소
const mapContainer = ref(null)

// 지도 오류 메시지
const mapError = ref('')

// 만들어진 Leaflet 지도
let detailMap = null

// 기존 지도 제거
const removeDetailMap = () => {
  if (detailMap) {
    detailMap.remove()
    detailMap = null
  }
}

// 선택된 장소의 지도 만들기
const drawSelectedPlaceMap = async (place) => {
  mapError.value = ''

  // v-if로 지도 영역이 만들어질 때까지 기다림
  await nextTick()

  // 이전에 만든 지도가 있다면 제거
  removeDetailMap()

  // TourAPI 데이터에서 mapy는 위도, mapx는 경도
  const latitude = Number(place.mapy)
  const longitude = Number(place.mapx)

  // 좌표가 없거나 올바른 숫자가 아닐 때
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    mapError.value =
      '이 장소에는 지도 좌표 정보가 없습니다.'

    return
  }

  if (!mapContainer.value) {
    mapError.value =
      '지도를 표시할 영역을 찾지 못했습니다.'

    return
  }

  // 지도 생성
  detailMap = L.map(mapContainer.value).setView(
    [latitude, longitude],
    15,
  )

  // OpenStreetMap 지도 타일 추가
  L.tileLayer(
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">' +
        'OpenStreetMap</a> contributors',
    },
  ).addTo(detailMap)

  // 선택한 위치 표시
  L.circleMarker([latitude, longitude], {
    radius: 10,
    weight: 3,
    fillOpacity: 0.85,
  }).addTo(detailMap)

  // 화면 크기를 다시 계산
  requestAnimationFrame(() => {
    detailMap?.invalidateSize()
  })
}

// 카드를 클릭해 선택 장소가 바뀔 때마다 지도 갱신
watch(selectedPlace, async (place) => {
  if (!place) {
    removeDetailMap()
    return
  }

  await drawSelectedPlaceMap(place)
})

// OpenStreetMap 홈페이지에서 크게 보기
const osmMapLink = computed(() => {
  const place = selectedPlace.value

  const latitude = Number(place?.mapy)
  const longitude = Number(place?.mapx)

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return ''
  }

  return (
    `https://www.openstreetmap.org/` +
    `?mlat=${latitude}&mlon=${longitude}` +
    `#map=16/${latitude}/${longitude}`
  )
})

// App.vue가 종료될 때 지도 제거
onBeforeUnmount(() => {
  removeDetailMap()
})

// 카테고리를 변경할 때 상세보기도 닫기
const changeCategory = (categoryId) => {
  selectedCategory.value = categoryId
  selectedPlace.value = null
}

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
// 한글 초성 목록
const CHOSEONG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ',
  'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ',
  'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
]

// 한글 문장을 초성 문자열로 변환
const getChoseong = (value) => {
  const text = String(value ?? '')

  return Array.from(text)
    .map((character) => {
      const characterCode = character.charCodeAt(0)

      // 한글 완성형 범위: 가 ~ 힣
      if (
        characterCode >= 0xac00 &&
        characterCode <= 0xd7a3
      ) {
        const choseongIndex = Math.floor(
          (characterCode - 0xac00) / 588,
        )

        return CHOSEONG_LIST[choseongIndex]
      }

      // 한글이 아니면 원래 글자를 유지
      return character
    })
    .join('')
}

// 검색할 때 띄어쓰기와 영문 대소문자 차이를 제거
const normalizeForSearch = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')

// 검색어가 초성으로만 이루어졌는지 확인
const isChoseongSearch = (value) =>
  /^[ㄱ-ㅎ]+$/.test(value)
// 선택한 카테고리와 검색어에 맞는 데이터만 추출
const cards = computed(() => {
  // 검색어의 띄어쓰기 제거
  const keyword = normalizeForSearch(searchText.value)

  return allCards.filter((item) => {
    // 선택한 카테고리가 아니면 제외
    const matchesCategory =
      item.category === selectedCategory.value

    if (!matchesCategory) {
      return false
    }

    // 검색어가 없으면 해당 카테고리 데이터를 모두 표시
    if (!keyword) {
      return true
    }

    // 장소명·주소·전화번호를 일반 검색용 문자열로 합침
    const searchableText = normalizeForSearch(
      [
        item.title,
        item.addr1,
        item.addr2,
        item.tel,
      ]
        .filter(Boolean)
        .join(' '),
    )

    // 일반 문자 검색
    const matchesNormalSearch =
      searchableText.includes(keyword)

    if (matchesNormalSearch) {
      return true
    }

    // 입력값이 초성만으로 이루어지지 않았다면 여기서 종료
    if (!isChoseongSearch(keyword)) {
      return false
    }

    // 장소명과 주소를 초성으로 변환
    const choseongText = normalizeForSearch(
      getChoseong(
        [
          item.title,
          item.addr1,
          item.addr2,
        ]
          .filter(Boolean)
          .join(' '),
      ),
    )

    // 초성 검색 결과 반환
    return choseongText.includes(keyword)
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
      @click="changeCategory(category.id)"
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
    <!-- 현재 표시 중인 데이터 개수 -->
<p class="count-text">
  {{ selectedCategoryLabel }} {{ cards.length }}개
</p>

<!-- 카드 목록과 상세 패널 -->
<section class="content-layout">
  <!-- 왼쪽: 카드 목록 -->
  <section class="card-list">
    <article
      v-for="item in cards"
      :key="`${item.category}-${item.contentid}`"
      class="card"
      :class="{
        'card--selected':
          selectedPlace &&
          selectedPlace.category === item.category &&
          selectedPlace.contentid === item.contentid,
      }"
      role="button"
      tabindex="0"
      @click="selectPlace(item)"
      @keydown.enter="selectPlace(item)"
      @keydown.space.prevent="selectPlace(item)"
    >
      <!-- 카드 이미지 -->
      <img
        v-if="item.firstimage || item.firstimage2"
        :src="item.firstimage || item.firstimage2"
        :alt="item.title"
        class="card-image"
      />

      <div
        v-else
        class="image-placeholder"
      >
        이미지 없음
      </div>

      <!-- 카드 내용 -->
      <div class="card-content">
        <span class="card-category">
          {{ item.categoryLabel }}
        </span>

        <h2 class="card-title">
          {{ item.title || '이름 없음' }}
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

    <!-- 검색 결과가 없을 때 -->
    <p
      v-if="cards.length === 0"
      class="empty-message"
    >
      검색 조건에 맞는 데이터가 없습니다.
    </p>
  </section>

  <!-- 오른쪽: 지도 기반 상세보기 -->
<aside class="detail-panel">
  <!-- 장소를 선택한 경우 -->
  <template v-if="selectedPlace">
    <div class="detail-header">
      <span class="detail-category">
        {{ selectedPlace.categoryLabel }}
      </span>

      <button
        type="button"
        class="detail-close-button"
        aria-label="상세보기 닫기"
        @click="closeDetail"
      >
        ×
      </button>
    </div>

    <!-- OpenStreetMap 지도 -->
    <div
      ref="mapContainer"
      class="detail-map"
      aria-label="선택한 장소 지도"
    ></div>

    <!-- 좌표가 없거나 지도 생성에 실패한 경우 -->
    <p
      v-if="mapError"
      class="map-error-message"
    >
      {{ mapError }}
    </p>

    <!-- 장소 정보 -->
    <div class="detail-map-content">
      <h2 class="detail-title">
        {{ selectedPlace.title || '이름 없음' }}
      </h2>

      <div class="detail-information">
        <span class="detail-label">주소</span>

        <p class="detail-value">
          {{
            selectedPlace.addr1 ||
            '주소 정보 없음'
          }}

          <span
            v-if="selectedPlace.addr2"
            class="detail-address-extra"
          >
            {{ selectedPlace.addr2 }}
          </span>
        </p>
      </div>

      <div class="detail-information">
        <span class="detail-label">전화번호</span>

        <p class="detail-value">
          {{
            selectedPlace.tel ||
            '전화번호 정보 없음'
          }}
        </p>
      </div>

      <a
        v-if="osmMapLink"
        :href="osmMapLink"
        target="_blank"
        rel="noopener noreferrer"
        class="open-map-button"
      >
        큰 지도에서 보기
      </a>
    </div>
  </template>

  <!-- 아무 장소도 선택하지 않은 경우 -->
  <div
    v-else
    class="detail-empty"
  >
    <span class="detail-empty-icon">🗺️</span>

    <strong>장소를 선택해 주세요</strong>

    <p>
      카드를 클릭하면 이곳에<br />
      지도와 상세정보가 표시됩니다.
    </p>
  </div>
</aside>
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
  white-space: nowrap;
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
/* ========================================
   카드 목록 + 상세보기 최종 배치
======================================== */

/* 상세 패널을 놓을 공간 확보 */
.page {
  max-width: 1280px;
}

/* 카드 목록과 상세 패널을 좌우로 배치 */
.content-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  align-items: start;
  gap: 28px;
}

/* 기존 card-list 설정 정리 */
.content-layout .card-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  min-height: 0;
  margin-top: 0;
  padding: 0;
  border: 0;
  background-color: transparent;
}

/* 기존 card 여백 정리 */
.content-layout .card {
  overflow: hidden;
  margin: 0;
  padding: 0;
  border: 1px solid #dfe3ea;
  border-radius: 14px;
  background-color: #ffffff;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

/* 카드에 마우스를 올렸을 때 */
.content-layout .card:hover {
  transform: translateY(-4px);
  border-color: #839ce8;
  box-shadow: 0 10px 24px rgba(30, 50, 90, 0.13);
}

/* 키보드로 카드를 선택할 때 */
.content-layout .card:focus-visible {
  outline: 3px solid rgba(49, 91, 214, 0.3);
  outline-offset: 3px;
}

/* 현재 클릭한 카드 */
.content-layout .card--selected {
  border-color: #315bd6;
  box-shadow: 0 0 0 3px rgba(49, 91, 214, 0.16);
}

/* 카드 이미지 비율 통일 */
.content-layout .card-image,
.content-layout .image-placeholder {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 10;
}

.content-layout .card-image {
  display: block;
  object-fit: cover;
}

/* 오른쪽 상세 패널 */
.detail-panel {
  position: sticky;
  top: 24px;
  overflow: hidden;
  min-height: 430px;
  border: 1px solid #dfe3ea;
  border-radius: 16px;
  background-color: #ffffff;
  box-shadow: 0 8px 28px rgba(30, 45, 75, 0.09);
}

/* 상세 패널 위쪽 */
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px 12px;
}

/* 상세 카테고리 */
.detail-category {
  display: inline-block;
  padding: 5px 9px;
  border-radius: 999px;
  background-color: #edf2ff;
  color: #315bd6;
  font-size: 12px;
  font-weight: 700;
}

/* 닫기 버튼 */
.detail-close-button {
  display: flex;
  width: 34px;
  height: 34px;
  padding: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background-color: #f0f2f6;
  color: #555e6b;
  font-size: 24px;
  cursor: pointer;
}

.detail-close-button:hover {
  background-color: #e1e5ec;
}

/* 상세 이미지 */
.detail-image,
.detail-image-placeholder {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 10;
}

.detail-image {
  display: block;
  object-fit: cover;
}

.detail-image-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #edf0f5;
  color: #7a8290;
}

/* 상세 장소명 */
.detail-title {
  margin: 0;
  padding: 22px 20px 16px;
  font-size: 24px;
  line-height: 1.4;
}

/* 주소 및 전화번호 */
.detail-information {
  padding: 0 20px 18px;
}

.detail-label {
  display: block;
  margin-bottom: 6px;
  color: #315bd6;
  font-size: 13px;
  font-weight: 700;
}

.detail-value {
  margin: 0;
  color: #48515e;
  line-height: 1.65;
}

.detail-address-extra {
  display: block;
  margin-top: 3px;
}

/* 카드를 선택하지 않은 상태 */
.detail-empty {
  display: flex;
  min-height: 430px;
  padding: 40px 24px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  color: #6f7784;
  text-align: center;
}

.detail-empty-icon {
  margin-bottom: 14px;
  font-size: 36px;
}

.detail-empty strong {
  color: #303846;
  font-size: 18px;
}

.detail-empty p {
  margin: 10px 0 0;
  line-height: 1.6;
}

/* 화면이 좁으면 상세 패널을 카드 아래로 이동 */
@media (max-width: 1000px) {
  .content-layout {
    grid-template-columns: 1fr;
  }

  .detail-panel {
    position: static;
  }
}

/* 모바일에서는 카드 한 줄에 하나 */
@media (max-width: 650px) {
  .content-layout .card-list {
    grid-template-columns: 1fr;
  }
}
/* 카드 목록과 지도 상세 패널 */
.content-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 460px;
  align-items: start;
  gap: 28px;
}

/* 상세 패널 */
.detail-panel {
  position: sticky;
  top: 24px;
  overflow: hidden;
  min-height: 520px;
  border: 1px solid #dfe3ea;
  border-radius: 16px;
  background-color: #ffffff;
  box-shadow: 0 8px 28px rgba(30, 45, 75, 0.09);
}

/* 지도 위쪽 */
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
}

.detail-category {
  padding: 5px 9px;
  border-radius: 999px;
  background-color: #edf2ff;
  color: #315bd6;
  font-size: 12px;
  font-weight: 700;
}

.detail-close-button {
  display: flex;
  width: 34px;
  height: 34px;
  padding: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background-color: #f0f2f6;
  color: #555e6b;
  font-size: 24px;
  cursor: pointer;
}

/* Leaflet 지도가 표시될 영역 */
.detail-map {
  width: 100%;
  height: 360px;
  background-color: #e8ecef;
}

/* 지도 아래 장소 정보 */
.detail-map-content {
  padding: 20px;
}

.detail-title {
  margin: 0 0 20px;
  font-size: 24px;
  line-height: 1.4;
}

.detail-information {
  margin-bottom: 18px;
}

.detail-label {
  display: block;
  margin-bottom: 6px;
  color: #315bd6;
  font-size: 13px;
  font-weight: 700;
}

.detail-value {
  margin: 0;
  color: #48515e;
  line-height: 1.65;
}

.detail-address-extra {
  display: block;
  margin-top: 3px;
}

/* 큰 지도 보기 버튼 */
.open-map-button {
  display: block;
  margin-top: 24px;
  padding: 12px 16px;
  border-radius: 9px;
  background-color: #315bd6;
  color: #ffffff;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
}

/* 지도 오류 */
.map-error-message {
  margin: 14px;
  padding: 12px;
  border-radius: 8px;
  background-color: #fff1f1;
  color: #b42318;
  line-height: 1.5;
}

/* 아무 장소도 선택하지 않았을 때 */
.detail-empty {
  display: flex;
  min-height: 520px;
  padding: 40px 24px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  color: #6f7784;
  text-align: center;
}

.detail-empty-icon {
  margin-bottom: 14px;
  font-size: 38px;
}

.detail-empty strong {
  color: #303846;
  font-size: 18px;
}

.detail-empty p {
  margin: 10px 0 0;
  line-height: 1.6;
}

/* 화면이 좁아지면 지도 상세를 아래로 이동 */
@media (max-width: 1050px) {
  .content-layout {
    grid-template-columns: 1fr;
  }

  .detail-panel {
    position: static;
  }
}
</style>