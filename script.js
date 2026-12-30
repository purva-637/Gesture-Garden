
import {
    FilesetResolver,
    HandLandmarker
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";

/* =========================================
   GESTURE GARDEN
   ========================================= */

// HTML elements
const canvas = document.getElementById("gardenCanvas");
const ctx = canvas.getContext("2d");
const garden = document.getElementById("gardenContainer");

const flowerCount = document.getElementById("flowerCount");
const seedCount = document.getElementById("seedCount");
const toast = document.getElementById("toast");
const welcomeMessage = document.getElementById("welcomeMessage");
const gardenStatus = document.getElementById("gardenStatus");
const cameraStatus = document.getElementById("cameraStatus");

// Garden state
let flowers = [];
let fireflies = [];
let particles = [];
let raindrops = [];

let windStrength = 0;
let rainActive = false;
let seeds = 0;
let flowerTotal = 0;
let currentTheme = "enchanted";

let width = 0;
let height = 0;
let animationTime = 0;

// Themes
const themes = {
    enchanted: {
        background: "#17182e",
        flowerColors: ["#e9a8ff", "#c4a1ff", "#ffb4df", "#a8c7ff"],
        glow: "#c69aff"
    },
    sunset: {
        background: "#382139",
        flowerColors: ["#ffad91", "#ffd18c", "#ff8fae", "#ffc0a8"],
        glow: "#ffad91"
    },
    dream: {
        background: "#17263b",
        flowerColors: ["#8de5ff", "#c6b5ff", "#f5b7ff", "#a4f2df"],
        glow: "#8de5ff"
    }
};

// Random helper
function random(min, max) {
    return Math.random() * (max - min) + min;
}

// Notifications
let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// Statistics
function updateStats() {
    flowerCount.textContent = flowers.length;
    seedCount.textContent = seeds;
}

// Canvas resizing
function resizeCanvas() {
    const rect = garden.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

// Create flower
function createFlower(x, y) {
    const colors = themes[currentTheme].flowerColors;

    flowers.push({
        x,
        y,
        size: random(12, 23),
        color: colors[Math.floor(random(0, colors.length))],
        petals: Math.floor(random(5, 9)),
        rotation: random(0, Math.PI * 2),
        growth: 0,
        sway: random(0, Math.PI * 2),
        swaySpeed: random(0.7, 1.5)
    });

    flowerTotal++;
    updateStats();
}

// Create fireflies
function createFireflies() {
    fireflies = [];

    for (let i = 0; i < 45; i++) {
        fireflies.push({
            x: random(0, width),
            y: random(0, height * 0.85),
            size: random(1, 3),
            speed: random(0.2, 0.8),
            phase: random(0, Math.PI * 2)
        });
    }
}

// Magical particles
function createParticles(x, y, amount = 15) {
    for (let i = 0; i < amount; i++) {
        particles.push({
            x,
            y,
            vx: random(-1.8, 1.8),
            vy: random(-2.5, -0.4),
            size: random(1.5, 4),
            life: 1,
            color: themes[currentTheme].glow
        });
    }
}

// Draw stars
function drawStars() {
    for (let i = 0; i < 75; i++) {
        const x = (i * 137.5) % width;
        const y = (i * 83.7) % (height * 0.7);
        const glow = 0.3 + Math.sin(animationTime * 0.0015 + i) * 0.3;

        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${glow})`;
        ctx.fill();
    }
}

// Draw fireflies
function drawFireflies() {
    fireflies.forEach(fly => {
        fly.phase += 0.025;
        fly.y += Math.sin(fly.phase) * 0.15;
        fly.x += Math.cos(fly.phase) * 0.18;

        if (fly.x > width) fly.x = 0;
        if (fly.x < 0) fly.x = width;

        const opacity = 0.4 + Math.sin(fly.phase) * 0.4;

        ctx.save();
        ctx.shadowBlur = 18;
        ctx.shadowColor = themes[currentTheme].glow;

        ctx.beginPath();
        ctx.arc(fly.x, fly.y, fly.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224,190,255,${opacity})`;
        ctx.fill();

        ctx.restore();
    });
}

// Draw ground
function drawGround() {
    const groundY = height * 0.87;

    ctx.beginPath();
    ctx.moveTo(0, groundY);

    ctx.bezierCurveTo(
        width * 0.3, groundY - 45,
        width * 0.7, groundY + 35,
        width, groundY - 15
    );

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, groundY, 0, height);

    gradient.addColorStop(0, "#234c3b");
    gradient.addColorStop(1, "#102b27");

    ctx.fillStyle = gradient;
    ctx.fill();
}

