// Variables globales
let canvas;
let currentColor = '#FFFFFF';
let brushSize = 10;
let isDrawing = false;
let lastMouseX = 0;
let lastMouseY = 0;
let audioEnabled = true;
let audioInitialized = false;
let audioReady = false;
let volume = 0.5;

// Configuración de audio con Tone.js
let currentSynth;
let breathingTechnique = 'water';
let particles = [];

// Datos de las técnicas de respiración
const breathingTechniques = {
    water: {
        name: 'Respiración de Agua',
        color: '#4A90E2',
        description: 'Sonidos fluidos y ondulantes',
        synthConfig: {
            oscillator: { type: 'sine' },
            envelope: { attack: 0.1, decay: 0.3, sustain: 0.5, release: 0.8 },
            filter: { frequency: 1000, rolloff: -24 }
        }
    },
    fire: {
        name: 'Respiración de Fuego',
        color: '#FF6B35',
        description: 'Sonidos cálidos y crujientes',
        synthConfig: {
            oscillator: { type: 'sawtooth' },
            envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.5 },
            filter: { frequency: 800, rolloff: -12 }
        }
    },
    thunder: {
        name: 'Respiración del Trueno',
        color: '#FFD700',
        description: 'Sonidos eléctricos y percusivos',
        synthConfig: {
            oscillator: { type: 'square' },
            envelope: { attack: 0.001, decay: 0.1, sustain: 0.2, release: 0.3 },
            filter: { frequency: 2000, rolloff: -18 }
        }
    },
    stone: {
        name: 'Respiración de Piedra',
        color: '#8B4513',
        description: 'Sonidos profundos y resonantes',
        synthConfig: {
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.2, decay: 0.5, sustain: 0.7, release: 1.0 },
            filter: { frequency: 400, rolloff: -24 }
        }
    }
};

// Configuración de P5.js
function setup() {
    canvas = createCanvas(800, 600);
    canvas.parent('p5-canvas');
    background(20, 25, 35);
    
    // NO inicializar audio automáticamente
    console.log('Canvas configurado - Esperando interacción del usuario para iniciar audio');
    
    // Event listeners
    setupEventListeners();
    
    // Configurar canvas para que se ajuste al contenedor
    resizeCanvasToContainer();
}

function draw() {
    // Actualizar partículas
    updateParticles();
    
    // Efectos de fondo sutiles
    drawBackgroundEffects();
}

function resizeCanvasToContainer() {
    const container = document.getElementById('p5-canvas');
    const rect = container.getBoundingClientRect();
    resizeCanvas(rect.width, rect.height);
    background(20, 25, 35);
}

// Inicializar sistema de audio SOLO después de interacción del usuario
async function initializeAudio() {
    try {
        console.log('Iniciando contexto de audio...');
        updateDrawingStatus('Inicializando audio...');
        
        // Mostrar indicador de carga
        showAudioLoading(true);
        
        // Iniciar Tone.js
        await Tone.start();
        console.log('Audio context started successfully');
        console.log('Audio context state:', Tone.context.state);
        
        // Verificar que el contexto esté realmente ejecutándose
        if (Tone.context.state === 'running') {
            audioInitialized = true;
            audioReady = true;
            
            // Configurar sintetizadores
            setupSynthesizers();
            
            // Ocultar overlay de inicio
            hideAudioOverlay();
            
            // Mostrar estado de éxito
            showAudioStatus(true);
            updateDrawingStatus('Audio inicializado correctamente - ¡Listo para dibujar!');
            
            console.log('Sistema de audio completamente inicializado');
        } else {
            throw new Error('El contexto de audio no se pudo inicializar correctamente');
        }
        
    } catch (error) {
        console.error('Error starting audio:', error);
        audioReady = false;
        audioInitialized = false;
        
        // Mostrar error al usuario
        updateDrawingStatus('Error al inicializar audio - Modo solo visual');
        showAudioError(error.message);
        
        // Mostrar botón para reintentar
        showReinitButton(true);
    } finally {
        showAudioLoading(false);
    }
}

function setupSynthesizers() {
    try {
        createSynthesizer();
        console.log('Sintetizadores configurados correctamente');
    } catch (error) {
        console.error('Error configurando sintetizadores:', error);
        audioReady = false;
    }
}

