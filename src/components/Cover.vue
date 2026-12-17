<template>
  <div :class="status.siteStatus !== 'normal' ? 'cover focus' : 'cover'">
    <!-- 加载阶段也渲染壁纸（位于启动页磨砂层下方），便于启动页退场时自然过渡 -->
    <img
      class="background"
      alt="background"
      :src="bgUrl"
      :style="{ '--blur': set.backgroundBlur + 'px' }"
      @load="imgLoadComplete"
      @error.once="imgLoadError"
      @animationend="imgAnimationEnd"
    />
    <Transition name="fade">
      <div v-if="set.showBackgroundGray" class="gray" />
    </Transition>
    <!-- 必应每日壁纸版权信息 -->
    <Transition name="fade">
      <div v-if="showBingCopyright" class="bing-copyright" :class="`pos-${bingInfo.position}`">
        <a
          v-if="bingInfo.link"
          class="bing-copyright-link"
          :href="bingInfo.link"
          :title="bingInfo.title ? `${bingInfo.title} · 点击查看详情` : '点击查看详情'"
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >
          {{ bingInfo.text }}
        </a>
        <span v-else class="bing-copyright-link">{{ bingInfo.text }}</span>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { statusStore, setStore } from "@/stores";
import { getDailyBing } from "@/api";

const set = setStore();
const status = statusStore();
const bgUrl = ref(null);
const imgTimeout = ref(null);
const emit = defineEmits(["loadComplete"]);

// 必应每日壁纸版权信息
const bingInfo = ref(null);
const BING_LAST_KEY = "bingLastWallpaper";

// 壁纸随机数
// 请依据文件夹内的图片个数修改 Math.random() 后面的第一个数字
const bgRandom = Math.floor(Math.random() * 3 + 1);
const localBgUrl = `/background/bg${bgRandom}.jpg`;

// 是否展示版权信息：仅在主界面展示，盒子/设置面板展开时隐藏，避免遮挡
const showBingCopyright = computed(() => {
  return (
    !!bingInfo.value &&
    status.imgLoadStatus &&
    (status.siteStatus === "normal" || status.siteStatus === "focus")
  );
});

// 补全并校验地址，避免非法协议
const normalizeUrl = (url) => {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
};

// 随机挑选一张壁纸（尽量避免与上次刷新重复）
const pickRandomImage = (images) => {
  const list = images.filter((item) => item && normalizeUrl(item.url));
  if (!list.length) return null;
  const getKey = (item) => item.date || item.url;
  let lastKey = "";
  try {
    lastKey = sessionStorage.getItem(BING_LAST_KEY) || "";
  } catch (error) {
    console.warn("读取上次壁纸记录失败：", error);
  }
  let pool = list.filter((item) => getKey(item) !== lastKey);
  if (!pool.length) pool = list;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  try {
    sessionStorage.setItem(BING_LAST_KEY, getKey(picked));
  } catch (error) {
    console.warn("记录本次壁纸失败：", error);
  }
  return picked;
};

// 选取展示位置：手机版固定显示在底部版权上方，桌面端四角随机
const pickCopyrightPosition = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  // 窄屏（手机竖屏）或矮屏（手机横屏）固定底部居中
  if (width < 768 || height < 520) return "bm";
  const candidates = ["tl", "tr", "bl", "br"];
  return candidates[Math.floor(Math.random() * candidates.length)];
};

// 获取必应每日壁纸（随机一张）
const setBingBg = async () => {
  try {
    const result = await getDailyBing("cn");
    const images = result?.code === 0 ? result?.data?.images : null;
    const picked = Array.isArray(images) ? pickRandomImage(images) : null;
    if (!picked) throw new Error("接口未返回有效的壁纸数据");
    bgUrl.value = normalizeUrl(picked.url);
    bingInfo.value = {
      text: picked.copyright || picked.title || "必应每日壁纸",
      title: picked.title || "",
      link: normalizeUrl(picked.copyright_link),
      position: pickCopyrightPosition(),
    };
  } catch (error) {
    console.warn("必应壁纸获取失败，已临时切换回默认：", error);
    bingInfo.value = null;
    bgUrl.value = localBgUrl;
  }
};

