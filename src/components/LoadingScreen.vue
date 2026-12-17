<template>
  <div
    id="loading"
    class="loading-screen"
    role="status"
    aria-live="polite"
    aria-label="页面加载中"
  >
    <!-- 环境背景：半透明磨砂层（透出壁纸的模糊氛围）+ 网格 + 扫描 + 暗角 -->
    <div class="backdrop" aria-hidden="true">
      <div class="veil"></div>
      <div class="grid"></div>
      <div class="axis axis-x"></div>
      <div class="axis axis-y"></div>
      <div class="scan"></div>
      <div class="noise"></div>
      <div class="vignette"></div>
    </div>

    <!-- 取景框角标 -->
    <div class="frame" aria-hidden="true">
      <i class="corner tl"></i>
      <i class="corner tr"></i>
      <i class="corner bl"></i>
      <i class="corner br"></i>
    </div>

    <!-- 四角 HUD 信息 -->
    <div class="hud hud-tl" aria-hidden="true">
      <span class="led"></span>
      <span>SNAV.OS</span>
      <span class="dim">// BOOT SEQUENCE</span>
    </div>
    <div class="hud hud-tr" aria-hidden="true">
      <span class="dim">BUILD</span>
      <span>v{{ version }}</span>
    </div>
    <div class="hud hud-bl" aria-hidden="true">
      <span class="dim">LOCAL TIME</span>
      <span>{{ clock }}</span>
    </div>
    <div class="hud hud-br" aria-hidden="true">
      <span class="dim">MY TERRITORY, MY WAY</span>
    </div>

    <!-- 中央：罗盘仪表 -->
    <div class="stage">
      <div class="dial" aria-hidden="true">
        <div class="dial-halo"></div>
        <div class="dial-sweep"></div>
        <div class="dial-pulse p1"></div>
        <div class="dial-pulse p2"></div>
        <svg class="dial-svg" viewBox="0 0 240 240" fill="none">
          <circle cx="120" cy="120" r="104" stroke="rgba(255, 255, 255, 0.16)" stroke-width="0.75" />
          <g class="ticks">
            <line
              v-for="n in 60"
              :key="n"
              x1="120"
              x2="120"
              :y1="n % 5 === 0 ? 5 : 10"
              y2="16"
              :stroke="n % 5 === 0 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.22)'"
              :stroke-width="n % 5 === 0 ? 1.1 : 0.75"
              stroke-linecap="round"
              :transform="`rotate(${n * 6} 120 120)`"
            />
          </g>
          <circle
            class="ring-dash"
            cx="120"
            cy="120"
            r="78"
            stroke="rgba(255, 255, 255, 0.22)"
            stroke-width="0.75"
            stroke-dasharray="1 6"
          />
          <g
            class="cardinals"
            fill="rgba(255, 255, 255, 0.42)"
            font-size="7"
            font-family="'SF Mono', ui-monospace, Menlo, Consolas, monospace"
            text-anchor="middle"
            letter-spacing="0.5"
          >
            <text x="120" y="32.5">N</text>
            <text x="212" y="122.5">E</text>
            <text x="120" y="213">S</text>
            <text x="28" y="122.5">W</text>
          </g>
          <g class="orbit">
            <circle cx="120" cy="50" r="5" fill="rgba(255, 255, 255, 0.14)" />
            <circle cx="120" cy="50" r="2" fill="#ffffff" />
          </g>
          <g class="needle">
            <path
              d="M120 82 L134 120 L106 120 Z"
              fill="#ffffff"
              stroke="#ffffff"
              stroke-width="7"
              stroke-linejoin="round"
            />
            <path
              d="M120 158 L106 120 L134 120 Z"
              fill="rgba(255, 255, 255, 0.14)"
              stroke="rgba(255, 255, 255, 0.5)"
              stroke-width="5"
              stroke-linejoin="round"
            />
            <circle cx="120" cy="120" r="4.5" fill="#141417" stroke="rgba(255, 255, 255, 0.9)" stroke-width="1.5" />
          </g>
        </svg>
      </div>

      <h1 class="wordmark">SNAVIGATION</h1>
      <p class="subtitle">正在校准你的数字领地</p>
    </div>

    <!-- 底部进度 -->
    <div class="progress-panel">
      <div class="progress-meta">
        <div class="status">
          <Transition name="swap" mode="out-in">
            <span class="status-text" :key="stage.code">
              <span class="status-code">[ {{ stage.code }} ]</span>
              <span class="status-label">{{ stage.label }}</span>
            </span>
          </Transition>
          <span class="caret" aria-hidden="true"></span>
        </div>
        <div class="percent">{{ pctText }}<span>%</span></div>
      </div>
      <div class="track">
        <div class="bar" :style="{ width: progress + '%' }">
          <span class="bar-head"></span>
        </div>
      </div>
      <div class="scale" aria-hidden="true"></div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import packageJson from "@/../package.json";

