export const webConfig = {
  isProduction: process.env.APP_ENV === 'production',
  basePath: process.env.CODE_REROUTE_BASE_PATH || '',
  assetBaseUrl: process.env.ASSET_BASE_URL || '',
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'https://mappetizer.ca/api',
  appScheme: process.env.NEXT_PUBLIC_APP_SCHEME || 'myapp',
  iosStoreUrl:
    process.env.NEXT_PUBLIC_IOS_STORE_URL ||
    'https://apps.apple.com/app/id6751259609',
  androidStoreUrl:
    process.env.NEXT_PUBLIC_ANDROID_STORE_URL ||
    'https://play.google.com/store/apps/details?id=com.mappetizer',
  nextPublicBaseUrl: process.env.NEXT_PUBLIC_BASE_URL || '',
  recaptchaV3Key: process.env.NEXT_PUBLIC_RECAPTCHAV3KEY || '',
  sendEmailBaseUrl:
    process.env.SEND_EMAIL_BASE_URL ||
    'https://code-reroute-send-emails.netlify.app/.netlify/functions/api',
  // 'http://localhost:9000/.netlify/functions/api',
  gaTrackingId: process.env.GA_TRACKING_ID || 'G-0X44NP833E',
};