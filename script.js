// Game State
const gameState = {
    isPlaying: false,
    score: 0,
    timeRemaining: 60,
    difficulty: 'easy',
    enemies: [],
    spawnInterval: null,
    gameTimer: null,
    mouseX: window.innerWidth / 2,
    mouseY: window.innerHeight / 2
};

// Difficulty Settings
const difficultySettings = {
    easy: {
        spawnRate: 2000,      // Spawn every 2 seconds
        enemySpeed: 1,
        enemyLifetime: 5000,  // 5 seconds
        aimAssistStrength: 0.3 // 30% pull
    },
    medium: {
        spawnRate: 1500,      // Spawn every 1.5 seconds
        enemySpeed: 1.5,
        enemyLifetime: 4000,  // 4 seconds
        aimAssistStrength: 0.2 // 20% pull
    },
    hard: {
        spawnRate: 1000,      // Spawn every 1 second
        enemySpeed: 2,
        enemyLifetime: 3000,  // 3 seconds
        aimAssistStrength: 0.1 // 10% pull
    }
};

// DOM Elements
const crosshair = document.getElementById('crosshair');
const gun = document.getElementById('gun');
const muzzleFlash = document.getElementById('muzzleFlash');
const scoreDisplay = document.getElementById('score');
const timerDisplay = document.getElementById('timer');
const menuScreen = document.getElementById('menuScreen');
const startBtn = document.getElementById('startBtn');
const enemyContainer = document.getElementById('enemyContainer');
const difficultyButtons = document.querySelectorAll('.difficulty-btn');

// Initialize Event Listeners
function initEventListeners() {
    // Mouse movement for crosshair
    document.addEventListener('mousemove', handleMouseMove);
    
    // Shooting
    document.addEventListener('click', handleShoot);
    
    // Start button
    startBtn.addEventListener('click', startGame);
    
    // Difficulty selection
    difficultyButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            difficultyButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameState.difficulty = btn.dataset.difficulty;
        });
    });
    
    // Prevent context menu on right click
    document.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Handle Mouse Movement
function handleMouseMove(e) {
    gameState.mouseX = e.clientX;
    gameState.mouseY = e.clientY;
    
    // Apply aim assist if near target
    const aimAssist = calculateAimAssist(e.clientX, e.clientY);
    
    // Move crosshair
    const crosshairX = e.clientX + aimAssist.x;
    const crosshairY = e.clientY + aimAssist.y;
    
    crosshair.style.left = crosshairX + 'px';
    crosshair.style.top = crosshairY + 'px';
}

// Calculate Aim Assist (pulls crosshair toward nearest enemy)
function calculateAimAssist(mouseX, mouseY) {
    if (!gameState.isPlaying || gameState.enemies.length === 0) {
        return { x: 0, y: 0 };
    }
    
    const settings = difficultySettings[gameState.difficulty];
    const assistStrength = settings.aimAssistStrength;
    const maxDistance = 150; // Pixels
    
    let nearestEnemy = null;
    let minDistance = Infinity;
    
    // Find nearest enemy
    gameState.enemies.forEach(enemy => {
        const enemyRect = enemy.element.getBoundingClientRect();
        const enemyX = enemyRect.left + enemyRect.width / 2;
        const enemyY = enemyRect.top + enemyRect.height / 2;
        
        const distance = Math.sqrt(
            Math.pow(mouseX - enemyX, 2) + Math.pow(mouseY - enemyY, 2)
        );
        
        if (distance < minDistance && distance < maxDistance) {
            minDistance = distance;
            nearestEnemy = {
                x: enemyX,
                y: enemyY,
                distance: distance
            };
        }
    });
    
    if (!nearestEnemy) {
        return { x: 0, y: 0 };
    }
    
    // Calculate pull direction
    const pullX = (nearestEnemy.x - mouseX) * assistStrength;
    const pullY = (nearestEnemy.y - mouseY) * assistStrength;
    
    return { x: pullX, y: pullY };
}

// Handle Shooting
function handleShoot(e) {
    if (!gameState.isPlaying) return;
    
    // Play gunshot sound
    playGunshotSound();
    
    // Show muzzle flash
    showMuzzleFlash();
    
    // Gun recoil animation
    gun.classList.add('recoil');
    setTimeout(() => {
        gun.classList.remove('recoil');
    }, 200);
    
    // Check for hits
    checkHit(e.clientX, e.clientY);
}

// Show Muzzle Flash
function showMuzzleFlash() {
    muzzleFlash.classList.add('active');
    
    // Position muzzle flash at gun barrel
    const gunRect = gun.getBoundingClientRect();
    const flashX = gunRect.right - 50;
    const flashY = gunRect.top + gunRect.height / 2;
    
    muzzleFlash.style.left = flashX + 'px';
    muzzleFlash.style.top = flashY + 'px';
    
    setTimeout(() => {
        muzzleFlash.classList.remove('active');
    }, 100);
}

// Check if Shot Hit Enemy
function checkHit(shootX, shootY) {
    const hitRadius = 50; // Hit detection radius
    
    gameState.enemies.forEach((enemy, index) => {
        const enemyRect = enemy.element.getBoundingClientRect();
        const enemyX = enemyRect.left + enemyRect.width / 2;
        const enemyY = enemyRect.top + enemyRect.height / 2;
        
        const distance = Math.sqrt(
            Math.pow(shootX - enemyX, 2) + Math.pow(shootY - enemyY, 2)
        );
        
        if (distance < hitRadius) {
            // Hit!
            hitEnemy(enemy, index);
        }
    });
}