// Draw flower
function drawFlower(flower) {
    if (flower.growth < 1) {
        flower.growth += 0.018;
    }

    const growth = Math.min(flower.growth, 1);

    const sway = Math.sin(
        animationTime * 0.001 * flower.swaySpeed + flower.sway
    ) * windStrength * 0.35;

    const stemHeight = flower.size * 3.8 * growth;
    const flowerX = flower.x + sway * 5;
    const flowerY = flower.y - stemHeight;

    ctx.save();

    // Stem
    ctx.beginPath();
    ctx.moveTo(flower.x, flower.y);

    ctx.quadraticCurveTo(
        flower.x + sway * 3,
        flower.y - stemHeight * 0.5,
        flowerX,
        flowerY
    );

    ctx.strokeStyle = "#70c58a";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Leaves
    if (growth > 0.5) {
        ctx.fillStyle = "#63b879";

        ctx.beginPath();
        ctx.ellipse(
            flower.x - 7,
            flower.y - stemHeight * 0.45,
            9, 4, -0.5 + sway * 0.1,
            0, Math.PI * 2
        );
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(
            flower.x + 7,
            flower.y - stemHeight * 0.65,
            9, 4, 0.5 + sway * 0.1,
            0, Math.PI * 2
        );
        ctx.fill();
    }

    // Petals
    ctx.translate(flowerX, flowerY);
    ctx.rotate(sway * 0.04);
    ctx.scale(growth, growth);

    ctx.shadowBlur = 16;
    ctx.shadowColor = flower.color;

    for (let i = 0; i < flower.petals; i++) {
        const angle = (Math.PI * 2 / flower.petals) * i;

        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();

        ctx.ellipse(
            0,
            -flower.size * 0.65,
            flower.size * 0.38,
            flower.size * 0.72,
            0,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = flower.color;
        ctx.fill();
        ctx.restore();
    }

    // Center
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ffe7a3";

    ctx.beginPath();
    ctx.arc(0, 0, flower.size * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe7a3";
    ctx.fill();

    ctx.restore();
}

// Draw particles
function drawParticles() {
    particles.forEach(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 0.012;
        particle.vy += 0.025;

        ctx.save();
        ctx.globalAlpha = Math.max(0, particle.life);
        ctx.shadowBlur = 12;
        ctx.shadowColor = particle.color;
        ctx.fillStyle = particle.color;

        ctx.beginPath();
        ctx.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.restore();
    });

    particles = particles.filter(p => p.life > 0);
}

// Create rain
function createRain() {
    if (!rainActive) return;

    if (raindrops.length < 150) {
        raindrops.push({
            x: random(0, width),
            y: random(-height, 0),
            speed: random(5, 10),
            length: random(8, 17)
        });
    }
}

// Draw rain
function drawRain() {
    if (!rainActive) return;

    createRain();

    ctx.save();
    ctx.strokeStyle = "rgba(160,205,255,0.5)";
    ctx.lineWidth = 1;

    raindrops.forEach(drop => {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);

        ctx.lineTo(
            drop.x - 2,
            drop.y + drop.length
        );

        ctx.stroke();
        drop.y += drop.speed;

        if (drop.y > height) {
            drop.y = random(-100, -10);
            drop.x = random(0, width);
        }
    });

    ctx.restore();
}

// Main animation
function animate(timestamp) {
    animationTime = timestamp;

    ctx.clearRect(0, 0, width, height);

    drawStars();
    drawFireflies();
    drawGround();

    flowers.forEach(drawFlower);

    drawParticles();
    drawRain();

    windStrength *= 0.985;

    requestAnimationFrame(animate);
}

// Plant flower
function plantFlower(x, y) {
    const groundY = height * 0.87;

    const plantY = Math.min(
        Math.max(y, groundY - 20),
        height - 10
    );

    createFlower(
        Math.max(15, Math.min(x, width - 15)),
        plantY
    );

    createParticles(x, plantY - 30, 18);

    seeds = Math.max(0, seeds - 1);

    updateStats();

    showToast("A new flower is growing! 🌱");
}

// Bloom flowers
function bloomAllFlowers() {
    flowers.forEach(flower => {
        flower.growth = 0.1;
        createParticles(flower.x, flower.y - 60, 8);
    });

    showToast("Your flowers are blooming! 🌸");
}