const props = defineProps({
  // 壁纸是否已就绪
  ready: {
    type: Boolean,
    default: false,
  },
});

const version = packageJson.version;

// ---------- 进度模拟（指数缓动，避免跳变） ----------
const DURATION = 1200;
const progress = ref(0);
let rafId = 0;
let startTime = 0;
let lastTime = 0;

const easeOut = (x) => 1 - Math.pow(1 - x, 3);

const frame = (now) => {
  if (!startTime) {
    startTime = now;
    lastTime = now;
  }
  const dt = Math.min(now - lastTime, 64);
  lastTime = now;
  const k = Math.min((now - startTime) / DURATION, 1);
  const target = props.ready ? 100 : Math.min(99, easeOut(k) * 99);
  const rate = 1 - Math.exp(-dt / 110);
  progress.value = Math.min(100, progress.value + (target - progress.value) * rate);

  if (props.ready && progress.value >= 99.7) {
    progress.value = 100;
    rafId = 0;
    return;
  }
  rafId = requestAnimationFrame(frame);
};

const pctText = computed(() => String(Math.round(progress.value)).padStart(3, "0"));

// ---------- 阶段文案 ----------
const STAGES = [
  { at: 0, code: "01", label: "唤醒导航内核" },
  { at: 26, code: "02", label: "校准空间坐标" },
  { at: 52, code: "03", label: "同步每日视界" },
  { at: 78, code: "04", label: "构建你的领地" },
  { at: 99, code: "OK", label: "即将进入领地" },
];

const stage = computed(() => {
  const current = Math.round(progress.value);
  let cur = STAGES[0];
  for (const item of STAGES) {
    if (current >= item.at) cur = item;
  }
  return cur;
});

// ---------- 角落本地时间 ----------
const pad = (num) => String(num).padStart(2, "0");
const clock = ref("");
const updateClock = () => {
  const now = new Date();
  clock.value = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};
let clockTimer = 0;

onMounted(() => {
  updateClock();
  clockTimer = setInterval(updateClock, 1000);
  rafId = requestAnimationFrame(frame);
});

onBeforeUnmount(() => {
  clearInterval(clockTimer);
  cancelAnimationFrame(rafId);
});
</script>

<style lang="scss" scoped>
$font-mono: "SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace;

