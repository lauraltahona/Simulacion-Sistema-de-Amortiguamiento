// ==================== VARIABLES GLOBALES ====================
const ANIM_CANVAS = document.getElementById('animationCanvas');
const ANIM_CTX = ANIM_CANVAS.getContext('2d');
const GRAPH_CANVAS = document.getElementById('graphCanvas');
const GRAPH_CTX = GRAPH_CANVAS.getContext('2d');

let m = 5.0, k = 50.0, b = 2.0, bumpHeight = 1.0;
let x = 0.0, v = 0.0, t = 0.0;
let carX = 50;
let isRunning = false;
let lastTime = 0;
let history = [];
const MAX_HISTORY = 800;
const GRAPH_TIME_WINDOW = 12;

const ROAD_Y = 240;
const PIXELS_PER_METER = 55;
const WHEEL_RADIUS = 22;
const CAR_WIDTH = 160;
const BODY_HEIGHT = 45;
const REST_SUSPENSION = 85;
const BUMP_START_X = 380;
const BUMP_WIDTH = 110;

// ==================== ACTUALIZAR SLIDERS Y DIAGNÓSTICO ====================
function updateSliders() {
    document.getElementById('massValue').textContent = m.toFixed(1);
    document.getElementById('kValue').textContent = k.toFixed(0);
    document.getElementById('bValue').textContent = b.toFixed(1);
    document.getElementById('bumpValue').textContent = bumpHeight.toFixed(1);

    const wn = Math.sqrt(k / m);
    const zeta = b / (2 * Math.sqrt(m * k));

    document.getElementById('wnValue').textContent = wn.toFixed(2) + ' rad/s';
    document.getElementById('zetaValue').textContent = zeta.toFixed(2);

    let estado = 'SUBAMORTIGUADO';
    let color = '#ffcc00';
    if (zeta > 1.05) {
        estado = 'SOBREAMORTIGUADO';
        color = '#4488ff';
    } else if (zeta > 0.95 && zeta < 1.05) {
        estado = 'CRÍTICAMENTE AMORTIGUADO';
        color = '#00ffaa';
    }
    const stateEl = document.getElementById('stateValue');
    stateEl.textContent = estado;
    stateEl.style.color = color;
}

// ==================== FÍSICA ====================
function updatePhysics(dt) {
    const carCenterX = carX + CAR_WIDTH / 2;
    
    // Altura del resalto r(t)
    let r = (carCenterX > BUMP_START_X && carCenterX < BUMP_START_X + BUMP_WIDTH) ? bumpHeight : 0;

    // === ECUACIÓN DIFERENCIAL ===
    const ax = (k * r - b * v - k * x) / m;
    
    v += ax * dt;
    x += v * dt;

    // Guardar en historial CADA paso (más suave y sin saltos)
    t += dt;
    history.push({ t: t, x: x, r: r });
    
    if (history.length > MAX_HISTORY) {
        history.shift();
    }
}

// ==================== DIBUJAR COCHE ====================
function drawCar() {
    ANIM_CTX.clearRect(0, 0, ANIM_CANVAS.width, ANIM_CANVAS.height);

    const carCenterX = carX + CAR_WIDTH / 2;
    let roadY = ROAD_Y;
    let currentR = 0;
    if (carCenterX > BUMP_START_X && carCenterX < BUMP_START_X + BUMP_WIDTH) {
        roadY = ROAD_Y - bumpHeight * PIXELS_PER_METER;
        currentR = bumpHeight;
    }

    const wheelY = roadY - WHEEL_RADIUS;
    const deflectionPx = (x - currentR) * PIXELS_PER_METER;
    const bodyY = wheelY - REST_SUSPENSION - deflectionPx;

    // Carretera
    ANIM_CTX.fillStyle = '#555';
    ANIM_CTX.fillRect(0, ROAD_Y - 10, ANIM_CANVAS.width, 40);

    // Resalto
    ANIM_CTX.fillStyle = '#777';
    ANIM_CTX.fillRect(BUMP_START_X, roadY - 12, BUMP_WIDTH, 24);

    // Ruedas
    ANIM_CTX.fillStyle = '#111';
    ANIM_CTX.beginPath();
    ANIM_CTX.arc(carX + 38, wheelY, WHEEL_RADIUS, 0, Math.PI * 2);
    ANIM_CTX.fill();
    ANIM_CTX.beginPath();
    ANIM_CTX.arc(carX + CAR_WIDTH - 38, wheelY, WHEEL_RADIUS, 0, Math.PI * 2);
    ANIM_CTX.fill();

    // Chasis
    ANIM_CTX.fillStyle = '#e74c3c';
    ANIM_CTX.fillRect(carX + 15, bodyY - BODY_HEIGHT / 2, CAR_WIDTH - 30, BODY_HEIGHT);

    // Cabina
    ANIM_CTX.fillStyle = '#c0392b';
    ANIM_CTX.fillRect(carX + 55, bodyY - BODY_HEIGHT / 2 - 22, 72, 28);

    // Suspensión simple
    ANIM_CTX.strokeStyle = '#f1c40f';
    ANIM_CTX.lineWidth = 6;
    ANIM_CTX.beginPath();
    ANIM_CTX.moveTo(carX + CAR_WIDTH / 2 - 10, wheelY + 5);
    ANIM_CTX.lineTo(carX + CAR_WIDTH / 2 + 10, bodyY + 10);
    ANIM_CTX.stroke();
}

