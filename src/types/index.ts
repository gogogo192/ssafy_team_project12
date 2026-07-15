export interface Post {
  id: string;
  title: string;
  content: string;
  password: string; // 암호화된 비밀번호
  createdAt: string; // ISO 형식
  updatedAt?: string; // 수정일
  views: number;
  likes: number;
  category?: string; // 카테고리
  tags?: string[]; // 태그 배열
}

export interface PostState {
  posts: Post[];
  currentPage: number;
  itemsPerPage: number;
}

export type PageType = 'list' | 'detail' | 'create' | 'edit';