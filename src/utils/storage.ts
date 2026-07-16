import type { Post } from '../types/index';

const STORAGE_KEY = 'posts_board_data';
const SEED_VERSION_KEY = 'posts_board_seed_version';
// 💡 기본 게시글 세트의 버전. 이 값을 바꾸면 다음 접속 시 기본 데이터가 다시 심어집니다.
const SEED_VERSION = '2026-07-16-v1';

export const storageService = {
  /**
   * 모든 게시글 조회 (최신순)
   */
  getAllPosts(): Post[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load posts:', error);
      return [];
    }
  },

  /**
   * 단일 게시글 조회 (ID 기준)
   */
  getPostById(id: string): Post | null {
    const posts = this.getAllPosts();
    return posts.find(p => p.id === id) || null;
  },

  /**
   * 게시글 생성
   */
  createPost(post: Omit<Post, 'id'>): Post {
    const newPost: Post = {
      ...post,
      id: Date.now().toString() // 간단한 고유 ID
    };
    const posts = this.getAllPosts();
    posts.unshift(newPost); // 최신순 배치
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    return newPost;
  },
  /**
   * 게시글 수정
   */
  updatePost(id: string, updates: Partial<Omit<Post, 'id'>>): boolean {
    const posts = this.getAllPosts();
    const index = posts.findIndex(p => p.id === id);
    
    if (index === -1) return false;
    
    posts[index] = {
      ...posts[index],
      ...updates
    } as Post;  // ← 이 한 줄만 추가!
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    return true;
  },
  /**
   * 게시글 삭제
   */
  deletePost(id: string): boolean {
    const posts = this.getAllPosts();
    const initialLength = posts.length;
    const filtered = posts.filter(p => p.id !== id);
    
    if (filtered.length === initialLength) return false; // 삭제할 게시글 없음
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  /**
   * 조회수 증가
   */
  incrementViews(id: string): boolean {
    const posts = this.getAllPosts();
    const post = posts.find(p => p.id === id);
    
    if (!post) return false;
    
    post.views = (post.views || 0) + 1;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    return true;
  },

  /**
   * 좋아요 증가
   */
  incrementLikes(id: string): boolean {
    const posts = this.getAllPosts();
    const post = posts.find(p => p.id === id);
    
    if (!post) return false;
    
    post.likes = (post.likes || 0) + 1;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    return true;
  },

  /**
   * 좋아요 감소
   */
  decrementLikes(id: string): boolean {
    const posts = this.getAllPosts();
    const post = posts.find(p => p.id === id);
    
    if (!post) return false;
    
    post.likes = Math.max(0, (post.likes || 0) - 1);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    return true;
  },

  /**
   * 페이지 단위 게시글 조회
   */
  getPostsByPage(page: number, itemsPerPage: number = 10): {
    posts: Post[];
    total: number;
  } {
    const allPosts = this.getAllPosts();
    const total = allPosts.length;
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    
    return {
      posts: allPosts.slice(start, end),
      total
    };
  },

  /**
   * 제목/내용/태그 검색
   */
  searchPosts(keyword: string): Post[] {
    const posts = this.getAllPosts();
    const lowerKeyword = keyword.toLowerCase();
    
    return posts.filter(
      post =>
        post.title.toLowerCase().includes(lowerKeyword) ||
        post.content.toLowerCase().includes(lowerKeyword) ||
        (post.tags && post.tags.some(tag => tag.toLowerCase().includes(lowerKeyword)))
    );
  },

  /**
   * 모든 데이터 초기화 (개발/테스트 용)
   */
  clearAll(): void {
    localStorage.removeItem(STORAGE_KEY);
  },

  /**
   * 샘플 데이터 생성 (테스트용)
   */
  initializeSampleData(): void {
    const samplePosts: Post[] = [
      {
        id: '1',
        title: '대전마실 커뮤니티 이용 안내',
        content: '안녕하세요, 대전마실 동네 이야기 게시판입니다. 대전·충청 지역 주민과 관광객이 자유롭게 여행 정보와 일상을 나누는 공간이에요. 서로 존중하는 따뜻한 커뮤니티를 함께 만들어가요!',
        password: btoa('1234'),
        createdAt: '2026-07-16T00:20:00.000Z',
        views: 342,
        likes: 41,
        category: '공지사항',
        tags: ['공지', '안내', '이용규칙']
      },
      {
        id: '2',
        title: '성심당 본점 웨이팅 최소화 꿀팁 공유해요',
        content: '주말 성심당 본점은 오전 10시 전에 가는 게 답입니다. 튀김소보로랑 판타롱부추빵은 오후 되면 금방 매진되니 서두르세요. 케이크 부스는 지하로 내려가면 웨이팅이 훨씬 짧아요.',
        password: btoa('bread'),
        createdAt: '2026-07-15T05:40:00.000Z',
        views: 288,
        likes: 63,
        category: '정보공유',
        tags: ['성심당', '대전빵집', '맛집']
      },
      {
        id: '3',
        title: '유성온천 근처 주차 어디가 편한가요?',
        content: '주말에 유성온천족욕체험장 쪽 놀러 가려는데 근처 주차가 마땅치 않네요. 공영주차장 자리가 잘 나는 편인지, 아니면 대중교통이 나을지 조언 부탁드려요!',
        password: btoa('park1'),
        createdAt: '2026-07-14T08:15:00.000Z',
        views: 121,
        likes: 7,
        category: '질문답변',
        tags: ['유성온천', '주차', '질문']
      },
      {
        id: '4',
        title: '한밭수목원 아침 산책 다녀왔어요',
        content: '이른 아침 한밭수목원 한 바퀴 돌고 왔는데 사람도 적고 공기도 좋아서 힐링 그 자체였습니다. 동원과 서원 둘 다 무료라 부담 없고, 옆에 예술의전당이랑 미술관도 있어서 코스로 딱이에요.',
        password: btoa('tree7'),
        createdAt: '2026-07-13T22:05:00.000Z',
        views: 156,
        likes: 24,
        category: '자유게시판',
        tags: ['한밭수목원', '산책', '힐링']
      },
      {
        id: '5',
        title: '대청호 오백리길 라이딩 코스 정리',
        content: '대청호 오백리길 자전거 코스 다녀와서 정리합니다. 초보는 대청댐 물문화관에서 출발해 왕복 20km 정도가 무난해요. 오르막이 좀 있지만 호수 뷰가 계속 이어져서 힘든 줄 모릅니다. 중간에 카페도 몇 곳 있어요.',
        password: btoa('bike88'),
        createdAt: '2026-07-12T07:30:00.000Z',
        views: 203,
        likes: 38,
        category: '정보공유',
        tags: ['대청호', '자전거', '라이딩코스']
      },
      {
        id: '6',
        title: '대전신세계 아트앤사이언스 주말에 많이 붐비나요?',
        content: '아이랑 사이언스콤플렉스 전망대랑 아쿠아리움 가보려는데 주말 오후엔 사람이 많이 몰릴까요? 미리 예매하는 게 나은지, 평일이 나은지 다녀오신 분들 후기 궁금합니다.',
        password: btoa('qna23'),
        createdAt: '2026-07-11T09:50:00.000Z',
        views: 98,
        likes: 5,
        category: '질문답변',
        tags: ['사이언스콤플렉스', '아쿠아리움', '질문']
      },
      {
        id: '7',
        title: '으능정이 스카이로드 야경 진짜 예뻐요',
        content: '밤에 은행동 으능정이 거리 스카이로드 영상 쇼 보고 왔는데 생각보다 규모가 크고 화려하네요. 근처 먹자골목이랑 카페도 많아서 데이트 코스로 강추합니다. 주말 저녁엔 버스킹도 종종 해요.',
        password: btoa('night1'),
        createdAt: '2026-07-10T13:10:00.000Z',
        views: 174,
        likes: 29,
        category: '자유게시판',
        tags: ['으능정이', '스카이로드', '야경']
      },
      {
        id: '8',
        title: '계룡산 초보 등산 코스 추천해드려요',
        content: '계룡산 처음이라면 동학사에서 남매탑 거쳐 큰배재 코스가 무난합니다. 왕복 3~4시간이면 충분하고 길도 잘 정비돼 있어요. 갑사 방향은 단풍철에 특히 예쁘니 가을에 한 번 더 추천!',
        password: btoa('mnt456'),
        createdAt: '2026-07-09T00:45:00.000Z',
        views: 219,
        likes: 33,
        category: '정보공유',
        tags: ['계룡산', '등산', '초보코스']
      },
      {
        id: '9',
        title: '[안내] 7월 대전·충청 지역 축제 일정 모음',
        content: '이번 달 열리는 지역 축제 정리했습니다. 자세한 일정과 장소는 각 시·군 홈페이지에서 확인하시고, 방문 전 우천 여부 꼭 체크하세요. 다들 즐거운 여름 나들이 되시길 바랍니다!',
        password: btoa('fest07'),
        createdAt: '2026-07-08T02:00:00.000Z',
        views: 267,
        likes: 19,
        category: '공지사항',
        tags: ['축제', '7월', '일정']
      },
      {
        id: '10',
        title: '대전 빵지순례 3대장 다녀온 후기',
        content: '성심당은 기본이고, 하레하레랑 골목 안 작은 베이커리들까지 하루에 세 곳 돌았습니다. 배는 터질 것 같았지만 행복했네요. 각자 시그니처가 확실해서 비교하는 재미가 쏠쏠했어요.',
        password: btoa('bread2'),
        createdAt: '2026-07-06T11:25:00.000Z',
        views: 312,
        likes: 55,
        category: '자유게시판',
        tags: ['빵지순례', '대전빵집', '먹방']
      },
      {
        id: '11',
        title: '옥천 당일치기 여행 가능할까요?',
        content: '대전에서 옥천 정지용 생가랑 장계관광지 묶어서 당일치기 하려는데 시간이 빠듯할까요? 대중교통으로 이동하려는데 코스 짜본 분 계시면 동선 조언 부탁드립니다!',
        password: btoa('okq11'),
        createdAt: '2026-07-05T06:35:00.000Z',
        views: 84,
        likes: 4,
        category: '질문답변',
        tags: ['옥천', '당일치기', '질문']
      },
      {
        id: '12',
        title: '엑스포과학공원 한빛탑 주변 산책하기 좋아요',
        content: '엑스포과학공원 리뉴얼 이후 한빛탑 주변이 훨씬 깔끔해졌어요. 갑천 따라 걷다가 대전신세계까지 이어지는 산책 코스가 정말 시원합니다. 저녁엔 음악분수도 있으니 시간 맞춰 가보세요.',
        password: btoa('expo12'),
        createdAt: '2026-07-04T09:00:00.000Z',
        views: 141,
        likes: 17,
        category: '정보공유',
        tags: ['엑스포과학공원', '한빛탑', '산책']
      },
      {
        id: '13',
        title: '대전 오월드 동물원 아이랑 다녀왔어요',
        content: '오월드 주토피아 다녀왔는데 동물 종류도 많고 사파리 버스도 재밌어서 아이가 아주 좋아했어요. 여름엔 낮에 많이 더우니 오전이나 늦은 오후를 노리는 걸 추천합니다. 플라워랜드도 예뻐요.',
        password: btoa('zoo13'),
        createdAt: '2026-07-03T02:20:00.000Z',
        views: 188,
        likes: 22,
        category: '자유게시판',
        tags: ['오월드', '동물원', '아이와함께']
      },
      {
        id: '14',
        title: '공주 공산성·무령왕릉 반나절 코스',
        content: '공주 원도심 반나절 코스 공유합니다. 공산성 성곽 한 바퀴 돌고 무령왕릉과 왕릉원까지 걸어서 이동 가능해요. 근처 공주 한옥마을에서 밤빵이랑 알밤 간식도 꼭 드셔보세요. 백제 감성 가득합니다.',
        password: btoa('gj140'),
        createdAt: '2026-07-01T08:40:00.000Z',
        views: 176,
        likes: 26,
        category: '정보공유',
        tags: ['공주', '공산성', '백제여행']
      },
      {
        id: '15',
        title: '대전역 근처 가성비 숙소 추천 부탁드려요',
        content: '기차로 대전 여행 오는데 대전역 도보권에 깨끗하고 가성비 좋은 숙소 있을까요? 성심당이랑 중앙시장 접근성 좋은 곳이면 더 좋습니다. 실제 묵어보신 분들 추천 기다릴게요!',
        password: btoa('stay15'),
        createdAt: '2026-06-29T12:05:00.000Z',
        views: 109,
        likes: 6,
        category: '질문답변',
        tags: ['대전역', '숙소', '질문']
      },
      {
        id: '16',
        title: '대전 중앙시장 먹거리 탐방기',
        content: '중앙시장에서 칼국수, 튀김, 호떡까지 야무지게 먹고 왔습니다. 오래된 노포들이 많아 정겹고 가격도 착해요. 주차는 조금 불편하니 지하철 중앙로역에서 걸어가는 걸 추천드립니다.',
        password: btoa('mkt160'),
        createdAt: '2026-06-27T04:15:00.000Z',
        views: 152,
        likes: 20,
        category: '자유게시판',
        tags: ['중앙시장', '전통시장', '먹거리']
      },
      {
        id: '17',
        title: '부여 궁남지 연꽃 개화 시기 정보',
        content: '부여 궁남지 연꽃이 슬슬 피기 시작했어요. 보통 7월 중순부터 8월 초가 절정이고, 이른 아침에 가야 활짝 핀 꽃을 볼 수 있습니다. 서동연꽃축제 기간엔 특히 붐비니 참고하세요.',
        password: btoa('lotus17'),
        createdAt: '2026-06-25T22:30:00.000Z',
        views: 134,
        likes: 15,
        category: '정보공유',
        tags: ['부여', '궁남지', '연꽃']
      },
      {
        id: '18',
        title: '유성구 조용한 카페 추천해주세요',
        content: '노트북 들고 오래 작업하기 좋은 유성구 카페 찾고 있어요. 콘센트 넉넉하고 너무 시끄럽지 않은 곳이면 좋겠습니다. 봉명동이나 도룡동 쪽으로 아는 곳 있으면 공유 부탁드려요!',
        password: btoa('cafe18'),
        createdAt: '2026-06-23T07:50:00.000Z',
        views: 96,
        likes: 8,
        category: '질문답변',
        tags: ['유성구', '카페', '질문']
      },
      {
        id: '19',
        title: '갑천 자전거도로 라이딩 일지',
        content: '갑천 자전거도로를 따라 대덕구부터 유성까지 달려봤습니다. 강바람 맞으며 달리니 스트레스가 싹 풀리네요. 노면 상태도 좋고 중간중간 쉼터가 있어 초보 라이더에게도 부담 없는 코스예요.',
        password: btoa('ride19'),
        createdAt: '2026-06-20T09:35:00.000Z',
        views: 118,
        likes: 13,
        category: '자유게시판',
        tags: ['갑천', '자전거', '라이딩']
      },
      {
        id: '20',
        title: '[안내] 게시판 태그 사용 가이드',
        content: '게시글 작성 시 관련 태그를 달아주시면 다른 이웃들이 정보를 찾기 훨씬 수월해집니다. 지역명, 장소명, 주제(맛집/숙소/코스 등)를 조합해 2~4개 정도 달아주시는 걸 추천드려요. 함께 정보를 잘 정리해봐요!',
        password: btoa('tag20'),
        createdAt: '2026-06-18T01:10:00.000Z',
        views: 205,
        likes: 11,
        category: '공지사항',
        tags: ['공지', '태그', '가이드']
      }
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(samplePosts));
    localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
  },

  /**
   * 기본 게시글 보장
   * - 게시글이 하나도 없거나(신규 방문)
   * - 저장된 시드 버전이 현재 버전과 다르면(기본 데이터 갱신)
   * 기본 게시글 20개를 심는다. 그 외에는 사용자가 작성/수정한 데이터를 그대로 유지한다.
   */
  ensureSeedData(): void {
    const storedVersion = localStorage.getItem(SEED_VERSION_KEY);
    const hasData = this.getAllPosts().length > 0;

    if (!hasData || storedVersion !== SEED_VERSION) {
      this.initializeSampleData();
    }
  }
};