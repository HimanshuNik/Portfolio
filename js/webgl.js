const canvas = document.querySelector('.webgl');

// 1. Scene Setup
const scene = new THREE.Scene();
// Deep fog for depth effect
scene.fog = new THREE.FogExp2(0x030305, 0.025);

// 2. Dimensions
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
};

// 3. Camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100);
camera.position.z = 8;
camera.position.y = 2;
scene.add(camera);

// 4. Renderer
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true, 
    antialias: true
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// 5. Advanced Particle System (AI / Data Flow)
const particlesCount = 12000;
const positions = new Float32Array(particlesCount * 3);
const colors = new Float32Array(particlesCount * 3);
const scales = new Float32Array(particlesCount);

const color1 = new THREE.Color(0x6366f1); // Indigo
const color2 = new THREE.Color(0xec4899); // Pink
const color3 = new THREE.Color(0x0ea5e9); // Light blue

for(let i = 0; i < particlesCount; i++) {
    const i3 = i * 3;
    
    // Wave-like distribution in a wide, deep field
    const x = (Math.random() - 0.5) * 50;
    const z = (Math.random() - 0.5) * 50;
    
    // Y is dependent on x and z to form a landscape / wave, with some noise
    const y = Math.sin(x * 0.4) * Math.cos(z * 0.4) * 2 + (Math.random() - 0.5) * 4;
    
    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    // Mix colors based on position
    const mixedColor = color1.clone();
    if (Math.random() > 0.5) {
        mixedColor.lerp(color2, Math.random());
    } else {
        mixedColor.lerp(color3, Math.random());
    }

    colors[i3] = mixedColor.r;
    colors[i3 + 1] = mixedColor.g;
    colors[i3 + 2] = mixedColor.b;
    
    scales[i] = Math.random();
}

const particlesGeometry = new THREE.BufferGeometry();
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
particlesGeometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

// Create a glowing circular particle material via Canvas API
const canvas2d = document.createElement('canvas');
canvas2d.width = 32;
canvas2d.height = 32;
const context = canvas2d.getContext('2d');
const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
gradient.addColorStop(0, 'rgba(255,255,255,1)');
gradient.addColorStop(1, 'rgba(255,255,255,0)');
context.fillStyle = gradient;
context.fillRect(0, 0, 32, 32);
const particleTexture = new THREE.CanvasTexture(canvas2d);

// Create ShaderMaterial for advanced vertex manipulation (scaling/wave motion)
const particlesMaterial = new THREE.ShaderMaterial({
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    transparent: true,
    uniforms: {
        uTime: { value: 0 },
        uTexture: { value: particleTexture }
    },
    vertexShader: `
        uniform float uTime;
        attribute float aScale;
        varying vec3 vColor;
        
        void main() {
            vColor = color;
            vec4 modelPosition = modelMatrix * vec4(position, 1.0);
            
            // Subtle wave motion on Y axis
            modelPosition.y += sin(uTime * 0.5 + modelPosition.x * 0.5) * 0.2;
            modelPosition.y += cos(uTime * 0.3 + modelPosition.z * 0.5) * 0.2;
            
            vec4 viewPosition = viewMatrix * modelPosition;
            vec4 projectedPosition = projectionMatrix * viewPosition;
            
            gl_Position = projectedPosition;
            
            // Size attenuation
            gl_PointSize = (40.0 * aScale) * (1.0 / - viewPosition.z);
        }
    `,
    fragmentShader: `
        uniform sampler2D uTexture;
        varying vec3 vColor;
        
        void main() {
            vec4 textureColor = texture2D(uTexture, gl_PointCoord);
            gl_FragColor = vec4(vColor, 1.0) * textureColor;
        }
    `
});

const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

// 5b. Stone Fragments
const fragments = [];
const fragmentGeometry = new THREE.DodecahedronGeometry(0.5, 0); // low poly stone
const fragmentMaterial = new THREE.MeshStandardMaterial({
    color: 0x151520,
    roughness: 0.9,
    metalness: 0.3,
    flatShading: true
});

for (let i = 0; i < 40; i++) {
    const mesh = new THREE.Mesh(fragmentGeometry, fragmentMaterial);
    
    mesh.position.x = (Math.random() - 0.5) * 40;
    mesh.position.y = (Math.random() - 0.5) * 40;
    mesh.position.z = (Math.random() - 0.5) * 20 - 5;
    
    mesh.rotation.x = Math.random() * Math.PI;
    mesh.rotation.y = Math.random() * Math.PI;
    
    const scale = Math.random() * 0.8 + 0.2;
    mesh.scale.set(scale, scale, scale);
    
    scene.add(mesh);
    
    fragments.push({
        mesh: mesh,
        rotationSpeed: {
            x: (Math.random() - 0.5) * 0.005,
            y: (Math.random() - 0.5) * 0.005
        },
        yOffset: Math.random() * Math.PI * 2
    });
}

// 5c. Lighting (required for MeshStandardMaterial)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambientLight);

const pLight1 = new THREE.PointLight(0x6366f1, 2, 50); 
pLight1.position.set(5, 5, 5);
scene.add(pLight1);

const pLight2 = new THREE.PointLight(0xec4899, 2, 50); 
pLight2.position.set(-5, -5, 2);
scene.add(pLight2);

// 6. Interactivity & State
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;
let scrollY = 0;

const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

// Mouse movement tracker for parallax
document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX) * 0.0015;
    mouseY = (event.clientY - windowHalfY) * 0.0015;
});

// Exposed function for app.js to update scroll position via Locomotive Scroll
window.updateWebglScroll = function(y) {
    scrollY = y;
};

// 7. Animation Loop
const clock = new THREE.Clock();

const tick = () => {
    const elapsedTime = clock.getElapsedTime();
    
    // Update Shader Time
    particlesMaterial.uniforms.uTime.value = elapsedTime;
    
    // Smooth mouse target follow
    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;

    // Camera subtle parallax
    camera.position.x += (targetX - camera.position.x) * 0.5;
    // keep base height at 2, subtract mouse movement
    camera.position.y += (-targetY - camera.position.y + 2) * 0.5; 
    
    camera.lookAt(scene.position);

    // Slowly rotate the entire particle field
    particlesMesh.rotation.y = elapsedTime * 0.02;
    
    // Parallax effect on particles based on scroll
    // Move up through the field
    particlesMesh.position.y = (scrollY * 0.003);
    particlesMesh.position.z = (scrollY * 0.002);

    // Animate Fragments
    fragments.forEach(frag => {
        frag.mesh.rotation.x += frag.rotationSpeed.x;
        frag.mesh.rotation.y += frag.rotationSpeed.y;
        
        // Gentle float
        frag.mesh.position.y += Math.sin(elapsedTime * 0.5 + frag.yOffset) * 0.002;
    });

    // Render
    renderer.render(scene, camera);

    // Loop
    window.requestAnimationFrame(tick);
};

tick();

// 8. Handle Resizing
window.addEventListener('resize', () => {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;

    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
