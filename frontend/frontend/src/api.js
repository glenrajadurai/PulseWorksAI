import axios from "axios";
export const apiUrl = (
    import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://0.0.0.0:3000" : "")
).replace(/\/+$/, "");
const api = axios.create({ baseURL: apiUrl })
//runs before every request:attach the token if we have one
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token")
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config
})

export default api