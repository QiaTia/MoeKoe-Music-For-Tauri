import { createI18n } from 'vue-i18n';
import ar from '../language/ar.json';
import en from '../language/en.json';
import ja from '../language/ja.json';
import ko from '../language/ko.json';
import ru from '../language/ru.json';
import zh_CN from '../language/zh-CN.json';
import zh_TW from '../language/zh-TW.json';

const messages = {
  ar,
  en,
  ja,
  ko,
  ru,
  'zh-CN': zh_CN,
  'zh-TW': zh_TW,
};

const getBrowserLocale = () => {
  const browserLang = navigator.language;
  if (browserLang.startsWith('zh')) {
    if (browserLang === 'zh-TW' || browserLang === 'zh-HK') {
      return 'zh-TW';
    }
    return 'zh-CN';
  }
  const lang = browserLang.split('-')[0];
  return Object.keys(messages).includes(lang) ? lang : 'ja';
};

const defaultLocale = JSON.parse(localStorage.getItem('settings'))?.['language'] || getBrowserLocale();

const i18n = createI18n({
  legacy: false,
  // 显式锁定全局 $t 注入：模板中仍有 14 个 .vue 直接使用 $t()，
  // vue-i18n v10/v11 下 legacy:false 需 globalInjection:true 才保证 $t 挂载到 globalProperties
  globalInjection: true,
  locale: defaultLocale,
  fallbackLocale: 'zh-CN',
  messages,
});

export default i18n;