.loading-screen {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: #f4f4f2;
  font-family: "HarmonyOS_Regular", "PingFang SC", sans-serif;
  pointer-events: none;
  -webkit-font-smoothing: antialiased;

  // ---------- 背景层 ----------
  .backdrop {
    position: absolute;
    inset: 0;
    overflow: hidden;

    .veil {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(15, 15, 18, 0.83) 0%, rgba(12, 12, 15, 0.88) 100%);
      backdrop-filter: blur(32px) saturate(0.8);
      -webkit-backdrop-filter: blur(32px) saturate(0.8);
    }

    .grid {
      position: absolute;
      inset: -2px;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
      background-size: 56px 56px;
      background-position: center;
      -webkit-mask-image: radial-gradient(ellipse 75% 65% at 50% 48%, #000 0%, rgba(0, 0, 0, 0.55) 45%, transparent 78%);
      mask-image: radial-gradient(ellipse 75% 65% at 50% 48%, #000 0%, rgba(0, 0, 0, 0.55) 45%, transparent 78%);
    }

    .axis {
      position: absolute;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.07), transparent);
    }
    .axis-x {
      left: 0;
      right: 0;
      top: 50%;
      height: 1px;
    }
    .axis-y {
      top: 0;
      bottom: 0;
      left: 50%;
      width: 1px;
      background: linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.06), transparent);
    }

    .scan {
      position: absolute;
      left: 0;
      right: 0;
      top: -26%;
      height: 26%;
      background: linear-gradient(180deg, transparent 0%, rgba(255, 255, 255, 0.035) 50%, transparent 100%);
      animation: scan-move 7s linear infinite;
    }

    .noise {
      position: absolute;
      inset: 0;
      opacity: 0.045;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E");
      background-size: 160px 160px;
      mix-blend-mode: overlay;
    }

    .vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse 82% 76% at 50% 48%, transparent 40%, rgba(0, 0, 0, 0.5) 100%);
    }
  }

  // 不支持 backdrop-filter 时使用不透明深色兜底
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .backdrop .veil {
      background: #131316;
    }
  }

  // ---------- 取景框 ----------
  .frame {
    position: absolute;
    inset: 20px;

    .corner {
      position: absolute;
      width: 14px;
      height: 14px;
      border: 0 solid rgba(255, 255, 255, 0.22);
    }
    .tl {
      top: 0;
      left: 0;
      border-top-width: 1px;
      border-left-width: 1px;
    }
    .tr {
      top: 0;
      right: 0;
      border-top-width: 1px;
      border-right-width: 1px;
    }
    .bl {
      bottom: 0;
      left: 0;
      border-bottom-width: 1px;
      border-left-width: 1px;
    }
    .br {
      bottom: 0;
      right: 0;
      border-bottom-width: 1px;
      border-right-width: 1px;
    }
  }

  // ---------- 四角 HUD ----------
  .hud {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: $font-mono;
    font-size: 10.5px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    white-space: nowrap;
    color: rgba(255, 255, 255, 0.62);
    .dim {
      color: rgba(255, 255, 255, 0.34);
    }
    .led {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #8dff9e;
      box-shadow: 0 0 8px rgba(141, 255, 158, 0.9);
      animation: led-blink 2s ease-in-out infinite;
    }
  }
  .hud-tl {
    top: 32px;
    left: 36px;
  }
  .hud-tr {
    top: 32px;
    right: 36px;
  }
  .hud-bl {
    bottom: 32px;
    left: 36px;
  }
  .hud-br {
    bottom: 32px;
    right: 36px;
  }

  // ---------- 中央舞台 ----------
  .stage {
    display: flex;
    flex-direction: column;
    align-items: center;
    transform: translateY(-2vh);
  }

  .dial {
    position: relative;
    width: clamp(210px, 29vmin, 272px);
    aspect-ratio: 1 / 1;
    margin-bottom: clamp(24px, 4vh, 36px);

    .dial-halo {
      position: absolute;
      inset: -22%;
      border-radius: 50%;
      background: radial-gradient(
        circle,
        rgba(255, 255, 255, 0.09) 0%,
        rgba(255, 255, 255, 0.03) 38%,
        transparent 68%
      );
    }

    .dial-sweep {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background: conic-gradient(
        from 0deg,
        rgba(255, 255, 255, 0) 0deg,
        rgba(255, 255, 255, 0) 252deg,
        rgba(255, 255, 255, 0.04) 300deg,
        rgba(255, 255, 255, 0.13) 344deg,
        rgba(255, 255, 255, 0.34) 359deg,
        rgba(255, 255, 255, 0) 360deg
      );
      -webkit-mask-image: radial-gradient(
        circle closest-side,
        transparent 0,
        transparent 58%,
        #000 63%,
        #000 86.2%,
        transparent 87%
      );
      mask-image: radial-gradient(
        circle closest-side,
        transparent 0,
        transparent 58%,
        #000 63%,
        #000 86.2%,
        transparent 87%
      );
      animation: spin 4s linear infinite;
    }

    .dial-pulse {
      position: absolute;
      inset: 14%;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.4);
      opacity: 0;
      animation: dial-pulse 3.8s cubic-bezier(0.2, 0.55, 0.3, 1) infinite;
      &.p2 {
        animation-delay: 1.9s;
      }
    }

    .dial-svg {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
    }

    .ticks,
    .ring-dash,
    .orbit,
    .needle {
      transform-box: view-box;
      transform-origin: 120px 120px;
    }
    .ticks {
      animation: spin 48s linear infinite;
    }
    .ring-dash {
      animation: spin-rev 26s linear infinite;
    }
    .orbit {
      animation: spin 9s linear infinite;
    }
    .needle {
      animation: needle-swing 5.2s ease-in-out infinite;
    }
  }

  .wordmark {
    margin: 0;
    font-size: clamp(17px, 2vw, 22px);
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.48em;
    margin-right: -0.48em;
    color: #f6f6f4;
    text-shadow: 0 0 28px rgba(255, 255, 255, 0.28);
  }

  .subtitle {
    margin: 14px 0 0;
    font-size: 12px;
    letter-spacing: 0.36em;
    margin-right: -0.36em;
    color: rgba(255, 255, 255, 0.46);
  }

  // ---------- 底部进度 ----------
  .progress-panel {
    position: absolute;
    left: 50%;
    bottom: clamp(48px, 8vh, 76px);
    width: min(430px, calc(100vw - 88px));
    transform: translateX(-50%);
  }

  .progress-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 16px;
    margin-bottom: 12px;
    font-family: $font-mono;
  }

  .status {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    letter-spacing: 0.12em;
    color: rgba(255, 255, 255, 0.7);

    .status-text {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .status-code {
      color: rgba(255, 255, 255, 0.38);
    }
    .caret {
      display: inline-block;
      width: 6px;
      height: 12px;
      background: rgba(255, 255, 255, 0.8);
      animation: caret-blink 1.05s steps(1) infinite;
    }
  }

  .percent {
    font-family: $font-mono;
    font-size: 13px;
    letter-spacing: 0.08em;
    font-variant-numeric: tabular-nums;
    color: #ffffff;
    span {
      margin-left: 1px;
      color: rgba(255, 255, 255, 0.4);
    }
  }

  .track {
    position: relative;
    height: 2px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.13);

    .bar {
      position: relative;
      min-width: 2px;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, rgba(255, 255, 255, 0.35), #ffffff);
      box-shadow: 0 0 14px rgba(255, 255, 255, 0.5);
    }
    .bar-head {
      position: absolute;
      top: 50%;
      right: -3px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ffffff;
      transform: translateY(-50%);
      box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.75);
    }
  }

  .scale {
    height: 4px;
    margin-top: 7px;
    background-image: linear-gradient(90deg, rgba(255, 255, 255, 0.22) 1px, transparent 1px);
    background-size: 10% 100%;
    opacity: 0.7;
  }

  // 阶段文案切换
  .swap-enter-active,
  .swap-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }
  .swap-enter-from {
    opacity: 0;
    transform: translateY(5px);
  }
  .swap-leave-to {
    opacity: 0;
    transform: translateY(-5px);
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes spin-rev {
  to {
    transform: rotate(-360deg);
  }
}
@keyframes scan-move {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  8% {
    opacity: 1;
  }
  92% {
    opacity: 1;
  }
  100% {
    transform: translateY(490%);
    opacity: 0;
  }
}
@keyframes led-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}
@keyframes caret-blink {
  0%,
  55% {
    opacity: 1;
  }
  56%,
  100% {
    opacity: 0;
  }
}
@keyframes dial-pulse {
  0% {
    transform: scale(0.3);
    opacity: 0.6;
  }
  70% {
    opacity: 0.14;
  }
  100% {
    transform: scale(1);
    opacity: 0;
  }
}
@keyframes needle-swing {
  0% {
    transform: rotate(-10deg);
  }
  38% {
    transform: rotate(9deg);
  }
  66% {
    transform: rotate(2deg);
  }
  100% {
    transform: rotate(-10deg);
  }
}

