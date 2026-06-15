// Controles
const wobSlider = document.getElementById('wob');
const rpmSlider = document.getElementById('rpm');
const rockSelect = document.getElementById('rock-type');
const flowSlider = document.getElementById('flow-rate');
const mudInput = document.getElementById('mud-density');
const btnPause = document.getElementById('btn-pause');
const btnChangeBit = document.getElementById('btn-change-bit');

// Pantallas
const wobVal = document.getElementById('wob-val');
const rpmVal = document.getElementById('rpm-val');
const flowVal = document.getElementById('flow-val');
const ropDisplay = document.getElementById('rop-display');
const depthDisplay = document.getElementById('depth-display');
const pumpPressureDisplay = document.getElementById('pump-pressure-display');
const statusDisplay = document.getElementById('status-display');
const bitLifeBar = document.getElementById('bit-life-bar');
const bitLifeText = document.getElementById('bit-life-text');

// Variables Operacionales Globales
let totalDepth = 0.0; 
let currentRop = 0.0;
let isPerforating = true;
let bitLife = 100.0; 

function updateSimulation() {
    const WOB = parseFloat(wobSlider.value);
    const RPM = parseFloat(rpmSlider.value);
    const rockFactor = parseFloat(rockSelect.value);
    const flowRate = parseFloat(flowSlider.value);
    const mudDensity = parseFloat(mudInput.value);

    wobVal.textContent = WOB;
    rpmVal.textContent = RPM;
    flowVal.textContent = flowRate;

    
    if (!isPerforating) {
        currentRop = 0;
        ropDisplay.textContent = "0.0 ft/hr";
        pumpPressureDisplay.textContent = "0 PSI";
        return;
    }

    // Pérdida de Presión de las Bombas 
    let pumpPressure = Math.round((Math.pow(flowRate, 1.85) * mudDensity * 0.0000057));
    if (pumpPressure > 5000) pumpPressure = 5000;

    // Cálculo de ROP 
    const bitEfficiency = bitLife / 100;
    let rop = (WOB * RPM * 0.025) * rockFactor * bitEfficiency;
    
    // Limpieza Hidráulica
    const cleaningEfficiency = flowRate < 300 ? 0.4 : (flowRate > 700 ? 0.85 : 1.0);
    rop = rop * cleaningEfficiency;

    // Lógica de Diagnósticos y Alertas
    let statusText = "Operación Estable";
    let statusClass = "status-ok";

    if (pumpPressure >= 4200) {
        statusText = "🚨 CRÍTICO: Exceso de Presión en Bombas (Riesgo de Reventón/Washout)";
        statusClass = "status-danger";
        rop = rop * 0.5; 
    } else if (WOB > 42 && RPM > 140) {
        rop = rop * 0.15; 
        statusText = "⚠️ CRÍTICO: Vibración Severa (Stick-Slip)";
        statusClass = "status-danger";
    } else if (pumpPressure > 3500) {
        statusText = "⚠️ Alerta: Presión de Circulación Alta";
        statusClass = "status-warn";
    } else if (bitLife < 25) {
        statusText = "⚠️ Alerta: Broca Críticamente Desgastada";
        statusClass = "status-warn";
    } else if (flowRate < 250) {
        statusText = "⚠️ Advertencia: Limpieza de Pozo Deficiente";
        statusClass = "status-warn";
    }

    currentRop = rop;

    ropDisplay.textContent = `${rop.toFixed(1)} ft/hr`;
    pumpPressureDisplay.textContent = `${pumpPressure} PSI`;
    statusDisplay.textContent = statusText;
    statusDisplay.className = statusClass;
}

// Reloj de Simulación 
setInterval(() => {
    if (isPerforating && currentRop > 0 && bitLife > 0) {
        // Avance de profundidad
        const depthPerSecond = currentRop / 3600;
        totalDepth += depthPerSecond;
        depthDisplay.textContent = `${totalDepth.toFixed(2)} ft`;

        // Desgaste de broca
        const WOB = parseFloat(wobSlider.value);
        const RPM = parseFloat(rpmSlider.value);
        const rockFactor = parseFloat(rockSelect.value);
        const abrasiveness = 1.5 - rockFactor; 
        const wearRate = (WOB * RPM * 0.00002) * abrasiveness;
        
        bitLife = Math.max(0, bitLife - wearRate);

        bitLifeBar.style.width = `${bitLife}%`;
        bitLifeText.textContent = `${bitLife.toFixed(1)}%`;

        if (bitLife < 25) {
            bitLifeBar.style.backgroundColor = "#ef4444";
        } else if (bitLife < 60) {
            bitLifeBar.style.backgroundColor = "#facc15";
        } else {
            bitLifeBar.style.backgroundColor = "#00ff66";
        }

        if (bitLife === 0) updateSimulation();
    }
}, 1000);

// Control de Botón Pausar / Reanudar
btnPause.addEventListener('click', () => {
    if (bitLife <= 0) return; 
    isPerforating = !isPerforating;
    btnPause.textContent = isPerforating ? "Pausar Perforación" : "Reanudar Perforación";
    updateSimulation();
});

// Lógica de cambio de broca
btnChangeBit.addEventListener('click', () => {
    if (bitLife === 100) {
        alert("La broca actual está completamente nueva. No requiere cambio.");
        return;
    }

    isPerforating = false;
    btnPause.textContent = "Reanudar Perforación";
    btnChangeBit.disabled = true;
    btnChangeBit.textContent = "⏳ Maniobra Activa...";
    statusDisplay.textContent = "⚙️ Realizando Trip Out/In mecánico de la sarta";
    statusDisplay.className = "status-warn";
    currentRop = 0;
    ropDisplay.textContent = "0.0 ft/hr";
    pumpPressureDisplay.textContent = "0 PSI"; 

    setTimeout(() => {
        bitLife = 100.0;
        bitLifeBar.style.width = "100%";
        bitLifeBar.style.backgroundColor = "#00ff66";
        bitLifeText.textContent = "100% (Nueva)";
        
        btnChangeBit.disabled = false;
        btnChangeBit.textContent = "🔧 Cambiar Broca (Trip Out/In)";
        
        isPerforating = true;
        btnPause.textContent = "Pausar Perforación";
        
        updateSimulation();
        alert("¡Maniobra finalizada! Se ha acoplado una broca nueva en el fondo del pozo.");
    }, 3000); 
});

// Eventos de control de inputs
wobSlider.addEventListener('input', updateSimulation);
rpmSlider.addEventListener('input', updateSimulation);
flowSlider.addEventListener('input', updateSimulation);
mudInput.addEventListener('input', updateSimulation);
rockSelect.addEventListener('change', updateSimulation);

// Inicializar simulador
updateSimulation();