// Toggle rain
function toggleRain() {
    rainActive = !rainActive;

    if (!rainActive) {
        raindrops = [];
    }

    showToast(
        rainActive
            ? "Two hands summoned magical rain! 🌧️"
            : "The rain has stopped! ☀️"
    );
}

// Initial garden
function initializeGarden() {
    resizeCanvas();
    createFireflies();

    for (let i = 0; i < 9; i++) {
        createFlower(
            random(40, width - 40),
            random(height * 0.78, height * 0.94)
        );

        flowers[i].growth = 1;
    }

    updateStats();
    requestAnimationFrame(animate);
}

// PLANT BUTTON
document.getElementById("plantButton").addEventListener("click", () => {
    seeds++;

    plantFlower(
        random(40, width - 40),
        height * 0.86
    );
});

// BLOOM BUTTON
document.getElementById("bloomButton").addEventListener("click", bloomAllFlowers);

// RAIN BUTTON
document.getElementById("rainButton").addEventListener("click", toggleRain);

// WIND BUTTON
document.getElementById("windButton").addEventListener("click", () => {
    windStrength = 12;

    flowers.forEach(flower => {
        createParticles(flower.x, flower.y - 40, 3);
    });

    showToast("A magical breeze is blowing! 🍃");
});

// RESET BUTTON
document.getElementById("resetButton").addEventListener("click", () => {
    flowers = [];
    particles = [];
    raindrops = [];

    seeds = 0;
    flowerTotal = 0;
    rainActive = false;
    windStrength = 0;

    for (let i = 0; i < 9; i++) {
        createFlower(
            random(40, width - 40),
            random(height * 0.78, height * 0.94)
        );

        flowers[i].growth = 1;
    }

    updateStats();
    showToast("Your garden has been refreshed! 🌸");
});

// THEMES
document.querySelectorAll(".theme-button").forEach(button => {
    button.addEventListener("click", () => {
        currentTheme = button.dataset.theme;

        document.querySelectorAll(".theme-button").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        flowers.forEach(flower => {
            const colors = themes[currentTheme].flowerColors;
            flower.color = colors[
                Math.floor(random(0, colors.length))
            ];
        });

        showToast("Your garden has entered a new world! ✨");
    });
});

// CLICK GARDEN TO PLANT
canvas.addEventListener("click", event => {
    const rect = canvas.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (y < height * 0.65) {
        createParticles(x, y, 20);
        showToast("A little magic appeared! ✨");
        return;
    }

    plantFlower(x, y);
});

// EXPLORE BUTTON
document.getElementById("exploreButton").addEventListener("click", () => {
    welcomeMessage.style.display = "none";
    gardenStatus.textContent = "Garden is blooming";
    showToast("Welcome to your magical garden! 🌸");
});

// =====================================

// =====================================
// MEDIAPIPE SETUP
// =====================================

let handLandmarker = null;
let cameraStream = null;
let handTrackingActive = false;
let lastVideoTime = -1;

// Gesture states
let thumbsUpWasDetected = false;
let indexWasDetected = false;
let peaceWasDetected = false;
let twoPalmsWereDetected = false;
let fistWasDetected = false;

let lastHandPosition = null;
let lastWindTime = 0;
let lastPlantTime = 0;

// Load AI model
async function initializeHandTracking() {
    try {
        cameraStatus.textContent = "Loading AI model...";

        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
        );

        handLandmarker = await HandLandmarker.createFromOptions(
            vision,
            {
                baseOptions: {
                    modelAssetPath:
                        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
                },

                runningMode: "VIDEO",
                numHands: 2,
                minHandDetectionConfidence: 0.55,
                minHandPresenceConfidence: 0.55,
                minTrackingConfidence: 0.55
            }
        );

        cameraStatus.textContent = "AI model ready";
        return true;

    } catch (error) {
        console.error("Hand tracking setup failed:", error);
        cameraStatus.textContent = "AI model failed to load";
        showToast("Could not load the hand tracking model.");
        return false;
    }
}

// Start webcam
async function startHandTracking() {
    try {
        if (handTrackingActive) return;

        cameraStatus.textContent = "Requesting camera permission...";

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: 640,
                height: 480,
                facingMode: "user"
            },
            audio: false
        });

        const video = document.getElementById("webcam");
        video.srcObject = cameraStream;

        await video.play();

        const modelReady = await initializeHandTracking();

        if (!modelReady) {
            stopHandTracking();
            return;
        }

        handTrackingActive = true;

        cameraStatus.textContent = "Camera connected • Show your hands";
        gardenStatus.textContent = "Hand tracking active";

        document.getElementById("cameraButton").innerHTML =
            "✋ Camera Active";

        showToast("Camera connected! Try your gestures.");

        detectHands();

    } catch (error) {
        console.error("Camera error:", error);

        cameraStatus.textContent = "Camera access failed";
        showToast("Please allow camera access in Chrome.");

        stopHandTracking();
    }
}

