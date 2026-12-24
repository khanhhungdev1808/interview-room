/** Bỏ dấu và chữ hoa để gõ "phan tan" vẫn ra "phân tán". */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

/** Mọi từ trong ô tìm đều phải có mặt, không cần đúng thứ tự. */
export function matches(query: string, ...texts: string[]) {
  const text = plain(texts.join(' '))
  return plain(query).split(/\s+/).filter(Boolean).every((word) => text.includes(word))
}
