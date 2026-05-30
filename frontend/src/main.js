import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { generateBuildings, createGround, createRoads } from './buildings.js'
import { addRider, updateRider, updateRoute, getAllRiderMeshes, removeRider, updateAllRouteStartPoints, updateRiderWarning, animateWarningIcons } from './riders.js'
import { dispatchApi } from './api.js'

let scene, camera, renderer, controls
let autoRotate = false
const riderDataCache = new Map()
const riderOrdersCache = new Map()

function init() {
  const container = document.getElementById('canvas-container')

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a1628)
  scene.fog = new THREE.Fog(0x0a1628, 100, 500)

  camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    2000
  )
  camera.position.set(80, 100, 80)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  container.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.minDistance = 20
  controls.maxDistance = 300
  controls.maxPolarAngle = Math.PI / 2.2

  addLights()
  createGround(scene)
  createRoads(scene)
  generateBuildings(scene)

  window.addEventListener('resize', onWindowResize)

  setupControls()

  animate()

  fetchData()
  setInterval(fetchData, 2000)
  updateTimeDisplay()
  setInterval(updateTimeDisplay, 1000)
}

function addLights() {
  const ambientLight = new THREE.AmbientLight(0x404050, 0.6)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(100, 150, 100)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 2048
  directionalLight.shadow.mapSize.height = 2048
  directionalLight.shadow.camera.near = 0.5
  directionalLight.shadow.camera.far = 500
  directionalLight.shadow.camera.left = -200
  directionalLight.shadow.camera.right = 200
  directionalLight.shadow.camera.top = 200
  directionalLight.shadow.camera.bottom = -200
  scene.add(directionalLight)

  const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x362d1f, 0.3)
  scene.add(hemisphereLight)
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

function animate() {
  requestAnimationFrame(animate)

  if (autoRotate) {
    const time = Date.now() * 0.0001
    const radius = 100
    camera.position.x = Math.cos(time) * radius
    camera.position.z = Math.sin(time) * radius
    camera.lookAt(0, 0, 0)
  } else {
    controls.update()
  }

  animateRiders()

  renderer.render(scene, camera)
}

function animateRiders() {
  const riderMeshes = getAllRiderMeshes()
  riderMeshes.forEach(bike => {
    const frontWheel = bike.children[0]
    const rearWheel = bike.children[1]
    if (frontWheel && rearWheel) {
      frontWheel.rotation.y += 0.05
      rearWheel.rotation.y += 0.05
    }

    const ring = bike.children.find(child => child.geometry && child.geometry.type === 'RingGeometry')
    if (ring) {
      ring.rotation.z -= 0.02
    }
  })

  updateAllRouteStartPoints()
  animateWarningIcons()
}

async function fetchData() {
  try {
    const [ridersResponse, ordersResponse] = await Promise.all([
      dispatchApi.getAllRiders(),
      dispatchApi.getAllOrders()
    ])

    if (ridersResponse.data.code === 200) {
      const riders = ridersResponse.data.data
      updateRiders(riders)
      document.getElementById('rider-count').textContent = riders.filter(r => r.online).length
      updateRiderList(riders)
    }

    if (ordersResponse.data.code === 200) {
      const orders = ordersResponse.data.data
      document.getElementById('order-count').textContent = orders.length
    }
  } catch (error) {
    console.warn('获取数据失败，使用模拟数据:', error.message)
    useMockData()
  }
}

function updateRiders(riders) {
  const currentRiderIds = new Set()
  const riderMeshes = getAllRiderMeshes()

  riders.forEach(rider => {
    currentRiderIds.add(rider.riderId)

    if (riderMeshes.has(rider.riderId)) {
      updateRider(rider)
    } else {
      addRider(scene, rider)
    }

    updateRiderWarning(rider)

    if (hasOrdersChanged(rider.riderId, rider.orders)) {
      if (rider.orders && rider.orders.length > 0) {
        updateRoute(scene, rider.riderId, rider.orders)
      } else {
        updateRoute(scene, rider.riderId, [])
      }
      cacheOrders(rider.riderId, rider.orders)
    }

    riderDataCache.set(rider.riderId, rider)
  })

  const existingIds = Array.from(riderMeshes.keys())
  existingIds.forEach(id => {
    if (!currentRiderIds.has(id)) {
      removeRider(id)
      riderDataCache.delete(id)
      riderOrdersCache.delete(id)
    }
  })
}

function hasOrdersChanged(riderId, newOrders) {
  const cachedOrders = riderOrdersCache.get(riderId)
  if (!cachedOrders && !newOrders) return false
  if (!cachedOrders || !newOrders) return true
  if (cachedOrders.length !== newOrders.length) return true

  for (let i = 0; i < newOrders.length; i++) {
    if (cachedOrders[i].orderId !== newOrders[i].orderId) return true
  }
  return false
}

function cacheOrders(riderId, orders) {
  riderOrdersCache.set(riderId, orders ? orders.map(o => ({ orderId: o.orderId })) : [])
}

