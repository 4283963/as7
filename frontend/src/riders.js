import * as THREE from 'three'

const riderMeshes = new Map()
const routeLines = new Map()

const WARNING_TYPES = {
  OVERLOAD: 'overload',
  URGENT: 'urgent'
}

export function createWarningIcon(type) {
  const group = new THREE.Group()
  group.name = 'warning-' + type
  group.visible = false
  group.userData.baseY = 4
  group.userData.animPhase = Math.random() * Math.PI * 2

  if (type === WARNING_TYPES.OVERLOAD) {
    const exclamation = createExclamationMark()
    group.add(exclamation)

    const glowGeometry = new THREE.SphereGeometry(0.8, 16, 16)
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xff3333,
      transparent: true,
      opacity: 0.3
    })
    const glow = new THREE.Mesh(glowGeometry, glowMaterial)
    glow.position.y = 0.5
    group.add(glow)
  } else {
    const bubble = createSweatBubble()
    group.add(bubble)
  }

  return group
}

function createExclamationMark() {
  const group = new THREE.Group()

  const barGeometry = new THREE.BoxGeometry(0.3, 1.5, 0.15)
  const barMaterial = new THREE.MeshPhongMaterial({
    color: 0xff2222,
    emissive: 0xff0000,
    emissiveIntensity: 0.5
  })
  const bar = new THREE.Mesh(barGeometry, barMaterial)
  bar.position.y = 0.5
  group.add(bar)

  const dotGeometry = new THREE.SphereGeometry(0.2, 12, 12)
  const dotMaterial = new THREE.MeshPhongMaterial({
    color: 0xff2222,
    emissive: 0xff0000,
    emissiveIntensity: 0.5
  })
  const dot = new THREE.Mesh(dotGeometry, dotMaterial)
  dot.position.y = -0.5
  group.add(dot)

  const ringGeometry = new THREE.RingGeometry(0.6, 0.9, 32)
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xff4444,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide
  })
  const ring = new THREE.Mesh(ringGeometry, ringMaterial)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = -0.6
  group.add(ring)

  return group
}

function createSweatBubble() {
  const group = new THREE.Group()

  const bubbleGeometry = new THREE.SphereGeometry(0.5, 16, 16)
  const bubbleMaterial = new THREE.MeshPhongMaterial({
    color: 0x66ccff,
    transparent: true,
    opacity: 0.8,
    shininess: 100
  })
  const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial)
  group.add(bubble)

  const highlightGeometry = new THREE.SphereGeometry(0.15, 8, 8)
  const highlightMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9
  })
  const highlight = new THREE.Mesh(highlightGeometry, highlightMaterial)
  highlight.position.set(-0.2, 0.2, 0.3)
  group.add(highlight)

  const tailGeometry = new THREE.ConeGeometry(0.15, 0.4, 8)
  const tailMaterial = new THREE.MeshPhongMaterial({
    color: 0x66ccff,
    transparent: true,
    opacity: 0.8
  })
  const tail = new THREE.Mesh(tailGeometry, tailMaterial)
  tail.rotation.x = Math.PI
  tail.position.y = -0.6
  group.add(tail)

  return group
}

export function updateRiderWarning(riderData) {
  const bike = riderMeshes.get(riderData.riderId)
  if (!bike) return

  let overloadWarning = bike.getObjectByName('warning-' + WARNING_TYPES.OVERLOAD)
  let urgentWarning = bike.getObjectByName('warning-' + WARNING_TYPES.URGENT)

  if (!overloadWarning) {
    overloadWarning = createWarningIcon(WARNING_TYPES.OVERLOAD)
    overloadWarning.position.set(1.5, 4, 0)
    bike.add(overloadWarning)
  }

  if (!urgentWarning) {
    urgentWarning = createWarningIcon(WARNING_TYPES.URGENT)
    urgentWarning.position.set(-1.5, 4, 0)
    bike.add(urgentWarning)
  }

  const isOverloaded = riderData.currentOrders >= riderData.maxOrders - 1
  overloadWarning.visible = isOverloaded
  overloadWarning.userData.active = isOverloaded

  const isUrgent = checkUrgentOrders(riderData.orders)
  urgentWarning.visible = isUrgent
  urgentWarning.userData.active = isUrgent
}

