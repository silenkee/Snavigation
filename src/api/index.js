import axios from "@/utils/request";
import fetchJsonp from "fetch-jsonp";

/**
 * 获取天气
 * https://lbs.amap.com/api/webservice/guide/api/weatherinfo
 */
// 获取高德地理位置信息
export const getAdcode = async (key) => {
  return axios({
    method: "GET",
    url: "https://restapi.amap.com/v3/ip",
    params: { key },
  });
};

// 获取高德地理天气信息
export const getWeather = async (key, city) => {
  return axios({
    method: "GET",
    url: "https://restapi.amap.com/v3/weather/weatherInfo",
    params: { key, city, extensions: "base" },
  });
};

/**
 * 获取搜索建议
 * https://suggestion.baidu.com
 * @param {String} keyWord - 搜索关键字
 */
export const getSearchSuggestions = async (keyWord) => {
  try {
    const encodedKeyword = encodeURIComponent(keyWord);
    const response = await fetchJsonp(
      `https://suggestion.baidu.com/su?wd=${encodedKeyword}`,
      {
        // 回调参数
        jsonpCallback: "cb",
      },
    );
    const data = await response.json();
    return data.s;
  } catch (error) {
    console.error("处理搜索建议发生错误：", error);
    return null;
  }
};

/**
 * 获取必应每日壁纸列表
 * https://api.feidol.com/services/daily-bing?lang=cn
 * @param {String} lang - 语言，默认 cn
 */
export const getDailyBing = async (lang = "cn") => {
  return axios({
    method: "GET",
    url: "https://api.feidol.com/services/daily-bing",
    params: { lang },
    timeout: 10000,
  });
};

/**
 * 获取/设置 远程配置
 * @param {String} key 
 * @param {Object} data 
 * @returns 
 */
export const onlineConfig = async (key, data) => {
  return axios({
    method: "POST",
    url: import.meta.env.VITE_CONFIG_URL,
    params: { key, data },
  });
};
