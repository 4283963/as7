import * as THREE from 'three'

export function generateBuildings(scene) {
  const buildingGroup = new THREE.Group()
  buildingGroup.name = 'buildings'

  const gridSize = 20
  const cellSize = 20

  for (let x = -gridSize / 2; x < gridSize / 2; x++) {
    for (let z = -gridSize / 2; z < gridSize / 2; z++) {
      if (Math.random() > 0.3) {
        const building = createBuilding()
        building.position.set(
          x * cellSize + (Math.random() - 0.5) * 8,
          0,
          z * cellSize + (Math.random() - 0.5) * 8
        )
        buildingGroup.add(building)
      }
    }
  }

  scene.add(buildingGroup)
  return buildingGroup
}

function createBuilding() {
  const group = new THREE.Group()

  const width = 5 + Math.random() * 10
  const height = 10 + Math.random() * 40
  const depth = 5 + Math.random() * 10

  const geometry = new THREE.BoxGeometry(width, height, depth)

  const color = new THREE.Color()
  color.setHSL(0.55 + Math.random() * 0.1, 0.3, 0.2 + Math.random() * 0.2)
  const material = new THREE.MeshPhongMaterial({
    color: color,
    transparent: true,
    opacity: 0.8,
    shininess: 20
  })

  const building = new THREE.Mesh(geometry, material)
  building.position.y = height / 2
  building.castShadow = true
  building.receiveShadow = true
  group.add(building)

  addWindows(group, width, height, depth)

  const edgeGeometry = new THREE.EdgesGeometry(geometry)
  const edgeMaterial = new THREE.LineBasicMaterial({
    color: 0x00d4ff,
    transparent: true,
    opacity: 0.3
  })
  const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial)
  edges.position.y = height / 2
  group.add(edges)

  return group
}

function addWindows(group, width, height, depth) {
  const windowMaterial = new THREE.MeshBasicMaterial({
    color: Math.random() > 0.5 ? 0xffffaa : 0x446688,
    transparent: true,
    opacity: 0.8
  })

  const windowGeometry = new THREE.PlaneGeometry(0.8, 1.2)

  const floors = Math.floor(height / 4)
  const windowsPerFloor = Math.floor(width / 2.5)

  for (let floor = 1; floor < floors; floor++) {
    for (let w = 0; w < windowsPerFloor; w++) {
      const window1 = new THREE.Mesh(windowGeometry, windowMaterial.clone())
      window1.material.color.setHex(Math.random() > 0.3 ? 0xffffaa : 0x446688)
      window1.position.set(
        -width / 2 + 1 + w * 2.5,
        floor * 4 - height / 2 + 2,
        depth / 2 + 0.01
      )
      group.add(window1)

      const window2 = new THREE.Mesh(windowGeometry, windowMaterial.clone())
      window2.material.color.setHex(Math.random() > 0.3 ? 0xffffaa : 0x446688)
      window2.position.set(
        -width / 2 + 1 + w * 2.5,
        floor * 4 - height / 2 + 2,
        -depth / 2 - 0.01
      )
      window2.rotation.y = Math.PI
      group.add(window2)
    }
  }
}

export function createGround(scene) {
  const groundGeometry = new THREE.PlaneGeometry(500, 500, 50, 50)
  const groundMaterial = new THREE.MeshPhongMaterial({
    color: 0x0a1628,
    side: THREE.DoubleSide
  })
  const ground = new THREE.Mesh(groundGeometry, groundMaterial)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const gridHelper = new THREE.GridHelper(500, 100, 0x004466, 0x002244)
  gridHelper.position.y = 0.01
  scene.add(gridHelper)

  return ground
}

export function createRoads(scene) {
  const roadGroup = new THREE.Group()
  roadGroup.name = 'roads'

  const roadMaterial = new THREE.MeshPhongMaterial({
    color: 0x1a2a3a
  })

  for (let i = -8; i <= 8; i++) {
    const roadH = new THREE.Mesh(
      new THREE.BoxGeometry(500, 0.1, 8),
      roadMaterial
    )
    roadH.position.set(0, 0.05, i * 40)
    roadGroup.add(roadH)

    const roadV = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.1, 500),
      roadMaterial
    )
    roadV.position.set(i * 40, 0.05, 0)
    roadGroup.add(roadV)
  }

  scene.add(roadGroup)
  return roadGroup
}
