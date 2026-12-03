
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
const timezone = import.meta.env.VITE_APP_TIMEZONE;
const appName = import.meta.env.VITE_APP_NAME;

if (!apiBaseUrl) {
    throw new Error('VITE_API_BASE_URL is not defined');
}

if (!timezone) {
    throw new Error('VITE_APP_TIMEZONE is not defined');
}

if (!appName) {
    throw new Error('VITE_APP_NAME is not defined');
}

export const env = {
    apiBaseUrl,
    timezone,
    appName,
} as const;