// ==================== DIBUJAR GRÁFICA ====================
function drawGraph() {
    GRAPH_CTX.clearRect(0, 0, GRAPH_CANVAS.width, GRAPH_CANVAS.height);

    if (history.length < 2) return;

    const latestTime = history[history.length - 1].t;
    const oldestVisible = Math.max(0, latestTime - GRAPH_TIME_WINDOW);

    const visible = history.filter(p => p.t >= oldestVisible);

    if (visible.length < 2) return;

    const xScale = (GRAPH_CANVAS.width - 70) / GRAPH_TIME_WINDOW;
    const yRange = 3.0;                    // de -0.5 a 2.5 metros
    const yScale = (GRAPH_CANVAS.height - 70) / yRange;

    const baseY = GRAPH_CANVAS.height - 40;

    GRAPH_CTX.strokeStyle = '#00ff88';
    GRAPH_CTX.lineWidth = 3.5;
    GRAPH_CTX.shadowBlur = 8;
    GRAPH_CTX.shadowColor = '#00ff88';
    GRAPH_CTX.beginPath();

    visible.forEach((p, i) => {
        const px = 45 + (p.t - oldestVisible) * xScale;
        const py = baseY - (p.x + 0.5) * yScale; 
        if (i === 0) GRAPH_CTX.moveTo(px, py);
        else GRAPH_CTX.lineTo(px, py);
    });
    GRAPH_CTX.stroke();
    GRAPH_CTX.shadowBlur = 0;

    GRAPH_CTX.strokeStyle = '#ff5555';
    GRAPH_CTX.lineWidth = 2.5;
    GRAPH_CTX.setLineDash([6, 4]);
    GRAPH_CTX.beginPath();

    visible.forEach((p, i) => {
        const px = 45 + (p.t - oldestVisible) * xScale;
        const py = baseY - (p.r + 0.5) * yScale;
        if (i === 0) GRAPH_CTX.moveTo(px, py);
        else GRAPH_CTX.lineTo(px, py);
    });
    GRAPH_CTX.stroke();
    GRAPH_CTX.setLineDash([]);

    GRAPH_CTX.strokeStyle = 'rgba(255,255,255,0.2)';
    GRAPH_CTX.lineWidth = 1;
    GRAPH_CTX.beginPath();
    GRAPH_CTX.moveTo(45, baseY - 0.5 * yScale);
    GRAPH_CTX.lineTo(GRAPH_CANVAS.width - 25, baseY - 0.5 * yScale);
    GRAPH_CTX.stroke();
}

// ==================== BUCLE DE ANIMACIÓN ====================
function animate(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const delta = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    if (isRunning) {
        t += delta;
        carX += 140 * delta;

        if (carX > ANIM_CANVAS.width + 100) carX = -CAR_WIDTH - 50;

        const steps = Math.floor(delta / 0.008) + 1;
        for (let i = 0; i < steps; i++) {
            updatePhysics(0.008);
        }

        drawCar();
        drawGraph();
    } else {
        drawCar();
        drawGraph();
    }

    requestAnimationFrame(animate);
}

// ==================== CONTROLES ====================
function setupControls() {
    document.getElementById('massSlider').addEventListener('input', e => {
        m = parseFloat(e.target.value);
        updateSliders();
    });

    document.getElementById('kSlider').addEventListener('input', e => {
        k = parseFloat(e.target.value);
        updateSliders();
    });

    document.getElementById('bSlider').addEventListener('input', e => {
        b = parseFloat(e.target.value);
        updateSliders();
    });

    document.getElementById('bumpSlider').addEventListener('input', e => {
        bumpHeight = parseFloat(e.target.value);
        updateSliders();
    });

    document.getElementById('playBtn').addEventListener('click', () => {
        isRunning = !isRunning;
        document.getElementById('playBtn').textContent = isRunning ? '⏸ Pausar' : '▶ Iniciar Simulación';
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
        x = 0; v = 0; t = 0; carX = 50; history = [];
        isRunning = false;
        document.getElementById('playBtn').textContent = '▶ Iniciar Simulación';
        updateSliders();
    });
}

// ==================== INICIO ====================
window.onload = () => {
    updateSliders();
    setupControls();
    drawCar();
    requestAnimationFrame(animate);
};
