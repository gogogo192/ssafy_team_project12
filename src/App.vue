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
// 선택한 카테고리와 검색어에 맞는 데이터만 추출
const cards = computed(() => {
  const keyword = normalizeForSearch(searchText.value)

  return allCards.filter((item) => {
    const matchesCategory =
      item.category === selectedCategory.value

    if (!matchesCategory) {
      return false
    }

    // 검색어가 없으면 선택한 카테고리 전체 표시
    if (!keyword) {
      return true
    }

    // 장소명·주소·전화번호 일반 검색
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

    if (searchableText.includes(keyword)) {
      return true
    }

    // 초성만 입력한 경우가 아니면 검색 종료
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

    return choseongText.includes(keyword)
  })
})

// 한 페이지에 표시할 카드 개수
const itemsPerPage = 6

// 현재 페이지
const currentPage = ref(1)

// 전체 페이지 수
const totalPages = computed(() =>
  Math.max(
    1,
    Math.ceil(cards.value.length / itemsPerPage),
  ),
)

// 현재 페이지에 표시할 카드
const paginatedCards = computed(() => {
  const startIndex =
    (currentPage.value - 1) * itemsPerPage

  const endIndex = startIndex + itemsPerPage

  return cards.value.slice(startIndex, endIndex)
})

// 한 번에 표시할 페이지 번호
const visiblePages = computed(() => {
  const maxVisiblePages = 5
  const total = totalPages.value
  const current = currentPage.value

  const startPage = Math.max(
    1,
    Math.min(
      current - 2,
      total - maxVisiblePages + 1,
    ),
  )

  const endPage = Math.min(
    total,
    startPage + maxVisiblePages - 1,
  )

  return Array.from(
    { length: endPage - startPage + 1 },
    (_, index) => startPage + index,
  )
})

// 현재 표시 중인 첫 번째 항목 번호
const firstItemNumber = computed(() => {
  if (cards.value.length === 0) {
    return 0
  }

  return (
    (currentPage.value - 1) * itemsPerPage + 1
  )
})

// 현재 표시 중인 마지막 항목 번호
const lastItemNumber = computed(() =>
  Math.min(
    currentPage.value * itemsPerPage,
    cards.value.length,
  ),
)

// 페이지 이동
const goToPage = async (pageNumber) => {
  const safePage = Math.min(
    Math.max(pageNumber, 1),
    totalPages.value,
  )

  currentPage.value = safePage
  selectedPlace.value = null

  await nextTick()

  document
    .querySelector('#tourism')
    ?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
}

// 검색어나 카테고리가 변경되면 1페이지로 이동
watch(
  [searchText, selectedCategory],
  () => {
    currentPage.value = 1
    selectedPlace.value = null
  },
)
console.log('전체 데이터:', allCards)
console.log('카테고리 정보:', categories)
</script>