function createSynthesizer() {
    // Limpiar sintetizador anterior
    if (currentSynth) {
        currentSynth.dispose();
    }
    
    const technique = breathingTechniques[breathingTechnique];
    currentSynth = new Tone.MonoSynth(technique.synthConfig);
    
    // Efectos adicionales según la técnica
    let effects = [];
    
    switch (breathingTechnique) {
        case 'water':
            effects.push(new Tone.Chorus(4, 2.5, 0.5));
            effects.push(new Tone.Reverb(0.3));
            break;
        case 'fire':
            effects.push(new Tone.Distortion(0.4));
            effects.push(new Tone.Filter(800, 'lowpass'));
            break;
        case 'thunder':
            effects.push(new Tone.PingPongDelay('8n', 0.2));
            effects.push(new Tone.BitCrusher(8));
            break;
        case 'stone':
            effects.push(new Tone.Reverb(0.8));
            effects.push(new Tone.Filter(400, 'lowpass'));
            break;
    }
    
    // Conectar efectos
    if (effects.length > 0) {
        currentSynth.chain(...effects, Tone.Destination);
    } else {
        currentSynth.toDestination();
    }
    
    // Configurar volumen
    currentSynth.volume.value = Tone.gainToDb(volume);
    
    console.log(`Sintetizador configurado para técnica: ${technique.name}`);
}

// Funciones de interfaz de audio
function hideAudioOverlay() {
    const overlay = document.getElementById('audio-overlay');
    overlay.classList.add('hidden');
    console.log('Overlay de audio ocultado');
}

function showAudioOverlay() {
    const overlay = document.getElementById('audio-overlay');
    overlay.classList.remove('hidden');
}

function showAudioLoading(show) {
    const loadingDiv = document.getElementById('audio-loading');
    const initButton = document.getElementById('init-audio-btn');
    
    if (show) {
        loadingDiv.classList.remove('hidden');
        initButton.style.display = 'none';
    } else {
        loadingDiv.classList.add('hidden');
        initButton.style.display = 'block';
    }
}

function showAudioStatus(success) {
    const statusDiv = document.getElementById('audio-status');
    statusDiv.classList.remove('hidden');
    
    if (success) {
        statusDiv.innerHTML = '<span class="status status--success audio-indicator">🎵 Audio Activo</span>';
    } else {
        statusDiv.innerHTML = '<span class="status status--error">🚫 Audio Inactivo</span>';
    }
}

function showAudioError(message) {
    const statusDiv = document.getElementById('audio-status');
    statusDiv.classList.remove('hidden');
    statusDiv.innerHTML = `<span class="status status--error">⚠️ Error: ${message}</span>`;
}

function showReinitButton(show) {
    const reinitBtn = document.getElementById('reinit-audio-btn');
    if (show) {
        reinitBtn.classList.remove('hidden');
    } else {
        reinitBtn.classList.add('hidden');
    }
}

// Event listeners
function setupEventListeners() {
    // Botón de inicialización de audio
    document.getElementById('init-audio-btn').addEventListener('click', async () => {
        await initializeAudio();
    });
    
    // Botón de reinicialización de audio
    document.getElementById('reinit-audio-btn').addEventListener('click', async () => {
        showReinitButton(false);
        await initializeAudio();
    });
    
    // Técnica de respiración
    document.getElementById('breathing-technique').addEventListener('change', (e) => {
        breathingTechnique = e.target.value;
        if (audioReady) {
            createSynthesizer();
        }
        updateTechniqueDisplay();
        updateCanvasStyle();
    });
    
    // Colores
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelector('.color-btn.active').classList.remove('active');
            e.target.classList.add('active');
            currentColor = e.target.dataset.color;
        });
    });
    
    // Tamaño de pincel
    const brushSizeSlider = document.getElementById('brush-size');
    brushSizeSlider.addEventListener('input', (e) => {
        brushSize = parseInt(e.target.value);
        document.getElementById('brush-size-display').textContent = `${brushSize}px`;
    });
    
    // Control de volumen
    document.getElementById('volume-control').addEventListener('input', (e) => {
        volume = parseFloat(e.target.value) / 100;
        if (currentSynth && audioReady) {
            currentSynth.volume.value = Tone.gainToDb(volume);
        }
    });
    
    // Toggle de audio
    document.getElementById('audio-toggle').addEventListener('click', toggleAudio);
    
    // Limpiar canvas
    document.getElementById('clear-canvas').addEventListener('click', clearCanvas);
    
    // Redimensionar canvas cuando cambie el tamaño de la ventana
    window.addEventListener('resize', resizeCanvasToContainer);
}

