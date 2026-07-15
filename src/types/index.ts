export interface Post {
  id: string;
  title: string;
  content: string;
  password: string; // 암호화된 비밀번호
  createdAt: string; // ISO 형식
  views: number;
  likes: number;
}

export interface PostState {
  posts: Post[];
  currentPage: number;
  itemsPerPage: number;
}

export type PageType = 'list' | 'detail' | 'create' | 'edit';