<template>
  <div id="top" class="app-shell">
    <!-- 상단 내비게이션 -->
    <header class="site-header">
      <div class="site-header__inner">
        <a
          href="#top"
          class="brand"
        >
          <span class="brand-symbol">●</span>
          <span>대전마실</span>
        </a>

        <nav
          class="main-nav"
          aria-label="주요 메뉴"
        >
          <a href="#top">홈</a>

          <a
            href="#tourism"
            class="main-nav__active"
          >
            지역 관광
          </a>

          <a href="#community">
            동네 이야기
          </a>

          <a href="#tourism">
            맛집
          </a>

          <a href="#tourism">
            행사
          </a>
        </nav>
      </div>
    </header>

    <!-- 히어로 영역 -->
    <section class="hero-section">
      <div class="hero-copy">
        <p class="hero-eyebrow">
          DAEJEON LOCAL DISCOVERY
        </p>

        <h1>
          머물수록 남는 도시,<br />
          대전
        </h1>

        <p class="hero-description">
          대전의 장소와 이야기를 발견하고,
          지역 주민과 관광객이 함께 정보를 나눠보세요.
        </p>

        <!-- 검색창 -->
        <div class="hero-search">
          <span
            class="hero-search__icon"
            aria-hidden="true"
          >
            ⌕
          </span>

          <input
            v-model="searchText"
            type="search"
            placeholder="장소명, 주소 또는 초성으로 검색하세요"
            aria-label="지역 관광 정보 검색"
          />

          <button
            v-if="searchText"
            type="button"
            class="search-clear-button"
            @click="searchText = ''"
          >
            지우기
          </button>
        </div>
      </div>

      <!-- 이미지 없이도 보이는 장식 영역 -->
      <div
        class="hero-visual"
        aria-hidden="true"
      >
        <div class="hero-circle hero-circle--large"></div>
        <div class="hero-circle hero-circle--small"></div>

        <div class="hero-location-mark">
          <span>●</span>
        </div>

        <strong>DAEJEON</strong>
      </div>
    </section>

    <!-- 서비스 안내 띠 -->
    <section
      id="community"
      class="feature-strip"
    >
      <article class="feature-item">
        <span class="feature-icon">💬</span>

        <div>
          <strong>익명 동네 이야기</strong>
          <p>주민과 관광객이 자유롭게 정보를 공유합니다.</p>
        </div>
      </article>

      <article class="feature-item">
        <span class="feature-icon">🗂️</span>

        <div>
          <strong>공공 관광 데이터</strong>
          <p>대전·충청권의 다양한 장소를 한눈에 찾습니다.</p>
        </div>
      </article>

      <article class="feature-item">
        <span class="feature-icon">🗺️</span>

        <div>
          <strong>지도 기반 상세보기</strong>
          <p>카드를 선택하면 위치와 상세정보를 확인합니다.</p>
        </div>
      </article>
    </section>

    <!-- 관광 정보 본문 -->
    <main
      id="tourism"
      class="main-content"
    >
      <div class="section-heading">
        <div>
          <p class="section-eyebrow">
            EXPLORE DAEJEON
          </p>

          <h2>지역 관광 정보</h2>

          <p>
            원하는 유형을 선택하고 대전의 장소를 살펴보세요.
          </p>
        </div>

        <strong class="result-count">
  {{ selectedCategoryLabel }}
  {{ cards.length }}개

  <span v-if="cards.length > 0">
    · {{ firstItemNumber }}–{{ lastItemNumber }}번째
  </span>
</strong>
      </div>

      <!-- 카테고리 -->
      <section
        class="category-section"
        aria-label="관광 정보 유형"
      >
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

          <strong class="category-count">
            {{ category.count }}
          </strong>
        </button>
      </section>

      <!-- 카드 목록 + 지도 상세 -->
      <section class="content-layout">
        <!-- 왼쪽 카드 목록 -->
        <section
          class="card-list"
          aria-live="polite"
        >
          <article
            v-for="(item, index) in paginatedCards"
            :key="`${item.category}-${item.contentid || index}`"
            class="place-card"
            :class="{
              'place-card--selected':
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
            <div class="place-card__media">
              <img
                v-if="item.firstimage || item.firstimage2"
                :src="item.firstimage || item.firstimage2"
                :alt="item.title"
              />

              <div
                v-else
                class="image-placeholder"
              >
                이미지 없음
              </div>

              <span
                v-if="
                  selectedPlace &&
                  selectedPlace.category === item.category &&
                  selectedPlace.contentid === item.contentid
                "
                class="selected-badge"
              >
                선택됨
              </span>
            </div>

            <div class="place-card__content">
              <span class="card-category">
                {{ item.categoryLabel }}
              </span>

              <h3>
                {{ item.title || '이름 없음' }}
              </h3>

              <p>
                <span aria-hidden="true">●</span>

                {{
                  item.addr1 ||
                  '주소 정보 없음'
                }}

                <span v-if="item.addr2">
                  {{ item.addr2 }}
                </span>
              </p>
            </div>
          </article>

          <div
            v-if="cards.length === 0"
            class="empty-message"
          >
            <strong>검색 결과가 없습니다.</strong>

            <p>
              다른 검색어나 카테고리를 선택해 보세요.
            </p>
          </div>
          <!-- 페이지네이션 -->