// Función para reproducir audio durante el dibujo
function playAudioForDrawing(x, y, velocity) {
    // Verificar que el audio esté listo y habilitado
    if (!audioReady || !audioEnabled || !audioInitialized) {
        return;
    }
    
    // Verificar el estado del contexto de audio
    if (Tone.context.state !== 'running') {
        console.warn('Audio context no está ejecutándose:', Tone.context.state);
        return;
    }
    
    try {
        const frequency = mapMouseToFrequency(y);
        const dynamicVolume = map(velocity, 0, 50, 0.1, 1.0) * volume;
        
        if (currentSynth) {
            currentSynth.setNote(frequency);
            currentSynth.volume.value = Tone.gainToDb(dynamicVolume);
        }
    } catch (error) {
        console.error('Error reproduciendo audio:', error);
    }
}

function updateTechniqueDisplay() {
    const technique = breathingTechniques[breathingTechnique];
    document.getElementById('technique-description').textContent = technique.description;
}

function updateCanvasStyle() {
    const container = document.querySelector('.canvas-container');
    container.className = `canvas-container breathing-${breathingTechnique}`;
}

// Funciones de dibujo
function mousePressed() {
    if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
        isDrawing = true;
        lastMouseX = mouseX;
        lastMouseY = mouseY;
        
        // Reproducir audio si está disponible
        if (audioReady && audioEnabled && currentSynth) {
            try {
                const frequency = mapMouseToFrequency(mouseY);
                currentSynth.triggerAttack(frequency);
            } catch (error) {
                console.error('Error al iniciar nota:', error);
            }
        }
        
        updateDrawingStatus('Dibujando...');
    }
}

function mouseDragged() {
    if (isDrawing && mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
        // Dibujar línea
        stroke(currentColor);
        strokeWeight(brushSize);
        strokeCap(ROUND);
        line(lastMouseX, lastMouseY, mouseX, mouseY);
        
        // Calcular velocidad para el volumen
        const speed = dist(mouseX, mouseY, lastMouseX, lastMouseY);
        
        // Actualizar audio
        playAudioForDrawing(mouseX, mouseY, speed);
        
        // Crear partículas
        createParticle(mouseX, mouseY, speed);
        
        // Actualizar posición anterior
        lastMouseX = mouseX;
        lastMouseY = mouseY;
    }
}

function mouseReleased() {
    if (isDrawing) {
        isDrawing = false;
        
        // Detener audio si está disponible
        if (audioReady && audioEnabled && currentSynth) {
            try {
                currentSynth.triggerRelease();
            } catch (error) {
                console.error('Error al detener nota:', error);
            }
        }
        
        updateDrawingStatus(audioReady ? 'Listo para dibujar' : 'Listo para dibujar (sin audio)');
    }
}

// Mapear posición del mouse a frecuencia
function mapMouseToFrequency(y) {
    // Mapear de arriba (agudo) a abajo (grave)
    return map(y, 0, height, 800, 200);
}

