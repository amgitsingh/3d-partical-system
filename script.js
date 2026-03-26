// --- Globals & State ---
let scene, camera, renderer, particles, particleSystem, controls;
const PARTICLE_COUNT = 25000;
let currentTemplate = 'sphere';
let targetPositions = new Float32Array(PARTICLE_COUNT * 3);
let currentPositions = new Float32Array(PARTICLE_COUNT * 3);
let particleColors = new Float32Array(PARTICLE_COUNT * 3);
let templateData = {};

let handTension = 0; // 0 (relaxed/open) to 1 (closed fist)
let targetHandTension = 0;

let particleColor = new THREE.Color(0x00bbff);

const statusEl = document.getElementById('status');
const statusText = statusEl.querySelector('span');
const statusDot = statusEl.querySelector('.status-dot');

function updateStatus(text, state) {
    statusText.textContent = text;
    statusEl.className = state;
    if (state === 'waiting') {
        statusDot.classList.add('pulsing');
    } else {
        statusDot.classList.remove('pulsing');
    }
}

// --- Three.js Setup ---
function initThree() {
    const container = document.getElementById('canvas-container');
    
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050510, 0.002);
    
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 250;
    camera.position.y = 40;
    
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;
    controls.enablePan = false;
    controls.minDistance = 50;
    controls.maxDistance = 500;
    
    // Generate Templates
    generateTemplates();
    
    // Create Particles
    const geometry = new THREE.BufferGeometry();
    
    // Initialize with sphere positions
    for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
        currentPositions[i] = templateData['sphere'][i];
        targetPositions[i] = templateData['sphere'][i];
        
        // Color array init
        const colorOffset = i % 3;
        if (colorOffset === 0) particleColors[i] = particleColor.r;
        if (colorOffset === 1) particleColors[i] = particleColor.g;
        if (colorOffset === 2) particleColors[i] = particleColor.b;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
    
    // Custom shader material for glowing round particles
    const material = new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            scale: { value: 1.0 }
        },
        vertexShader: `
            uniform float time;
            uniform float scale;
            attribute vec3 color;
            varying vec3 vColor;
            void main() {
                vColor = color;
                vec3 pos = position * scale;
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                // Size attenuates with distance
                gl_PointSize = (120.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            void main() {
                vec2 xy = gl_PointCoord.xy - vec2(0.5);
                float ll = length(xy);
                if(ll > 0.5) discard;
                
                // Soft glowing edge
                float alpha = pow(1.0 - (ll * 2.0), 1.5);
                gl_FragColor = vec4(vColor, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    
    particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
    
    window.addEventListener('resize', onWindowResize, false);
    
    animate();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- Template Generators ---
function generateTemplates() {
    const templates = ['sphere', 'hearts', 'flowers', 'saturn', 'buddha', 'fireworks'];
    templates.forEach(t => templateData[t] = new Float32Array(PARTICLE_COUNT * 3));
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const idx = i * 3;
        
        // 1. Sphere
        const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
        const theta = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
        const rSphere = 80;
        templateData['sphere'][idx] = rSphere * Math.cos(theta) * Math.sin(phi);
        templateData['sphere'][idx + 1] = rSphere * Math.sin(theta) * Math.sin(phi);
        templateData['sphere'][idx + 2] = rSphere * Math.cos(phi);
        
        // 2. Hearts (3D Volume)
        const t = Math.PI * 2 * Math.random();
        const v = Math.PI * Math.random();
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
        const hz = Math.sin(v) * 8 * (Math.random() - 0.5);
        const heartScale = 4.5;
        // Add some jitter for volume
        const rH = Math.random() * 2;
        templateData['hearts'][idx] = hx * heartScale + (Math.random()-0.5)*rH;
        templateData['hearts'][idx + 1] = (hy * heartScale) + 15 + (Math.random()-0.5)*rH;
        templateData['hearts'][idx + 2] = hz * heartScale + (Math.random()-0.5)*rH;
        
        // 3. Flowers (3D layered rose curves)
        const k = 5; 
        const fTheta = Math.random() * Math.PI * 2;
        const layerScale = 0.3 + 0.7 * Math.random(); 
        const rFlower = 80 * Math.sin(k * fTheta) * layerScale;
        const fThickness = (1.0 - layerScale) * 30 * (Math.random() - 0.5);
        
        templateData['flowers'][idx] = rFlower * Math.cos(fTheta);
        templateData['flowers'][idx + 1] = rFlower * Math.sin(fTheta);
        templateData['flowers'][idx + 2] = fThickness;
        
        // Rotate flowers a bit to look nice in 3D
        const tempFx = templateData['flowers'][idx];
        const tempFy = templateData['flowers'][idx + 1];
        const tempFz = templateData['flowers'][idx + 2];
        templateData['flowers'][idx] = tempFx;
        templateData['flowers'][idx + 1] = tempFz * Math.cos(Math.PI/4) - tempFy * Math.sin(Math.PI/4);
        templateData['flowers'][idx + 2] = tempFz * Math.sin(Math.PI/4) + tempFy * Math.cos(Math.PI/4);
        
        // 4. Saturn (Ring + Sphere)
        if (i < PARTICLE_COUNT * 0.4) {
            const sPhi = Math.acos(-1 + (2 * (i / (PARTICLE_COUNT*0.4))));
            const sTheta = Math.sqrt(PARTICLE_COUNT*0.4 * Math.PI) * sPhi;
            const sr = 35;
            templateData['saturn'][idx] = sr * Math.cos(sTheta) * Math.sin(sPhi);
            templateData['saturn'][idx + 1] = sr * Math.sin(sTheta) * Math.sin(sPhi);
            templateData['saturn'][idx + 2] = sr * Math.cos(sPhi);
        } else {
            const rTheta = Math.random() * Math.PI * 2;
            const rDist = 55 + Math.random() * 60;
            templateData['saturn'][idx] = rDist * Math.cos(rTheta);
            templateData['saturn'][idx + 1] = (Math.random() - 0.5) * 3;
            templateData['saturn'][idx + 2] = rDist * Math.sin(rTheta);
        }
        
        // Tilt saturn
        const stY = templateData['saturn'][idx + 1];
        const stZ = templateData['saturn'][idx + 2];
        const tilt = 0.4;
        templateData['saturn'][idx + 1] = stY * Math.cos(tilt) - stZ * Math.sin(tilt);
        templateData['saturn'][idx + 2] = stY * Math.sin(tilt) + stZ * Math.cos(tilt);
        
        // 5. Buddha (Meditation pose point cloud)
        const bRand = Math.random();
        let bx, by, bz;
        if (bRand < 0.4) {
            // Base (lotus pose)
            const br = 45 * Math.random();
            const bth = Math.random() * Math.PI * 2;
            bx = br * Math.cos(bth) * 1.2;
            by = -45 + Math.random() * 10 - br*0.1;
            bz = br * Math.sin(bth) * 0.8;
        } else if (bRand < 0.8) {
            // Torso
            const tr = (25 - Math.random()*10) * (1 - Math.pow(Math.random(), 2)); 
            const tth = Math.random() * Math.PI * 2;
            const ty = -35 + 65 * Math.random();
            const widen = 1.0 + (50 - ty)*0.01;
            bx = tr * Math.cos(tth) * widen;
            by = ty;
            bz = tr * Math.sin(tth) * Math.min(1, widen*0.8);
        } else {
            // Head
            const hr = 16 * Math.random();
            const hPhi = Math.acos(-1 + (2 * Math.random()));
            const hTheta = Math.random() * Math.PI * 2;
            bx = hr * Math.cos(hTheta) * Math.sin(hPhi);
            by = 46 + hr * Math.sin(hTheta) * Math.sin(hPhi);
            bz = hr * Math.cos(hPhi);
        }
        templateData['buddha'][idx] = bx;
        templateData['buddha'][idx + 1] = by;
        templateData['buddha'][idx + 2] = bz;
        
        // 6. Fireworks (Spherical Bursts)
        const burstCount = 6;
        const burstId = i % burstCount;
        
        const cx = (Math.sin(burstId * 123.45)) * 70;
        const cy = (Math.cos(burstId * 98.76)) * 60;
        const cz = (Math.sin(burstId * 45.67)) * 50;
        
        // Distribute more densely at the shell of the burst
        const fwDist = 15 + 30 * Math.pow(Math.random(), 0.3);
        const fwTheta = Math.random() * Math.PI * 2;
        const fwPhi = Math.acos(-1 + 2 * Math.random());
        
        templateData['fireworks'][idx] = cx + fwDist * Math.cos(fwTheta) * Math.sin(fwPhi);
        templateData['fireworks'][idx + 1] = cy + fwDist * Math.sin(fwTheta) * Math.sin(fwPhi);
        templateData['fireworks'][idx + 2] = cz + fwDist * Math.cos(fwPhi);
    }
}

// --- Animation Loop ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const time = clock.getElapsedTime();
    
    // Smoothly lerp towards target hand tension
    handTension += (targetHandTension - handTension) * 0.08;
    
    controls.update();
    
    // Map tension [0, 1] -> Scale [1.3 to 0.4] structure expands on release, compacts on tension.
    const targetScale = 1.3 - (handTension * 0.9);
    particleSystem.material.uniforms.scale.value += (targetScale - particleSystem.material.uniforms.scale.value) * 0.1;
    particleSystem.material.uniforms.time.value = time;
    
    const positions = particleSystem.geometry.attributes.position.array;
    
    // Morph speed faster if high tension
    const morphSpeed = 0.04 + (handTension * 0.04);
    
    for (let i = 0; i < PARTICLE_COUNT * 3; i+=3) {
        // Morph towards target shape
        positions[i] += (targetPositions[i] - positions[i]) * morphSpeed;
        positions[i+1] += (targetPositions[i+1] - positions[i+1]) * morphSpeed;
        positions[i+2] += (targetPositions[i+2] - positions[i+2]) * morphSpeed;
        
        // Apply dynamic noise/movement
        // High tension = fast jitter, Low tension = slow breathing
        const isJitter = handTension > 0.4;
        const breatheFreq = isJitter ? 8.0 : 1.5;
        const breatheAmp = isJitter ? 0.3 + (handTension*0.5) : 0.08;
        
        // Unique phase for each particle to prevent uniform shifting
        const phaseX = i * 0.1;
        const phaseY = i * 0.13;
        const phaseZ = i * 0.17;
        
        positions[i] += Math.sin(time * breatheFreq + phaseX) * breatheAmp;
        positions[i+1] += Math.cos(time * breatheFreq * 1.1 + phaseY) * breatheAmp;
        positions[i+2] += Math.sin(time * breatheFreq * 0.9 + phaseZ) * breatheAmp;
    }
    
    particleSystem.geometry.attributes.position.needsUpdate = true;
    
    renderer.render(scene, camera);
}

// --- Hand Tracking ---
const videoElement = document.getElementById('webcam-video');

function onHandResults(results) {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        updateStatus('Tracking Active', 'active');
        
        const landmarks = results.multiHandLandmarks[0]; // Primary hand
        
        // Calculate average distance from fingertips to palm base (landmark 0)
        const wrist = landmarks[0];
        const fingertips = [landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
        
        let avgDist = 0;
        for (let tip of fingertips) {
            const dx = tip.x - wrist.x;
            const dy = tip.y - wrist.y;
            const dz = tip.z - wrist.z;
            avgDist += Math.sqrt(dx*dx + dy*dy + dz*dz);
        }
        avgDist /= fingertips.length;
        
        // In mediapipe normalized coords, open hand distance is roughly > 0.4
        // Closed fist distance is < 0.2
        // Map this distance to a tension scale of 0 (open) to 1 (closed)
        let tension = 1.0 - Math.min(Math.max((avgDist - 0.15) / 0.25, 0), 1);
        
        // Apply some smoothing exponent to make it snap naturally
        targetHandTension = Math.pow(tension, 1.5);
    } else {
        updateStatus('Show Hands to Interact', 'waiting');
        // Relax to default when hands leave view
        targetHandTension = 0;
    }
}

async function initHandTracking() {
    try {
        const hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });
        
        hands.setOptions({
            maxNumHands: 1, // Focus on primary hand for tension
            modelComplexity: 1,
            minDetectionConfidence: 0.6,
            minTrackingConfidence: 0.6
        });
        
        hands.onResults(onHandResults);
        
        const cameraObj = new Camera(videoElement, {
            onFrame: async () => {
                await hands.send({image: videoElement});
            },
            width: 320,
            height: 240
        });
        
        await cameraObj.start();
        updateStatus('Camera Connected. Show Hands.', 'waiting');
    } catch (error) {
        console.error("Camera access failed:", error);
        updateStatus('Camera Access Denied or Missing', 'error');
    }
}

// --- UI Interactions ---
function setupUI() {
    const btns = document.querySelectorAll('.template-btn');
    btns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            btns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            const templateName = e.target.getAttribute('data-template');
            currentTemplate = templateName;
            
            // Assign new target positions
            for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
                targetPositions[i] = templateData[templateName][i];
            }
        });
    });
    
    const colorPicker = document.getElementById('color-picker');
    colorPicker.addEventListener('input', (e) => {
        particleColor.set(e.target.value);
        
        const colors = particleSystem.geometry.attributes.color.array;
        for (let i = 0; i < PARTICLE_COUNT * 3; i+=3) {
            colors[i] = particleColor.r;
            colors[i+1] = particleColor.g;
            colors[i+2] = particleColor.b;
        }
        particleSystem.geometry.attributes.color.needsUpdate = true;
    });
}

// --- Startup ---
window.onload = () => {
    initThree();
    setupUI();
    initHandTracking();
};
