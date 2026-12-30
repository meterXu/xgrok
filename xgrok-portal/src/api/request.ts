import axios from 'axios'

const baseURL = import.meta.env.VITE_APP_baseApi || 'http://localhost:11525/api'

const request = axios.create({
    baseURL,
    timeout: 8000
})

request.interceptors.response.use(
    (response) => response.data,
    (error) => Promise.reject(error)
)

export default request
