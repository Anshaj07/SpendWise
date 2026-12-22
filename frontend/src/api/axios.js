import axios from "axios";

const API_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";

const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use((config) => {
    const accessToken = localStorage.getItem("access");

    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
});

let refreshPromise = null;

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.startsWith("auth/login/") ||
            originalRequest.url?.startsWith("auth/register/")
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            const refreshToken = localStorage.getItem("refresh");

            if (!refreshToken) {
                throw new Error("No refresh token");
            }

            if (!refreshPromise) {
                refreshPromise = axios
                    .post(`${API_URL}auth/token/refresh/`, {
                        refresh: refreshToken,
                    })
                    .then((response) => {
                        const access = response.data.access;
                        localStorage.setItem("access", access);
                        return access;
                    })
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            const access = await refreshPromise;

            originalRequest.headers.Authorization = `Bearer ${access}`;

            return api(originalRequest);
        } catch (refreshError) {
            localStorage.removeItem("access");
            localStorage.removeItem("refresh");

            window.location.href = "/login";

            return Promise.reject(refreshError);
        }
    }
);

export default api;