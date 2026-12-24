<script setup lang="ts">
import StationArt from './StationArt.vue'

defineProps<{ slug: string; line: string; name: string; done: boolean; fresh?: boolean }>()
</script>

<template>
  <span class="stamp" :class="{ done, fresh }">
    <StationArt :slug="slug" :line="line" />
    <span class="name">{{ name }}</span>
    <svg v-if="done" viewBox="0 0 60 60" class="mark" aria-hidden="true"><circle cx="30" cy="30" r="26" /><circle cx="30" cy="30" r="19" /><path d="M20 31l7 8 14-17" /></svg>
  </span>
</template>

<style scoped>
/* Mép răng cưa của con tem: các chấm tròn khoét dọc viền. */
.stamp {
  --tooth: 12px;
  position: relative; display: block; padding: 11px 11px 7px; color: #0f211d; text-align: center;
  background: radial-gradient(circle, #0000 3.6px, #fffdf6 4px) calc(var(--tooth) / -2) calc(var(--tooth) / -2) / var(--tooth) var(--tooth) round,
    linear-gradient(#fffdf6 0 0) center / calc(100% - 12px) calc(100% - 12px) no-repeat;
  filter: drop-shadow(0 1px 2px #0f211d59);
}
.stamp :deep(svg:first-child) { border-radius: 3px; }
.name { display: block; margin-top: 5px; font-weight: 600; font-size: 14px; line-height: 1.25; }
.stamp:not(.done) { filter: none; }
.stamp:not(.done) :deep(svg:first-child) { filter: grayscale(1); opacity: 0.32; }
.mark { position: absolute; right: 1px; bottom: 16px; width: 38%; fill: none; stroke: #b3321c; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; transform: rotate(-14deg); }
.mark circle:first-child { fill: #fffdf6; }
.mark path { stroke-width: 5; }
.fresh .mark { animation: thunk 0.45s 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) backwards; }
@keyframes thunk { from { transform: rotate(10deg) scale(2.6); opacity: 0; } }
</style>