<nav
  v-if="cards.length > 0 && totalPages > 1"
  class="pagination"
  aria-label="관광 정보 페이지 이동"
>
  <button
    type="button"
    class="pagination-button pagination-button--wide"
    :disabled="currentPage === 1"
    @click="goToPage(currentPage - 1)"
  >
    이전
  </button>

  <button
    v-if="visiblePages[0] > 1"
    type="button"
    class="pagination-button"
    @click="goToPage(1)"
  >
    1
  </button>

  <span
    v-if="visiblePages[0] > 2"
    class="pagination-ellipsis"
  >
    …
  </span>

  <button
    v-for="pageNumber in visiblePages"
    :key="pageNumber"
    type="button"
    class="pagination-button"
    :class="{
      'pagination-button--active':
        currentPage === pageNumber,
    }"
    :aria-current="
      currentPage === pageNumber
        ? 'page'
        : undefined
    "
    @click="goToPage(pageNumber)"
  >
    {{ pageNumber }}
  </button>

  <span
    v-if="
      visiblePages[
        visiblePages.length - 1
      ] < totalPages - 1
    "
    class="pagination-ellipsis"
  >
    …
  </span>

  <button
    v-if="
      visiblePages[
        visiblePages.length - 1
      ] < totalPages
    "
    type="button"
    class="pagination-button"
    @click="goToPage(totalPages)"
  >
    {{ totalPages }}
  </button>

  <button
    type="button"
    class="pagination-button pagination-button--wide"
    :disabled="currentPage === totalPages"
    @click="goToPage(currentPage + 1)"
  >
    다음
  </button>
</nav>
        </section>

        <!-- 오른쪽 지도 상세 패널 -->
        <aside class="detail-panel">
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

            <!-- Leaflet 지도 -->
            <div
              ref="mapContainer"
              class="detail-map"
              aria-label="선택한 장소 지도"
            ></div>

            <p
              v-if="mapError"
              class="map-error-message"
            >
              {{ mapError }}
            </p>

            <div class="detail-body">
              <h2>
                {{ selectedPlace.title || '이름 없음' }}
              </h2>

              <div class="detail-information">
                <span class="detail-label">
                  주소
                </span>

                <p>
                  {{
                    selectedPlace.addr1 ||
                    '주소 정보 없음'
                  }}

                  <span v-if="selectedPlace.addr2">
                    {{ selectedPlace.addr2 }}
                  </span>
                </p>
              </div>

              <div class="detail-information">
                <span class="detail-label">
                  전화번호
                </span>

                <p>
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

          <div
            v-else
            class="detail-empty"
          >
            <span>🗺️</span>

            <strong>장소를 선택해 주세요</strong>

            <p>
              카드를 클릭하면 지도와<br />
              상세정보가 표시됩니다.
            </p>
          </div>
        </aside>
      </section>
    </main>

    <footer class="site-footer">
      <strong>대전마실</strong>
      <span>머물수록 남는 도시, 대전</span>
    </footer>
  </div>
</template>

<style scoped>
:global(:root) {
  --brand: #087a4b;
  --brand-dark: #045d39;
  --brand-soft: #e8f5ee;
  --navy: #102846;
  --text: #172033;
  --muted: #667386;
  --background: #f3f7fa;
  --surface: #ffffff;
  --line: #dce4ea;
  --shadow:
    0 12px 34px rgba(30, 52, 78, 0.1);
}

:global(*) {
  box-sizing: border-box;
}

:global(html) {
  scroll-behavior: smooth;
}

:global(body) {
  margin: 0;
  min-width: 320px;
  background:
    radial-gradient(
      circle at 10% 15%,
      rgba(82, 189, 137, 0.09),
      transparent 25%
    ),
    var(--background);
  color: var(--text);
  font-family:
    Arial,
    "Noto Sans KR",
    sans-serif;
}

:global(button),
:global(input) {
  font: inherit;
}

:global(#app) {
  width: 100%;
}

.app-shell {
  min-height: 100vh;
}

/* 상단 내비게이션 */
.site-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  border-bottom: 1px solid rgba(220, 228, 234, 0.9);
  background-color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
}

