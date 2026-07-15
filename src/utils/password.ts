/**
 * 간단한 Base64 기반 비밀번호 암호화
 * 실제 운영 환경에서는 bcrypt 권장
 */
export const passwordService = {
  // 비밀번호 해시 (Base64 인코딩)
  hashPassword(password: string): string {
    return btoa(password);
  },

  // 비밀번호 비교
  comparePassword(plainPassword: string, hashedPassword: string): boolean {
    return this.hashPassword(plainPassword) === hashedPassword;
  },

  // 비밀번호 유효성 검증
  validatePassword(password: string): { valid: boolean; message: string } {
    if (!password || password.length === 0) {
      return { valid: false, message: '비밀번호를 입력하세요' };
    }
    if (password.length < 4) {
      return { valid: false, message: '비밀번호는 4자 이상이어야 합니다' };
    }
    return { valid: true, message: '' };
  }
};