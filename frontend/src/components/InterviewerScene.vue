<script setup lang="ts">
export type Mood = 'ask' | 'listen' | 'think' | 'happy'
defineProps<{ mood: Mood }>()
</script>

<template>
  <svg viewBox="0 40 1280 640" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" :class="mood">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b4a86" /><stop offset=".55" stop-color="#d9738a" /><stop offset="1" stop-color="#ffb877" /></linearGradient>
      <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e88f7f" /><stop offset="1" stop-color="#7a4f7f" /></linearGradient>
      <clipPath id="pane"><rect x="600" y="70" width="620" height="400" rx="10" /></clipPath>
    </defs>
    <rect width="1280" height="820" fill="#4a3560" /><rect width="1280" height="570" fill="#523b69" />

    <g clip-path="url(#pane)">
      <rect x="600" y="70" width="620" height="300" fill="url(#sky)" />
      <circle cx="1090" cy="270" r="44" fill="#ffe0a3" />
      <path d="M600 300C680 250 740 262 820 290S1000 250 1080 280 1200 262 1220 270V370H600Z" fill="#8a5b8d" />
      <path d="M612 250h34v120h-34zM654 282h42v88h-42zM1130 236h32v134h-32zM1168 270h48v100h-48zM1010 292h40v78h-40z" fill="#5a3f6e" />
      <path class="windows" d="M620 262h6v8h-6zM632 282h6v8h-6zM664 296h6v8h-6zM1138 252h6v8h-6zM1148 276h6v8h-6zM1180 284h6v8h-6zM1198 300h6v8h-6z" fill="#ffd98f" />
      <rect x="600" y="352" width="620" height="118" fill="url(#river)" />
      <path d="M600 356H1220M680 356C730 266 800 266 850 356 900 266 970 266 1020 356" stroke="#3b2a4d" stroke-width="8" fill="none" />
      <path class="shine" d="M980 396h120M720 414h90M1020 426h60" stroke="#ffd0a0" stroke-width="4" stroke-linecap="round" />
    </g>
    <path d="M600 70h620v400H600zM910 70v400" fill="none" stroke="#2c1f3c" stroke-width="14" stroke-linejoin="round" />

    <g class="person">
      <path d="M740 650C740 510 800 450 900 450s160 60 160 200Z" fill="#1f6f6b" /><path d="M980 456c60 16 80 94 80 194h-90Z" fill="#185a58" />
      <path d="M862 450l38 60 38-60Z" fill="#fff6ea" /><path d="M892 480h16l6 90-14 20-14-20Z" fill="#f2a65a" />
      <g class="head">
        <rect x="874" y="402" width="52" height="62" rx="22" fill="#d99b78" />
        <path d="M826 330c0-64 34-88 74-88s74 24 74 88-30 104-74 104-74-40-74-104Z" fill="#efb591" />
        <path d="M926 246c38 10 48 44 48 84s-26 98-68 104c34-32 48-124 20-188Z" fill="#dd9c79" />
        <path d="M816 328c-12-82 30-122 90-120 68 0 92 52 76 124-8-22-16-38-28-48-34 12-84 8-108-6-14 14-24 30-30 50Z" fill="#2b1d2f" />
        <g fill="none" stroke="#2b1d2f" stroke-width="5"><rect x="846" y="322" width="44" height="34" rx="14" /><rect x="910" y="322" width="44" height="34" rx="14" /><path d="M890 336h20" /></g>
        <g class="eyes" fill="#2b1d2f"><circle cx="869" cy="339" r="5" /><circle cx="933" cy="339" r="5" /></g>
        <path class="smile" d="M878 394c14 12 34 12 46-2" /><path class="grin" d="M876 392c4 24 44 24 50-2z" /><path class="flat" d="M882 397h36" />
      </g>
    </g>

    <rect y="606" width="1280" height="214" fill="#8c4f3f" /><rect y="606" width="1280" height="16" fill="#b5694f" />
    <path d="M1100 522h74v78a14 14 0 0 1-14 14h-46a14 14 0 0 1-14-14Z" fill="#fff6ea" /><path d="M1174 540c34-4 34 50 0 46" fill="none" stroke="#fff6ea" stroke-width="10" />
    <path d="M740 594h180l20 20H724Z" fill="#fff6ea" />
    <g class="pen"><path d="M930 520l10 6-34 66-12 8 2-14Z" fill="#f2a65a" /></g>
  </svg>
</template>

<style scoped>
svg { display: block; height: 100%; aspect-ratio: 2; max-width: 100%; }
.smile, .flat { fill: none; stroke: #8e4a3c; stroke-width: 5; stroke-linecap: round; }
.flat, .grin, .think .smile, .happy .smile { display: none; }
.happy .grin { display: inline; fill: #fff; stroke: #8e4a3c; stroke-width: 4; stroke-linejoin: round; }
.happy .head { animation: nod 1.4s ease-in-out 3; }
.think .flat { display: inline; }
.pen { opacity: 0; }
.think .pen { opacity: 1; animation: write 0.7s ease-in-out infinite alternate; }
.head { transform-origin: 900px 440px; }
.listen .head { animation: nod 1.9s ease-in-out infinite; }
.think .head { transform: rotate(-4deg); }
.think .eyes { transform: translate(-5px, 6px); }
.eyes { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
.think .eyes { animation: none; }
.shine { animation: drift 7s ease-in-out infinite alternate; }
@keyframes nod { 0%, 60%, 100% { transform: translateY(0); } 75% { transform: translateY(7px); } 88% { transform: translateY(-1px); } }
@keyframes blink { 0%, 95%, 100% { transform: scaleY(1); } 97.5% { transform: scaleY(0.1); } }
@keyframes write { from { transform: translate(0, 0); } to { transform: translate(-44px, 4px); } }
@keyframes drift { from { transform: translateX(-12px); } to { transform: translateX(16px); } }
</style>