.site-header__inner {
  display: flex;
  width: min(1420px, calc(100% - 40px));
  min-height: 66px;
  margin: 0 auto;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--navy);
  font-size: 25px;
  font-weight: 900;
  text-decoration: none;
}

.brand-symbol {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 50% 50% 50% 10%;
  background-color: var(--brand);
  color: white;
  font-size: 15px;
  transform: rotate(-45deg);
}

.brand-symbol::first-letter {
  transform: rotate(45deg);
}

.main-nav {
  display: flex;
  align-self: stretch;
  gap: 38px;
}

.main-nav a {
  display: flex;
  position: relative;
  align-items: center;
  color: #344054;
  font-size: 15px;
  font-weight: 700;
  text-decoration: none;
}

.main-nav a:hover {
  color: var(--brand);
}

.main-nav__active {
  color: var(--brand) !important;
}

.main-nav__active::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  border-radius: 99px 99px 0 0;
  background-color: var(--brand);
  content: "";
}

/* 히어로 */
.hero-section {
  display: grid;
  position: relative;
  overflow: hidden;
  grid-template-columns: 1.15fr 0.85fr;
  width: min(1420px, calc(100% - 40px));
  min-height: 330px;
  margin: 24px auto 16px;
  padding: 50px 64px;
  border: 1px solid rgba(188, 214, 203, 0.75);
  border-radius: 22px;
  background:
    linear-gradient(
      112deg,
      #eef9f3 0%,
      #f8fcfb 48%,
      #e2f0fb 100%
    );
  box-shadow: var(--shadow);
}

.hero-section::before {
  position: absolute;
  right: -100px;
  bottom: -180px;
  width: 520px;
  height: 520px;
  border-radius: 50%;
  background-color: rgba(65, 159, 119, 0.12);
  content: "";
}

.hero-copy {
  position: relative;
  z-index: 2;
}

.hero-eyebrow,
.section-eyebrow {
  margin: 0 0 10px;
  color: var(--brand);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.hero-copy h1 {
  margin: 0;
  color: var(--navy);
  font-size: clamp(38px, 4vw, 58px);
  line-height: 1.13;
  letter-spacing: -0.045em;
}

.hero-description {
  margin: 18px 0 28px;
  color: #4f5d6b;
  font-size: 17px;
  line-height: 1.7;
}

.hero-search {
  display: flex;
  width: min(650px, 100%);
  height: 58px;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  border: 1px solid #cfdbe2;
  border-radius: 13px;
  background-color: white;
  box-shadow: 0 10px 24px rgba(45, 69, 92, 0.12);
}

.hero-search:focus-within {
  border-color: var(--brand);
  box-shadow:
    0 0 0 4px rgba(8, 122, 75, 0.1),
    0 10px 24px rgba(45, 69, 92, 0.12);
}

.hero-search__icon {
  color: #65778b;
  font-size: 28px;
}

.hero-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  color: var(--text);
  font-size: 16px;
}

.search-clear-button {
  border: 0;
  background: none;
  color: var(--brand);
  font-weight: 800;
  cursor: pointer;
}

/* 히어로 오른쪽 장식 */
.hero-visual {
  display: flex;
  position: relative;
  z-index: 1;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}

.hero-visual strong {
  position: relative;
  z-index: 2;
  color: rgba(16, 40, 70, 0.84);
  font-size: clamp(30px, 5vw, 66px);
  letter-spacing: 0.12em;
}

.hero-location-mark {
  display: grid;
  position: relative;
  z-index: 2;
  width: 96px;
  height: 96px;
  margin-bottom: 20px;
  place-items: center;
  border-radius: 50% 50% 50% 12%;
  background-color: var(--brand);
  box-shadow: 0 18px 34px rgba(8, 122, 75, 0.24);
  transform: rotate(-45deg);
}

.hero-location-mark span {
  color: white;
  font-size: 34px;
  transform: rotate(45deg);
}

.hero-circle {
  position: absolute;
  border-radius: 50%;
}

.hero-circle--large {
  width: 270px;
  height: 270px;
  background-color: rgba(255, 255, 255, 0.65);
}