function checkUrgentOrders(orders) {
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

export function animateWarningIcons() {
  const time = Date.now() * 0.003
  riderMeshes.forEach(bike => {
    const warnings = [
      bike.getObjectByName('warning-' + WARNING_TYPES.OVERLOAD),
      bike.getObjectByName('warning-' + WARNING_TYPES.URGENT)
    ]

    warnings.forEach((warning, index) => {
      if (warning && warning.userData.active) {
        const phase = warning.userData.animPhase || 0
        const floatOffset = Math.sin(time + phase) * 0.3
        warning.position.y = warning.userData.baseY + floatOffset
        warning.rotation.y = time * 0.5 + phase

        if (warning.children[1]) {
          const pulseScale = 1 + Math.sin(time * 3 + phase) * 0.2
          warning.children[1].scale.setScalar(pulseScale)
        }
      }
    })
  })
}

export function updateAllRouteStartPoints() {
  routeLines.forEach((line, riderId) => {
    const bike = riderMeshes.get(riderId)
    if (!bike || !line.geometry.attributes.position) return

    const positions = line.geometry.attributes.position.array
    positions[0] = bike.position.x
    positions[1] = 0.5
    positions[2] = bike.position.z
    line.geometry.attributes.position.needsUpdate = true
  })
}

export function createElectricBike(color = 0x00ff88) {
  const group = new THREE.Group()

  const bodyMaterial = new THREE.MeshPhongMaterial({ color: color, shininess: 100 })
  const wheelMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 })
  const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 })

  const wheelRadius = 0.5
  const wheelThickness = 0.2

  const wheelGeometry = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelThickness, 16)
  const frontWheel = new THREE.Mesh(wheelGeometry, wheelMaterial)
  frontWheel.rotation.z = Math.PI / 2
  frontWheel.position.set(1.5, wheelRadius, 0)
  group.add(frontWheel)

  const rearWheel = new THREE.Mesh(wheelGeometry, wheelMaterial)
  rearWheel.rotation.z = Math.PI / 2
  rearWheel.position.set(-1, wheelRadius, 0)
  group.add(rearWheel)

  const bodyGeometry = new THREE.BoxGeometry(2.5, 0.3, 0.6)
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
  body.position.set(0.25, wheelRadius + 0.4, 0)
  group.add(body)

  const seatGeometry = new THREE.BoxGeometry(0.6, 0.15, 0.4)
  const seat = new THREE.Mesh(seatGeometry, new THREE.MeshPhongMaterial({ color: 0x222222 }))
  seat.position.set(-0.5, wheelRadius + 0.8, 0)
  group.add(seat)

  const handlebarGeometry = new THREE.BoxGeometry(0.1, 0.6, 0.8)
  const handlebar = new THREE.Mesh(handlebarGeometry, bodyMaterial)
  handlebar.position.set(1.5, wheelRadius + 1, 0)
  handlebar.rotation.x = 0.3
  group.add(handlebar)

  const frontLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 8, 8),
    lightMaterial
  )
  frontLight.position.set(2, wheelRadius + 0.5, 0)
  group.add(frontLight)

  const riderBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8),
    new THREE.MeshPhongMaterial({ color: 0xff6600 })
  )
  riderBody.position.set(-0.3, wheelRadius + 1.4, 0)
  group.add(riderBody)

  const riderHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 12),
    new THREE.MeshPhongMaterial({ color: 0xffcc99 })
  )
  riderHead.position.set(-0.3, wheelRadius + 2, 0)
  group.add(riderHead)

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: 0xffff00 })
  )
  helmet.position.set(-0.3, wheelRadius + 2.05, 0)
  group.add(helmet)

  const deliveryBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.6, 0.6),
    new THREE.MeshPhongMaterial({ color: 0xff6600 })
  )
  deliveryBox.position.set(-1, wheelRadius + 0.9, 0)
  group.add(deliveryBox)

  const boxEdge = new THREE.EdgesGeometry(deliveryBox.geometry)
  const boxEdgeLine = new THREE.LineSegments(
    boxEdge,
    new THREE.LineBasicMaterial({ color: 0xffff00 })
  )
  boxEdgeLine.position.copy(deliveryBox.position)
  group.add(boxEdgeLine)

  return group
}

