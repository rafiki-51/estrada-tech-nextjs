export const localReview = { APP_ENV: "local", APP_BUILD_PROFILE: "review", APP_ORIGIN: "http://127.0.0.1:3000", NODE_ENV: "development" };
export const localPublic = { ...localReview, APP_BUILD_PROFILE: "public", NODE_ENV: "production" };
export const production = { APP_ENV: "prd", APP_BUILD_PROFILE: "public", APP_ORIGIN: "https://estradatechsolutions.com", NODE_ENV: "production" };