.hero-circle--small {
  top: 30px;
  right: 50px;
  width: 90px;
  height: 90px;
  background-color: rgba(69, 152, 205, 0.14);
}

/* 안내 띠 */
.feature-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: min(1420px, calc(100% - 40px));
  margin: 0 auto 34px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--surface);
  box-shadow: 0 7px 24px rgba(36, 56, 76, 0.07);
}

.feature-item {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 15px;
  padding: 20px 25px;
}

.feature-item + .feature-item {
  border-left: 1px solid var(--line);
}

.feature-icon {
  display: grid;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  place-items: center;
  border-radius: 13px;
  background-color: var(--brand-soft);
}

.feature-item strong {
  font-size: 15px;
}

.feature-item p {
  overflow: hidden;
  margin: 5px 0 0;
  color: var(--muted);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 관광 정보 본문 */
.main-content {
  width: min(1420px, calc(100% - 40px));
  margin: 0 auto;
  padding: 0 0 70px;
}

.section-heading {
  display: flex;
  margin-bottom: 20px;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
}

.section-heading h2 {
  margin: 0;
  color: var(--navy);
  font-size: 30px;
  letter-spacing: -0.03em;
}

.section-heading p:not(.section-eyebrow) {
  margin: 8px 0 0;
  color: var(--muted);
}

.result-count {
  color: var(--brand);
}

/* 카테고리 */
.category-section {
  display: flex;
  overflow-x: auto;
  gap: 10px;
  margin-bottom: 22px;
  padding-bottom: 4px;
}

.category-button {
  display: flex;
  min-width: max-content;
  min-height: 48px;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: var(--surface);
  color: #344054;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.category-button:hover {
  border-color: #8dbba4;
  transform: translateY(-2px);
}

.category-button--active {
  border-color: var(--brand);
  background-color: var(--brand);
  color: white;
  box-shadow: 0 8px 18px rgba(8, 122, 75, 0.18);
}

.category-name {
  font-weight: 800;
  white-space: nowrap;
}

.category-count {
  color: inherit;
}

/* 카드 + 상세 패널 */
.content-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  align-items: start;
  gap: 28px;
}

.card-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.place-card {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 15px;
  background-color: var(--surface);
  box-shadow: 0 7px 22px rgba(33, 54, 75, 0.07);
  cursor: pointer;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.place-card:hover {
  border-color: #8dbba4;
  box-shadow: 0 15px 32px rgba(35, 58, 78, 0.13);
  transform: translateY(-4px);
}

.place-card:focus-visible {
  outline: 4px solid rgba(8, 122, 75, 0.2);
  outline-offset: 3px;
}

.place-card--selected {
  border-color: var(--brand);
  box-shadow:
    0 0 0 3px rgba(8, 122, 75, 0.12),
    0 15px 32px rgba(35, 58, 78, 0.13);
}

.place-card__media {
  position: relative;
  aspect-ratio: 16 / 9;
  background-color: #e8edef;
}

.place-card__media img,
.image-placeholder {
  width: 100%;
  height: 100%;
}

.place-card__media img {
  display: block;
  object-fit: cover;
}

.image-placeholder {
  display: grid;
  place-items: center;
  color: #788692;
}

.selected-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 6px 10px;
  border-radius: 999px;
  background-color: var(--brand);
  color: white;
  font-size: 12px;
  font-weight: 800;
}

.place-card__content {
  padding: 17px;
}

.card-category,
.detail-category {
  display: inline-block;
  padding: 5px 9px;
  border: 1px solid #bcd8c9;
  border-radius: 999px;
  background-color: var(--brand-soft);
  color: var(--brand);
  font-size: 12px;
  font-weight: 800;
}

.place-card h3 {
  margin: 11px 0 9px;
  color: var(--navy);
  font-size: 20px;
  line-height: 1.35;
}

.place-card p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.6;
}

.place-card p > span:first-child {
  margin-right: 5px;
  color: var(--brand);
  font-size: 9px;
}