// ---------- 响应式 ----------
@media (max-width: 640px) {
  .loading-screen {
    .frame {
      inset: 14px;
    }
    .hud-tl {
      top: 24px;
      left: 26px;
    }
    .hud-tr,
    .hud-bl,
    .hud-br {
      display: none;
    }
    .dial {
      width: clamp(176px, 44vmin, 220px);
    }
    .wordmark {
      letter-spacing: 0.38em;
      margin-right: -0.38em;
    }
    .subtitle {
      font-size: 11px;
      letter-spacing: 0.28em;
      margin-right: -0.28em;
    }
    .progress-panel {
      bottom: 52px;
      width: calc(100vw - 64px);
    }
  }
}

@media (max-height: 560px) {
  .loading-screen {
    .dial {
      width: clamp(132px, 34vmin, 180px);
      margin-bottom: 18px;
    }
    .progress-panel {
      bottom: 26px;
    }
    .hud-bl,
    .hud-br {
      display: none;
    }
  }
}

// ---------- 降低动态效果 ----------
@media (prefers-reduced-motion: reduce) {
  .loading-screen {
    .dial-sweep,
    .dial-pulse,
    .ticks,
    .ring-dash,
    .orbit,
    .needle,
    .scan,
    .led,
    .caret {
      animation: none !important;
    }
    .dial-pulse {
      display: none;
    }
    .swap-enter-active,
    .swap-leave-active {
      transition: none;
    }
  }
}
</style>
