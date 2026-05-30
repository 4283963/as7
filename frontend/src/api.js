import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1/dispatch',
  timeout: 5000
})

export const dispatchApi = {
  getAllRiders() {
    return api.get('/riders')
  },

  getRiderById(riderId) {
    return api.get(`/riders/${riderId}`)
  },

  getAllOrders() {
    return api.get('/orders')
  },

  matchRider(data) {
    return api.post('/match', data)
  }
}

export default dispatchApi