/* 상세 패널 */
.detail-panel {
  position: sticky;
  top: 90px;
  overflow: hidden;
  min-height: 570px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background-color: var(--surface);
  box-shadow: var(--shadow);
}

.detail-header {
  display: flex;
  min-height: 58px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
}

.detail-close-button {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background-color: #f0f3f5;
  color: #4b5865;
  font-size: 23px;
  cursor: pointer;
}

.detail-map {
  width: 100%;
  height: 310px;
  background-color: #e8ecef;
}

.detail-body {
  padding: 22px;
}

.detail-body h2 {
  margin: 0 0 22px;
  color: var(--navy);
  font-size: 26px;
  line-height: 1.35;
}

.detail-information {
  margin-bottom: 18px;
}

.detail-label {
  display: block;
  margin-bottom: 6px;
  color: var(--brand);
  font-size: 13px;
  font-weight: 900;
}

.detail-information p {
  margin: 0;
  color: #4e5a67;
  line-height: 1.65;
}

.detail-information p span {
  display: block;
}

.open-map-button {
  display: block;
  margin-top: 24px;
  padding: 14px;
  border-radius: 10px;
  background-color: var(--brand);
  color: white;
  font-weight: 900;
  text-align: center;
  text-decoration: none;
}

.open-map-button:hover {
  background-color: var(--brand-dark);
}

.map-error-message {
  margin: 14px;
  padding: 12px;
  border-radius: 8px;
  background-color: #fff0f0;
  color: #b42318;
}

.detail-empty {
  display: flex;
  min-height: 570px;
  padding: 40px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  color: var(--muted);
  text-align: center;
}

.detail-empty > span {
  margin-bottom: 14px;
  font-size: 42px;
}

.detail-empty strong {
  color: var(--navy);
  font-size: 18px;
}

.detail-empty p {
  margin: 10px 0 0;
  line-height: 1.7;
}

.empty-message {
  grid-column: 1 / -1;
  padding: 80px 30px;
  border: 1px dashed #b8c5cd;
  border-radius: 15px;
  color: var(--muted);
  text-align: center;
}

.empty-message strong {
  color: var(--navy);
  font-size: 18px;
}

/* 하단 */
.site-footer {
  display: flex;
  min-height: 100px;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border-top: 1px solid var(--line);
  background-color: white;
  color: var(--muted);
}

.site-footer strong {
  color: var(--brand);
}

/* 반응형 */
@media (max-width: 1100px) {
  .main-nav {
    gap: 22px;
  }

  .content-layout {
    grid-template-columns: 1fr;
  }

  .detail-panel {
    position: static;
  }
}

@media (max-width: 800px) {
  .site-header__inner,
  .hero-section,
  .feature-strip,
  .main-content {
    width: min(100% - 24px, 1420px);
  }

  .main-nav {
    display: none;
  }

  .hero-section {
    grid-template-columns: 1fr;
    min-height: auto;
    padding: 36px 26px;
  }

  .hero-visual {
    display: none;
  }

  .feature-strip {
    grid-template-columns: 1fr;
  }

  .feature-item + .feature-item {
    border-top: 1px solid var(--line);
    border-left: 0;
  }

  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .card-list {
    grid-template-columns: 1fr;
  }
}
/* 페이지네이션 */
.pagination {
  grid-column: 1 / -1;
  display: flex;
  margin-top: 18px;
  padding: 24px 0 8px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
}

.pagination-button {
  display: grid;
  min-width: 42px;
  height: 42px;
  padding: 0 12px;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 9px;
  background-color: #ffffff;
  color: #344054;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.pagination-button:hover:not(:disabled) {
  border-color: var(--brand);
  color: var(--brand);
  transform: translateY(-2px);
}

.pagination-button--active {
  border-color: var(--brand);
  background-color: var(--brand);
  color: #ffffff;
}

.pagination-button--wide {
  padding-right: 16px;
  padding-left: 16px;
}

.pagination-button:disabled {
  background-color: #f3f5f7;
  color: #a3abb5;
  cursor: not-allowed;
}

.pagination-ellipsis {
  padding: 0 3px;
  color: #7a8593;
  font-weight: 700;
}
</style>