function updateRiderList(riders) {
  const container = document.getElementById('rider-list-content')
  container.innerHTML = ''

  riders.forEach(rider => {
    const isOverloaded = rider.currentOrders >= rider.maxOrders - 1
    const isUrgent = checkHasUrgentOrders(rider.orders)

    const div = document.createElement('div')
    div.className = 'rider-item'

    let warningIcons = ''
    if (isOverloaded) {
      warningIcons += '<span style="color: #ff3333; margin-right: 5px;">⚠️ 过载</span>'
    }
    if (isUrgent) {
      warningIcons += '<span style="color: #66ccff; margin-right: 5px;">💧 紧急</span>'
    }

    let borderColor = '#00ff88'
    if (isOverloaded && isUrgent) {
      borderColor = '#ff0000'
    } else if (isOverloaded) {
      borderColor = '#ff6600'
    } else if (isUrgent) {
      borderColor = '#ffcc00'
    }

    div.style.borderLeftColor = borderColor
    div.innerHTML = `
      <div class="rider-name">${warningIcons}${rider.riderName} (${rider.riderId})</div>
      <div class="rider-info">
        当前订单: <span style="color: ${rider.currentOrders >= rider.maxOrders - 1 ? '#ff6666' : '#88aacc'}">${rider.currentOrders}</span>/${rider.maxOrders} | 
        状态: ${rider.online ? '在线' : '离线'}
      </div>
    `
    container.appendChild(div)
  })
}

function checkHasUrgentOrders(orders) {
  if (!orders || orders.length === 0) return false
  const now = Date.now()
  const urgentThreshold = 5 * 60 * 1000

  return orders.some(order => {
    if (order.expectedDeliveryTime) {
      const remainingTime = order.expectedDeliveryTime - now
      return remainingTime < urgentThreshold && remainingTime > 0
    }
    return false
  })
}

let mockRiders = []

function useMockData() {
  if (mockRiders.length === 0) {
    const riderNames = ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十', '郑十一', '王十二']
    const baseLat = 39.9042
    const baseLng = 116.4074
    const now = Date.now()

    for (let i = 0; i < riderNames.length; i++) {
      const maxOrders = 5
      let currentOrders = Math.floor(Math.random() * 3)

      if (i === 0) currentOrders = 4
      if (i === 2) currentOrders = 5

      const orders = []
      for (let o = 0; o < currentOrders; o++) {
        let expectedTime = now + 30 * 60 * 1000

        if (i === 1 && o === 0) {
          expectedTime = now + 2 * 60 * 1000
        }

        orders.push({
          orderId: 'O' + String(i * 10 + o).padStart(3, '0'),
          customerName: '顾客' + (i * 10 + o),
          pickupLat: baseLat + (Math.random() - 0.5) * 0.04,
          pickupLng: baseLng + (Math.random() - 0.5) * 0.04,
          deliveryLat: baseLat + (Math.random() - 0.5) * 0.04,
          deliveryLng: baseLng + (Math.random() - 0.5) * 0.04,
          status: 'DELIVERING',
          expectedDeliveryTime: expectedTime
        })
      }

      mockRiders.push({
        riderId: 'R' + String(i + 1).padStart(3, '0'),
        riderName: riderNames[i],
        latitude: baseLat + (Math.random() - 0.5) * 0.05,
        longitude: baseLng + (Math.random() - 0.5) * 0.05,
        currentOrders: currentOrders,
        maxOrders: maxOrders,
        avgSpeed: 25.0,
        orders: orders,
        online: true,
        lastUpdateTime: now
      })
    }
  } else {
    mockRiders.forEach(rider => {
      rider.latitude += (Math.random() - 0.5) * 0.001
      rider.longitude += (Math.random() - 0.5) * 0.001
    })
  }

  updateRiders(mockRiders)
  document.getElementById('rider-count').textContent = mockRiders.filter(r => r.online).length
  document.getElementById('order-count').textContent = mockRiders.reduce((sum, r) => sum + r.currentOrders, 0)
  updateRiderList(mockRiders)
}

function updateTimeDisplay() {
  const now = new Date()
  const timeStr = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  document.getElementById('time-display').textContent = timeStr
}

function setupControls() {
  document.getElementById('btn-reset').addEventListener('click', () => {
    camera.position.set(80, 100, 80)
    camera.lookAt(0, 0, 0)
    controls.reset()
    autoRotate = false
    document.getElementById('btn-auto').textContent = '自动旋转'
  })

  document.getElementById('btn-auto').addEventListener('click', () => {
    autoRotate = !autoRotate
    document.getElementById('btn-auto').textContent = autoRotate ? '停止旋转' : '自动旋转'
  })

  document.getElementById('btn-test').addEventListener('click', async () => {
    try {
      const orderId = 'T' + Date.now()
      const baseLat = 39.9042
      const baseLng = 116.4074

      const result = await dispatchApi.matchRider({
        orderId: orderId,
        pickupLat: baseLat + (Math.random() - 0.5) * 0.05,
        pickupLng: baseLng + (Math.random() - 0.5) * 0.05,
        deliveryLat: baseLat + (Math.random() - 0.5) * 0.05,
        deliveryLng: baseLng + (Math.random() - 0.5) * 0.05,
        address: '测试地址',
        customerName: '测试顾客'
      })

      if (result.data.code === 200 && result.data.data.success) {
        alert(`派单成功！\n骑手: ${result.data.data.matchedRiderName}\n距离: ${result.data.data.distance.toFixed(2)}km\n预计时间: ${result.data.data.estimatedTime.toFixed(1)}分钟`)
        fetchData()
      } else {
        alert('派单失败: ' + (result.data.data.message || '未知错误'))
      }
    } catch (error) {
      alert('派单测试失败，请确保后端服务已启动')
    }
  })
}

init()