// =====================================
// GESTURE RECOGNITION
// =====================================

// Check if a finger is extended
function isFingerOpen(hand, tip, joint) {
    return hand[tip].y < hand[joint].y;
}

// Check if four fingers are folded
function areFourFingersFolded(hand) {
    return (
        !isFingerOpen(hand, 8, 6) &&
        !isFingerOpen(hand, 12, 10) &&
        !isFingerOpen(hand, 16, 14) &&
        !isFingerOpen(hand, 20, 18)
    );
}

// Open palm
function isOpenPalm(hand) {
    return (
        isFingerOpen(hand, 8, 6) &&
        isFingerOpen(hand, 12, 10) &&
        isFingerOpen(hand, 16, 14) &&
        isFingerOpen(hand, 20, 18)
    );
}

// Thumbs up

    
function isThumbsUp(hand) {
    const thumbTip = hand[4];
    const thumbIP = hand[3];
    const thumbMCP = hand[2];

    const indexFolded = hand[8].y > hand[6].y;
    const middleFolded = hand[12].y > hand[10].y;
    const ringFolded = hand[16].y > hand[14].y;
    const pinkyFolded = hand[20].y > hand[18].y;

    // Thumb must extend away from the palm
    const thumbDistance = Math.hypot(
        thumbTip.x - hand[0].x,
        thumbTip.y - hand[0].y
    );

    const thumbExtended =
        Math.hypot(
            thumbTip.x - thumbMCP.x,
            thumbTip.y - thumbMCP.y
        ) >
        Math.hypot(
            thumbIP.x - thumbMCP.x,
            thumbIP.y - thumbMCP.y
        ) * 1.25;

    return (
        thumbExtended &&
        thumbDistance > 0.18 &&
        indexFolded &&
        middleFolded &&
        ringFolded &&
        pinkyFolded
    );
}

// Index finger only
function isIndexPointing(hand) {
    return (
        isFingerOpen(hand, 8, 6) &&
        !isFingerOpen(hand, 12, 10) &&
        !isFingerOpen(hand, 16, 14) &&
        !isFingerOpen(hand, 20, 18)
    );
}

// Peace sign
function isPeaceSign(hand) {
    return (
        isFingerOpen(hand, 8, 6) &&
        isFingerOpen(hand, 12, 10) &&
        !isFingerOpen(hand, 16, 14) &&
        !isFingerOpen(hand, 20, 18)
    );
}

// Fist
function isFist(hand) {
    return areFourFingersFolded(hand);
}

// Reset gesture states
function resetGestureStates() {
    thumbsUpWasDetected = false;
    indexWasDetected = false;
    peaceWasDetected = false;
    twoPalmsWereDetected = false;
    fistWasDetected = false;
    lastHandPosition = null;
}

// Stop weather effects
function stopWeatherEffects() {
    rainActive = false;
    raindrops = [];
    windStrength = 0;

    showToast("Weather effects paused! ✊");
}

// =====================================
// MAIN HAND DETECTION
// =====================================