// 赋值壁纸
const setBgUrl = () => {
  const { backgroundType } = set;
  switch (backgroundType) {
    case 0:
      bgUrl.value = localBgUrl;
      break;
    case 1:
      setBingBg();
      break;
    case 2:
      bgUrl.value = "https://api.aixiaowai.cn/gqapi/gqapi.php";
      break;
    case 3:
      bgUrl.value = "https://api.aixiaowai.cn/api/api.php";
      break;
    case 4:
      bgUrl.value = set.backgroundCustom;
      break;
    default:
      bgUrl.value = localBgUrl;
      break;
  }
};

// 图片加载完成
const imgLoadComplete = () => {
  imgTimeout.value = setTimeout(
    () => {
      status.setImgLoadStatus(true);
    },
    Math.floor(Math.random() * (600 - 300 + 1)) + 300,
  );
};

// 图片动画完成
const imgAnimationEnd = () => {
  console.log("壁纸加载且动画完成");
  // 加载完成事件
  emit("loadComplete");
};

// 图片显示失败
const imgLoadError = () => {
  console.error("壁纸加载失败：", bgUrl.value);
  $message.error("壁纸加载失败，已临时切换回默认");
  bingInfo.value = null;
  bgUrl.value = localBgUrl;
};

onMounted(() => {
  setBgUrl();
});

onBeforeUnmount(() => {
  clearTimeout(imgTimeout.value);
});
</script>

<style lang="scss" scoped>
.cover {
  width: 100%;
  height: 100%;
  position: relative;
  background-color: var(--body-background-color);
  &.focus {
    .background {
      filter: blur(calc(var(--blur) + 10px)) brightness(0.8);
      transform: scale(1.3);
    }
  }
  .background {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    backface-visibility: hidden;
    transform: scale(1.2);
    filter: blur(var(--blur));
    transition:
      filter 0.3s,
      transform 0.3s;
    animation: fade-blur-in 1s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  }
  .gray {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background-image: radial-gradient(rgba(0, 0, 0, 0) 0, rgba(0, 0, 0, 0.5) 100%),
      radial-gradient(rgba(0, 0, 0, 0) 33%, rgba(0, 0, 0, 0.3) 166%);
  }
  // 必应壁纸版权信息：中性深色半透明底 + 站点文字色，适配明暗主题且不与页面元素抢色
  .bing-copyright {
    position: absolute;
    // 与 main 内元素同为 z-index: 1，但 DOM 在其之前，重叠时位于页面元素下方
    z-index: 1;
    box-sizing: border-box;
    max-width: min(340px, calc(100vw - 40px));
    padding: 7px 12px;
    border-radius: 8px;
    background-color: rgba(0, 0, 0, 0.36);
    backdrop-filter: blur(10px);
    color: var(--main-text-color);
    font-size: 12px;
    line-height: 1.5;
    word-break: break-word;
    transition:
      background-color 0.3s,
      opacity 0.3s;
    &:hover {
      background-color: rgba(0, 0, 0, 0.52);
      .bing-copyright-link {
        text-decoration: underline;
        text-underline-offset: 2px;
      }
    }
    .bing-copyright-link {
      display: block;
      color: inherit;
      text-decoration: none;
      cursor: pointer;
    }
    // 四角位置：避开顶部控制按钮（隐藏态）、居中时钟/搜索框与底部页脚
    &.pos-tl {
      top: 20px;
      left: 20px;
    }
    &.pos-tr {
      top: 20px;
      right: 20px;
    }
    &.pos-bl {
      bottom: 66px;
      left: 20px;
    }
    &.pos-br {
      bottom: 66px;
      right: 20px;
    }
    // 手机版：固定显示在底部版权正上方（水平居中）
    &.pos-bm {
      bottom: 66px;
      left: 50%;
      width: max-content;
      max-width: calc(100vw - 32px);
      transform: translateX(-50%);
    }
    @media (max-width: 478px) {
      padding: 6px 10px;
      font-size: 11px;
    }
  }
}
</style>