// Hit Enemy
function hitEnemy(enemy, index) {
    // Play hit sound
    playHitSound();
    
    // Add hit animation
    enemy.element.classList.add('hit');
    
    // Increase score
    gameState.score += 10;
    updateScore();
    
    // Remove enemy after animation
    setTimeout(() => {
        if (enemy.element.parentNode) {
            enemy.element.parentNode.removeChild(enemy.element);
        }
        gameState.enemies.splice(index, 1);
    }, 300);
}

// Spawn Enemy
function spawnEnemy() {
    if (!gameState.isPlaying) return;
    
    const settings = difficultySettings[gameState.difficulty];
    
    // Create enemy element
    const enemy = document.createElement('div');
    enemy.className = 'enemy spawning';
    
    // Random position on the back wall (visible area)
    const minX = window.innerWidth * 0.2;
    const maxX = window.innerWidth * 0.8;
    const minY = window.innerHeight * 0.15;
    const maxY = window.innerHeight * 0.6;
    
    const x = Math.random() * (maxX - minX) + minX;
    const y = Math.random() * (maxY - minY) + minY;
    
    enemy.style.left = x + 'px';
    enemy.style.top = y + 'px';
    
    enemyContainer.appendChild(enemy);
    
    // Store enemy data
    const enemyData = {
        element: enemy,
        x: x,
        y: y,
        spawned: Date.now()
    };
    
    gameState.enemies.push(enemyData);
    
    // Remove spawning class after animation
    setTimeout(() => {
        enemy.classList.remove('spawning');
    }, 500);
    
    // Auto-remove enemy after lifetime
    setTimeout(() => {
        if (enemy.parentNode && gameState.enemies.includes(enemyData)) {
            enemy.classList.add('hit');
            const index = gameState.enemies.indexOf(enemyData);
            setTimeout(() => {
                if (enemy.parentNode) {
                    enemy.parentNode.removeChild(enemy);
                }
                gameState.enemies.splice(index, 1);
            }, 300);
        }
    }, settings.enemyLifetime);
}

// Start Spawning Enemies
function startSpawning() {
    const settings = difficultySettings[gameState.difficulty];
    
    // Spawn initial enemy
    spawnEnemy();
    
    // Continue spawning
    gameState.spawnInterval = setInterval(() => {
        spawnEnemy();
    }, settings.spawnRate);
}

// Stop Spawning
function stopSpawning() {
    if (gameState.spawnInterval) {
        clearInterval(gameState.spawnInterval);
        gameState.spawnInterval = null;
    }
}

// Update Score Display
function updateScore() {
    scoreDisplay.textContent = gameState.score;
}

// Update Timer Display
function updateTimer() {
    timerDisplay.textContent = Math.max(0, gameState.timeRemaining);
}

// Game Timer
function startGameTimer() {
    gameState.gameTimer = setInterval(() => {
        gameState.timeRemaining--;
        updateTimer();
        
        if (gameState.timeRemaining <= 0) {
            endGame();
        }
    }, 1000);
}

// Stop Game Timer
function stopGameTimer() {
    if (gameState.gameTimer) {
        clearInterval(gameState.gameTimer);
        gameState.gameTimer = null;
    }
}

// Start Game
function startGame() {
    // Reset game state
    gameState.isPlaying = true;
    gameState.score = 0;
    gameState.timeRemaining = 60;
    gameState.enemies = [];
    
    // Clear enemies
    enemyContainer.innerHTML = '';
    
    // Hide menu
    menuScreen.classList.add('hidden');
    
    // Update displays
    updateScore();
    updateTimer();
    
    // Start game mechanics
    startSpawning();
    startGameTimer();
}

// End Game
function endGame() {
    gameState.isPlaying = false;
    
    // Stop timers
    stopSpawning();
    stopGameTimer();
    
    // Remove all enemies
    enemyContainer.innerHTML = '';
    gameState.enemies = [];
    
    // Show menu with final score
    menuScreen.classList.remove('hidden');
    startBtn.textContent = `RESTART GAME (Score: ${gameState.score})`;
}

// Sound Effects using Web Audio API
function createGunshotSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function createHitSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.15);
    
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
}

function playGunshotSound() {
    try {
        createGunshotSound();
    } catch (error) {
        console.log('Sound playback failed:', error);
    }
}

function playHitSound() {
    try {
        createHitSound();
    } catch (error) {
        console.log('Sound playback failed:', error);
    }
}

// Initialize Game
function init() {
    initEventListeners();
    updateScore();
    updateTimer();
    
    // Initialize crosshair position
    crosshair.style.left = window.innerWidth / 2 + 'px';
    crosshair.style.top = window.innerHeight / 2 + 'px';
}

// Start when page loads
window.addEventListener('load', init);

// Handle window resize
window.addEventListener('resize', () => {
    if (!gameState.isPlaying) {
        crosshair.style.left = window.innerWidth / 2 + 'px';
        crosshair.style.top = window.innerHeight / 2 + 'px';
    }
});

