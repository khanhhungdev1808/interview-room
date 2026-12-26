/**
 * Hình cho từng ga: vật chính, hai vật phụ và logo công nghệ nếu bài nói về một sản phẩm cụ thể.
 * Hình 2D là Fluent Emoji Flat của Microsoft (MIT), logo lấy từ SVG Logos (CC0). Xem assets/NGUON.md.
 */
const pictures = import.meta.glob<string>('./assets/pictures/*.svg', { eager: true, query: '?url', import: 'default' })
const logos = import.meta.glob<string>('./assets/logos/*.svg', { eager: true, query: '?url', import: 'default' })
export const picture = (name: string) => pictures[`./assets/pictures/${name}.svg`]
export const logo = (name: string) => logos[`./assets/logos/${name}.svg`]

export const art: Record<string, { things: [string, string, string]; logos?: string[] }> = {
  oop: { things: ['dna', 'package', 'puzzle-piece'] },
  'design-pattern': { things: ['puzzle-piece', 'toolbox', 'yarn'] },
  'data-structures': { things: ['chart-increasing', 'card-index-dividers', 'stopwatch'] },
  'array-string': { things: ['input-numbers', 'left-right-arrow', 'window'] },
  'hash-table': { things: ['card-file-box', 'key', 'label'] },
  'linked-list': { things: ['chains', 'paperclip', 'footprints'] },
  'stack-queue': { things: ['pancakes', 'ticket', 'input-symbols'] },
  recursion: { things: ['nesting-dolls', 'mirror', 'counterclockwise-arrows-button'] },
  'binary-search': { things: ['bullseye', 'magnifying-glass-tilted-left', 'scissors'] },
  sorting: { things: ['bar-chart', 'joker', 'shuffle-tracks-button'] },
  'tree-heap': { things: ['deciduous-tree', 'trophy', 'leaf-fluttering-in-wind'] },
  graph: { things: ['spider-web', 'world-map', 'compass'] },
  'dynamic-programming': { things: ['coin', 'puzzle-piece', 'brain'] },
  git: { things: ['floppy-disk', 'mantelpiece-clock', 'memo'], logos: ['git-icon'] },
  'github-repo': { things: ['file-cabinet', 'cloud', 'package'], logos: ['github-icon'] },
  'git-branch': { things: ['deciduous-tree', 'shuffle-tracks-button', 'link'], logos: ['git-icon'] },
  'git-conflict': { things: ['collision', 'handshake', 'pencil'], logos: ['git-icon'] },
  'git-undo': { things: ['ring-buoy', 'counterclockwise-arrows-button', 'mantelpiece-clock'], logos: ['git-icon'] },
  'pull-request': { things: ['clipboard', 'speech-balloon', 'check-mark-button'], logos: ['github-icon'] },
  'github-actions': { things: ['robot', 'gear', 'check-mark-button'], logos: ['github-actions'] },
  javascript: { things: ['high-voltage', 'globe-with-meridians', 'artist-palette'], logos: ['javascript'] },
  typescript: { things: ['shield', 'puzzle-piece', 'check-mark-button'], logos: ['typescript-icon'] },
  python: { things: ['snake', 'bar-chart', 'test-tube'], logos: ['python'] },
  java: { things: ['hot-beverage', 'laptop', 'mobile-phone'], logos: ['java'] },
  csharp: { things: ['video-game', 'window', 'musical-note'], logos: ['c-sharp'] },
  php: { things: ['elephant', 'globe-with-meridians', 'page-facing-up'], logos: ['php'] },
  sql: { things: ['card-file-box', 'magnifying-glass-tilted-left', 'clipboard'] },
  'go-rust': { things: ['crab', 'racing-car', 'locked'], logos: ['go', 'rust'] },
  'html-css': { things: ['artist-palette', 'triangular-ruler', 'window'], logos: ['html-5', 'css-3'] },
  react: { things: ['brick', 'atom-symbol', 'artist-palette'], logos: ['react'] },
  nextjs: { things: ['high-speed-train', 'desktop-computer', 'newspaper'], logos: ['nextjs-icon'] },
  vue: { things: ['control-knobs', 'bell', 'artist-palette'], logos: ['vue'] },
  angular: { things: ['toolbox', 'office-building', 'triangular-ruler'], logos: ['angular-icon'] },
  nodejs: { things: ['person-juggling', 'gear', 'electric-plug'], logos: ['nodejs-icon'] },
  'spring-boot': { things: ['seedling', 'electric-plug', 'hot-beverage'], logos: ['spring-icon'] },
  laravel: { things: ['magic-wand', 'artist-palette', 'toolbox'], logos: ['laravel'] },
  'aspnet-core': { things: ['classical-building', 'desktop-computer', 'vertical-traffic-light'], logos: ['dotnet'] },
  fastapi: { things: ['racing-car', 'bookmark-tabs', 'check-mark-button'], logos: ['fastapi-icon'] },
  postgresql: { things: ['file-cabinet', 'link', 'key'], logos: ['postgresql', 'mysql-icon'] },
  index: { things: ['open-book', 'bookmark', 'magnifying-glass-tilted-left'] },
  transaction: { things: ['bank', 'money-with-wings', 'locked'] },
  redis: { things: ['brain', 'high-voltage', 'hourglass-not-done'], logos: ['redis'] },
  mongodb: { things: ['leaf-fluttering-in-wind', 'page-facing-up', 'package'], logos: ['mongodb-icon'] },
  elasticsearch: { things: ['magnifying-glass-tilted-right', 'books', 'bar-chart'], logos: ['elasticsearch'] },
  http: { things: ['globe-with-meridians', 'incoming-envelope', 'locked'] },
  rest: { things: ['world-map', 'round-pushpin', 'label'] },
  auth: { things: ['locked-with-key', 'identification-card', 'ticket'], logos: ['jwt-icon'] },
  'web-security': { things: ['shield', 'detective', 'fishing-pole'] },
  websocket: { things: ['telephone-receiver', 'speech-balloon', 'high-voltage'], logos: ['websocket'] },
  graphql: { things: ['bento-box', 'check-mark-button', 'shopping-cart'], logos: ['graphql'] },
  grpc: { things: ['satellite', 'gear', 'satellite-antenna'], logos: ['grpc'] },
  cache: { things: ['ice', 'stopwatch', 'floppy-disk'] },
  'message-queue': { things: ['open-mailbox-with-raised-flag', 'package', 'factory-worker'], logos: ['rabbitmq-icon'] },
  kafka: { things: ['scroll', 'feather', 'books'], logos: ['kafka-icon'] },
  microservices: { things: ['houses', 'link', 'package'] },
  nginx: { things: ['vertical-traffic-light', 'desktop-computer', 'bellhop-bell'], logos: ['nginx'] },
  'system-design': { things: ['cityscape-at-dusk', 'compass', 'gear'] },
  linux: { things: ['penguin', 'keyboard', 'desktop-computer'], logos: ['linux-tux'] },
  docker: { things: ['spouting-whale', 'package', 'ship'], logos: ['docker-icon'] },
  testing: { things: ['test-tube', 'check-mark-button', 'lady-beetle'], logos: ['vitest'] },
  cicd: { things: ['rocket', 'check-mark-button', 'repeat-button'], logos: ['github-actions'] },
  aws: { things: ['cloud', 'desktop-computer', 'money-bag'], logos: ['aws'] },
  kubernetes: { things: ['passenger-ship', 'package', 'compass'], logos: ['kubernetes'] },
  terraform: { things: ['building-construction', 'triangular-ruler', 'brick'], logos: ['terraform-icon'] },
  monitoring: { things: ['bar-chart', 'police-car-light', 'stethoscope'], logos: ['grafana', 'prometheus'] },
  vscode: { things: ['lady-beetle', 'magnifying-glass-tilted-left', 'technologist'], logos: ['visual-studio-code'] },
  'ai-coding': { things: ['technologist', 'robot', 'sparkles'], logos: ['claude-icon'] },
  'llm-api': { things: ['speech-balloon', 'brain', 'electric-plug'], logos: ['openai-icon', 'claude-icon'] },
  rag: { things: ['books', 'robot', 'magnifying-glass-tilted-left'] },
  'ai-agent': { things: ['robot', 'hammer-and-wrench', 'bullseye'] },
  // Chỉ dùng ở trang luyện tập
  hr: { things: ['handshake', 'speech-balloon', 'briefcase'] },
}

/** Mảng phỏng vấn dùng chung hình với một ga. */
const trackArt: Record<string, string> = { spring: 'spring-boot', web: 'http', dsa: 'graph', git: 'git-branch', devops: 'docker', node: 'nodejs', data: 'postgresql', system: 'kafka', ai: 'llm-api' }
const trackLine: Record<string, string> = { vue: 'fe', react: 'fe', laravel: 'be', spring: 'be', sql: 'data', web: 'api', oop: 'nen', dsa: 'algo', git: 'git', devops: 'ops', node: 'be', data: 'data', system: 'sys', ai: 'ai', hr: 'ngon' }
export const artOfTrack = (track: string) => ({ slug: trackArt[track] ?? track, line: trackLine[track] ?? 'nen' })