export function addRider(scene, riderData) {
  const pos = coordToPosition(riderData.longitude, riderData.latitude)

  const colors = [0x00ff88, 0x00d4ff, 0xff8800, 0xff00ff, 0x88ff00]
  const colorIndex = parseInt(riderData.riderId.replace('R', '')) % colors.length

  const bike = createElectricBike(colors[colorIndex])
  bike.position.set(pos.x, 0, pos.z)
  bike.userData = { riderId: riderData.riderId, ...riderData }

  const ringGeometry = new THREE.RingGeometry(1, 1.5, 32)
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: colors[colorIndex],
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide
  })
  const ring = new THREE.Mesh(ringGeometry, ringMaterial)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.1
  bike.add(ring)

  const sprite = createLabelSprite(riderData.riderName)
  sprite.position.set(0, 3, 0)
  bike.add(sprite)

  scene.add(bike)
  riderMeshes.set(riderData.riderId, bike)

  return bike
}

export function updateRider(riderData) {
  const bike = riderMeshes.get(riderData.riderId)
  if (!bike) return

  const pos = coordToPosition(riderData.longitude, riderData.latitude)
  const targetPos = new THREE.Vector3(pos.x, 0, pos.z)

  bike.position.lerp(targetPos, 0.1)

  const direction = new THREE.Vector3()
  direction.subVectors(targetPos, bike.position).normalize()
  if (direction.length() > 0.01) {
    bike.rotation.y = Math.atan2(direction.x, direction.z)
  }

  bike.userData = { ...bike.userData, ...riderData }
}

export function removeRider(riderId) {
  const bike = riderMeshes.get(riderId)
  if (bike) {
    bike.parent.remove(bike)
    riderMeshes.delete(riderId)
  }
  removeRoute(riderId)
}

export function updateRoute(scene, riderId, orders) {
  if (!orders || orders.length === 0) {
    removeRoute(riderId)
    return
  }

  const bike = riderMeshes.get(riderId)
  if (!bike) return

  const points = []
  points.push(new THREE.Vector3(bike.position.x, 0.5, bike.position.z))

  orders.forEach(order => {
    const pickupPos = coordToPosition(order.pickupLng, order.pickupLat)
    points.push(new THREE.Vector3(pickupPos.x, 0.5, pickupPos.z))

    const deliveryPos = coordToPosition(order.deliveryLng, order.deliveryLat)
    points.push(new THREE.Vector3(deliveryPos.x, 0.5, deliveryPos.z))
  })

  const curve = new THREE.CatmullRomCurve3(points)
  const curvePoints = curve.getPoints(50)

  const existingLine = routeLines.get(riderId)

  if (existingLine) {
    const positions = new Float32Array(curvePoints.length * 3)
    curvePoints.forEach((point, i) => {
      positions[i * 3] = point.x
      positions[i * 3 + 1] = point.y
      positions[i * 3 + 2] = point.z
    })
    existingLine.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    existingLine.geometry.attributes.position.needsUpdate = true

    updateOrderMarkers(scene, existingLine, orders)
    return existingLine
  }

  const geometry = new THREE.BufferGeometry().setFromPoints(curvePoints)
  const material = new THREE.LineBasicMaterial({
    color: 0x00d4ff,
    transparent: true,
    opacity: 0.8
  })

  const line = new THREE.Line(geometry, material)
  line.userData.markers = []
  scene.add(line)
  routeLines.set(riderId, line)

  orders.forEach((order, index) => {
    const deliveryPos = coordToPosition(order.deliveryLng, order.deliveryLat)
    const marker = createOrderMarker(order, index + 1)
    marker.position.set(deliveryPos.x, 0.5, deliveryPos.z)
    line.userData.markers.push(marker)
    scene.add(marker)
  })

  return line
}

