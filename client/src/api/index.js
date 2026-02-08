import axios from 'axios'

const instance = axios.create({
  baseURL: 'http://localhost:4000',
})

let accessToken = ''

instance.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

const api = {
  setAccessToken: (t) => {
    accessToken = t || ''
  },
  get: async (url, config) => {
    const { data } = await instance.get(url, config)
    return data
  },
  post: async (url, body, config) => {
    const { data } = await instance.post(url, body, config)
    return data
  },
  patch: async (url, body, config) => {
    const { data } = await instance.patch(url, body, config)
    return data
  }
}

export default api
