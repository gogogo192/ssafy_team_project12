import type { Post } from '../types/index';

const STORAGE_KEY = 'posts_board_data';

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
        title: '첫 번째 게시글',
        content: '안녕하세요! 게시판을 시작합니다.',
        password: btoa('1234'),
        createdAt: new Date().toISOString(),
        views: 5,
        likes: 2,
        category: '공지사항',
        tags: ['공지', '안내', '첫글']
      },
      {
        id: '2',
        title: '두 번째 게시글',
        content: '이것은 테스트 게시글입니다.',
        password: btoa('5678'),
        createdAt: new Date().toISOString(),
        views: 3,
        likes: 1,
        category: '자유게시판',
        tags: ['테스트', '일상']
      }
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(samplePosts));
  }
};