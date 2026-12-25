import { binarySearch, buckets, slidingWindow, twoPointers, twoSum } from './array'
import { coins, fibonacci } from './dp'
import { bfs, dfs } from './graph'
import { brackets, queue, reverseList } from './linked'
import { bubbleSort, mergeSort, quickSort } from './sort'
import { factorial, heapDemo, searchTree, subsetsDemo } from './tree'
import type { Demo } from './types'

/** Hình chạy từng bước của mỗi bài. Bài không có mặt ở đây thì trang bỏ qua phần này. */
export const demos: Record<string, Demo[]> = {
  'array-string': [twoPointers, slidingWindow],
  'hash-table': [twoSum, buckets],
  'linked-list': [reverseList],
  'stack-queue': [brackets, queue],
  recursion: [factorial, subsetsDemo],
  'binary-search': [binarySearch],
  sorting: [bubbleSort, mergeSort, quickSort],
  'tree-heap': [heapDemo, searchTree],
  graph: [bfs, dfs],
  'dynamic-programming': [coins, fibonacci],
}
