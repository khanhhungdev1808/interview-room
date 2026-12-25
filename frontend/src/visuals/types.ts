/** look: đang xét. good: đúng, đã xong. off: đã loại. mark: đáng chú ý. */
export type Tone = 'look' | 'good' | 'off' | 'mark'
export interface Cell { v: string | number; tone?: Tone; /** Chữ nhỏ dưới ô. */ sub?: string | number }
export interface Row { label?: string; cells: Cell[]; pointers?: { at: number; name: string }[]; /** Vẽ thành cột cao thấp thay vì ô vuông. */ bars?: boolean; empty?: string }
export interface Net {
  width: number
  height: number
  nodes: { id: string | number; x: number; y: number; label: string | number; tone?: Tone; note?: string }[]
  links: { from: string | number; to: string | number; tone?: Tone; arrow?: boolean }[]
}
export interface Frame { say: string; rows?: Row[]; net?: Net; /** Dòng code đang chạy, đếm từ 1. */ line?: number; facts?: [string, string | number][] }
export type Values = Record<string, never>
export interface Field { name: string; label: string; kind: 'numbers' | 'number' | 'text' | 'choice'; start: string; max?: number; options?: string[]; /** Trả về lời nhắc nếu dữ liệu chưa hợp lệ. */ check?: (v: never) => string | undefined; /** Tự sắp xếp trước khi chạy. */ sort?: boolean }
export interface Demo { title: string; code: string[]; fields: Field[]; frames: (v: never) => Frame[] }