function detectHands() {
    if (!handTrackingActive || !handLandmarker) return;

    const video = document.getElementById("webcam");

    if (
        video.readyState >= 2 &&
        video.currentTime !== lastVideoTime
    ) {
        lastVideoTime = video.currentTime;

        const results = handLandmarker.detectForVideo(
            video,
            performance.now()
        );

        const hands = results.landmarks || [];
        const now = performance.now();

        // ---------------------------------
        // TWO OPEN PALMS = RAIN
        // ---------------------------------

        if (
            hands.length >= 2 &&
            isOpenPalm(hands[0]) &&
            isOpenPalm(hands[1])
        ) {
            cameraStatus.textContent = "TWO OPEN PALMS • RAIN 🌧️";

            if (!twoPalmsWereDetected) {
                toggleRain();
            }

            twoPalmsWereDetected = true;

            thumbsUpWasDetected = false;
            indexWasDetected = false;
            peaceWasDetected = false;
            fistWasDetected = false;
            lastHandPosition = null;
        }

        // ---------------------------------
        // ONE HAND GESTURES
        // ---------------------------------

        else if (hands.length === 1) {
            const hand = hands[0];

            // Reset two-hand state
            twoPalmsWereDetected = false;

            // FIST = PAUSE WEATHER
            if (isFist(hand)) {
                cameraStatus.textContent = "FIST DETECTED • PAUSED ✊";

                if (!fistWasDetected) {
                    stopWeatherEffects();
                }

                fistWasDetected = true;
                thumbsUpWasDetected = false;
                indexWasDetected = false;
                peaceWasDetected = false;
                lastHandPosition = null;
            }

            // THUMBS UP = BLOOM
            else if (isThumbsUp(hand)) {
                cameraStatus.textContent = "THUMBS UP • BLOOM 🌸";

                if (!thumbsUpWasDetected) {
                    bloomAllFlowers();
                }

                thumbsUpWasDetected = true;
                indexWasDetected = false;
                peaceWasDetected = false;
                fistWasDetected = false;
                lastHandPosition = null;
            }

            // INDEX FINGER = PLANT
            else if (isIndexPointing(hand)) {
                cameraStatus.textContent = "INDEX FINGER • PLANT 🌱";

                if (
                    !indexWasDetected &&
                    now - lastPlantTime > 700
                ) {
                    const x = (1 - hand[8].x) * width;
                    const y = hand[8].y * height;

                    plantFlower(x, y);
                    lastPlantTime = now;
                }

                indexWasDetected = true;
                thumbsUpWasDetected = false;
                peaceWasDetected = false;
                fistWasDetected = false;
                lastHandPosition = null;
            }

            // PEACE SIGN + MOVEMENT = WIND
            else if (isPeaceSign(hand)) {
                cameraStatus.textContent = "PEACE SIGN • SHOW MOVEMENT ✌️";

                const wrist = hand[0];

                if (lastHandPosition) {
                    const movement = Math.hypot(
                        wrist.x - lastHandPosition.x,
                        wrist.y - lastHandPosition.y
                    );

                    if (
                        movement > 0.008 &&
                        now - lastWindTime > 180
                    ) {
                        windStrength = 12;
                        lastWindTime = now;

                        cameraStatus.textContent =
                            "MAGICAL WIND DETECTED 🍃";

                        flowers.forEach(flower => {
                            createParticles(
                                flower.x,
                                flower.y - 40,
                                2
                            );
                        });
                    }
                }

                lastHandPosition = {
                    x: wrist.x,
                    y: wrist.y
                };

                peaceWasDetected = true;
                thumbsUpWasDetected = false;
                indexWasDetected = false;
                fistWasDetected = false;
            }

            // OTHER HAND POSITION
            else {
                cameraStatus.textContent = "Hand detected • Try a gesture";

                thumbsUpWasDetected = false;
                indexWasDetected = false;
                peaceWasDetected = false;
                fistWasDetected = false;
                lastHandPosition = null;
            }
        }

        // ---------------------------------
        // TWO HANDS, BUT NOT TWO OPEN PALMS
        // ---------------------------------

        else if (hands.length >= 2) {
            cameraStatus.textContent = "Two hands detected • Open both palms";

            twoPalmsWereDetected = false;
            thumbsUpWasDetected = false;
            indexWasDetected = false;
            peaceWasDetected = false;
            fistWasDetected = false;
            lastHandPosition = null;
        }

        // ---------------------------------
        // NO HANDS
        // ---------------------------------

        else {
            cameraStatus.textContent =
                "Camera connected • Show your hands";

            resetGestureStates();
        }
    }

    requestAnimationFrame(detectHands);
}

// =====================================
// STOP WEBCAM
// =====================================

function stopHandTracking() {
    handTrackingActive = false;

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    const video = document.getElementById("webcam");
    video.srcObject = null;

    resetGestureStates();

    cameraStatus.textContent = "Camera not connected";
    gardenStatus.textContent = "Your garden is alive";

    document.getElementById("cameraButton").innerHTML =
        "✋ Start Camera";

    showToast("Camera stopped.");
}

// CAMERA BUTTON
document.getElementById("cameraButton").addEventListener("click", () => {
    if (handTrackingActive) {
        stopHandTracking();
    } else {
        startHandTracking();
    }
});

// INITIALIZE
initializeGarden();

cameraStatus.textContent = "Camera not connected";
gardenStatus.textContent = "Your garden is alive";

showToast("Your magical garden is ready! 🌸");