function updateOrderMarkers(scene, line, orders) {
  const existingMarkers = line.userData.markers || []
  const newOrderIds = orders.map(o => o.orderId)

  existingMarkers.forEach((marker, index) => {
    const order = orders[index]
    if (order) {
      const deliveryPos = coordToPosition(order.deliveryLng, order.deliveryLat)
      marker.position.lerp(new THREE.Vector3(deliveryPos.x, 0.5, deliveryPos.z), 0.1)
    }
  })

  if (existingMarkers.length > orders.length) {
    for (let i = orders.length; i < existingMarkers.length; i++) {
      scene.remove(existingMarkers[i])
    }
    line.userData.markers = existingMarkers.slice(0, orders.length)
  }

  if (existingMarkers.length < orders.length) {
    for (let i = existingMarkers.length; i < orders.length; i++) {
      const order = orders[i]
      const deliveryPos = coordToPosition(order.deliveryLng, order.deliveryLat)
      const marker = createOrderMarker(order, i + 1)
      marker.position.set(deliveryPos.x, 0.5, deliveryPos.z)
      line.userData.markers.push(marker)
      scene.add(marker)
    }
  }
}

export function createRoute(scene, riderId, orders) {
  return updateRoute(scene, riderId, orders)
}

function createOrderMarker(order, index) {
  const group = new THREE.Group()

  const geometry = new THREE.ConeGeometry(0.5, 1.5, 6)
  const material = new THREE.MeshPhongMaterial({
    color: 0xff6600,
    transparent: true,
    opacity: 0.8
  })
  const cone = new THREE.Mesh(geometry, material)
  cone.rotation.x = Math.PI
  cone.position.y = 0.75
  group.add(cone)

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.6, 16),
    new THREE.MeshBasicMaterial({
      color: 0xff6600,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide
    })
  )
  ring.rotation.x = -Math.PI / 2
  group.add(ring)

  return group
}

export function removeRoute(riderId) {
  const line = routeLines.get(riderId)
  if (line) {
    if (line.userData.markers) {
      line.userData.markers.forEach(marker => {
        marker.parent.remove(marker)
      })
    }
    line.parent.remove(line)
    routeLines.delete(riderId)
  }
}

function createLabelSprite(text) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  canvas.width = 256
  canvas.height = 64

  ctx.fillStyle = 'rgba(0, 50, 100, 0.8)'
  ctx.fillRect(0, 0, 256, 64)

  ctx.strokeStyle = '#00d4ff'
  ctx.lineWidth = 2
  ctx.strokeRect(1, 1, 254, 62)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 24px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 32)

  const texture = new THREE.CanvasTexture(canvas)
  const spriteMaterial = new THREE.SpriteMaterial({
    map: texture,
    transparent: true
  })
  const sprite = new THREE.Sprite(spriteMaterial)
  sprite.scale.set(4, 1, 1)

  return sprite
}

const BASE_LNG = 116.4074
const BASE_LAT = 39.9042
const SCALE = 5000

function coordToPosition(lng, lat) {
  const x = (lng - BASE_LNG) * SCALE
  const z = (BASE_LAT - lat) * SCALE
  return { x, z }
}

export function getAllRiderMeshes() {
  return riderMeshes
}

export function clearAllRiders(scene) {
  riderMeshes.forEach((bike, id) => {
    scene.remove(bike)
  })
  riderMeshes.clear()
  routeLines.forEach((line, id) => {
    if (line.userData.markers) {
      line.userData.markers.forEach(marker => {
        scene.remove(marker)
      })
    }
    scene.remove(line)
  })
  routeLines.clear()
}