// Sistema de partículas
function createParticle(x, y, speed) {
    const technique = breathingTechniques[breathingTechnique];
    particles.push({
        x: x,
        y: y,
        vx: random(-2, 2),
        vy: random(-3, -1),
        life: 60,
        maxLife: 60,
        color: technique.color,
        size: map(speed, 0, 50, 2, 8)
    });
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        
        // Actualizar posición
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1; // Gravedad
        p.life--;
        
        // Dibujar partícula
        push();
        translate(p.x, p.y);
        
        const alpha = map(p.life, 0, p.maxLife, 0, 255);
        fill(red(p.color), green(p.color), blue(p.color), alpha);
        noStroke();
        circle(0, 0, p.size);
        pop();
        
        // Remover partículas muertas
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawBackgroundEffects() {
    // Efectos sutiles de fondo según la técnica
    push();
    const time = millis() * 0.001;
    
    switch (breathingTechnique) {
        case 'water':
            // Ondas sutiles
            for (let i = 0; i < 3; i++) {
                stroke(74, 144, 226, 30);
                strokeWeight(1);
                noFill();
                let y = height * 0.8 + sin(time + i) * 20;
                beginShape();
                for (let x = 0; x < width; x += 10) {
                    vertex(x, y + sin((x * 0.01) + time) * 10);
                }
                endShape();
            }
            break;
            
        case 'fire':
            // Chispas aleatorias
            if (frameCount % 10 === 0) {
                for (let i = 0; i < 5; i++) {
                    stroke(255, 107, 53, 150);
                    strokeWeight(2);
                    point(random(width), random(height * 0.7, height));
                }
            }
            break;
            
        case 'thunder':
            // Líneas eléctricas ocasionales
            if (frameCount % 30 === 0) {
                stroke(255, 215, 0, 100);
                strokeWeight(1);
                for (let i = 0; i < 3; i++) {
                    line(random(width), random(height), random(width), random(height));
                }
            }
            break;
            
        case 'stone':
            // Puntos estáticos como rocas
            stroke(139, 69, 19, 50);
            strokeWeight(3);
            for (let i = 0; i < 20; i++) {
                let x = (i * 50 + sin(time * 0.5) * 5) % width;
                let y = height * 0.9 + cos(i) * 10;
                point(x, y);
            }
            break;
    }
    pop();
}

// Funciones de control
function toggleAudio() {
    audioEnabled = !audioEnabled;
    const button = document.getElementById('audio-toggle');
    
    if (audioEnabled) {
        button.textContent = '🔊 Audio ON';
        button.classList.remove('btn--outline');
        button.classList.add('btn--secondary');
        updateDrawingStatus(audioReady ? 'Audio activado' : 'Audio activado (necesita inicialización)');
    } else {
        button.textContent = '🔇 Audio OFF';
        button.classList.remove('btn--secondary');
        button.classList.add('btn--outline');
        updateDrawingStatus('Audio desactivado');
        
        // Detener cualquier nota que esté sonando
        if (currentSynth && audioReady) {
            try {
                currentSynth.triggerRelease();
            } catch (error) {
                console.error('Error al detener audio:', error);
            }
        }
    }
}

function clearCanvas() {
    background(20, 25, 35);
    particles = [];
    updateDrawingStatus(audioReady ? 'Canvas limpiado - Listo para dibujar' : 'Canvas limpiado');
}

function updateDrawingStatus(status) {
    document.getElementById('drawing-status').textContent = status;
}

// Inicialización cuando se carga la página
window.addEventListener('load', () => {
    updateTechniqueDisplay();
    updateCanvasStyle();
    
    // Mensaje de bienvenida
    setTimeout(() => {
        updateDrawingStatus('Haz clic en "Iniciar Audio" para comenzar');
    }, 1000);
    
    console.log('Aplicación cargada - Esperando interacción del usuario para inicializar audio');
});

// Manejar errores de audio
window.addEventListener('error', (e) => {
    console.error('Error en la aplicación:', e.error);
    if (e.error.message.includes('AudioContext') || e.error.message.includes('Tone')) {
        audioEnabled = false;
        audioReady = false;
        updateDrawingStatus('Error de audio - Intenta recargar la página');
        showReinitButton(true);
    }
});

// Prevenir comportamiento por defecto en el canvas
document.addEventListener('DOMContentLoaded', () => {
    const canvasContainer = document.getElementById('p5-canvas');
    if (canvasContainer) {
        canvasContainer.addEventListener('touchstart', (e) => e.preventDefault());
        canvasContainer.addEventListener('touchmove', (e) => e.preventDefault());
        canvasContainer.addEventListener('touchend', (e) => e.preventDefault());
    }
    
    console.log('DOM cargado - Sistema listo');
});

// Verificar periódicamente el estado del contexto de audio
setInterval(() => {
    if (audioInitialized && Tone.context.state !== 'running') {
        console.warn('Contexto de audio suspendido, intentando reanudar...');
        audioReady = false;
        showReinitButton(true);
        updateDrawingStatus('Audio suspendido - Haz clic en Reactivar Audio');
    }
}, 5000);