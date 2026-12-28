import axios from 'axios';

const TOKEN_KEY = 'crm_access_token';
export const SIGNED_OUT = 'portal-signed-out';

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string) => sessionStorage.setItem(TOKEN_KEY, token);
export function signOut() {
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(SIGNED_OUT));
}

/** Sends the session token on every API call, and signs out when the API says it is no longer valid. */
export function installAuth() {
  axios.interceptors.request.use(config => {
    const token = getToken();
    if (token && config.url?.startsWith('/api/') && !config.headers.has('Authorization')) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });
  axios.interceptors.response.use(undefined, error => {
    if (error?.response?.status === 401 && getToken()) signOut();
    return Promise.reject(error);
  });
}
