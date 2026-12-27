import { useStored } from './useStored'

/** Lựa chọn của lần luyện gần nhất. Ôn tập cũng theo cấp độ này, để cùng một câu không bị chấm lúc dễ lúc khó. learn là mức đang học trên bản đồ, road là lộ trình theo nghề, back và front là ngôn ngữ và framework đã chọn cho lộ trình đó. */
export const useChoice = () => useStored('choice', { track: 'vue', level: 2, question_count: 5, language: 'vi', seconds: 0, learn: 'basic', road: 'all', back: 'laravel', front: 'vue' })
