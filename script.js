// ==================== PENGATURAN PENERIMA PESAN DARI SINTA ====================
// Opsi 1 (Diam-diam langsung ke Email kamu via Formspree - Direkomendasikan):
// Daftar gratis di https://formspree.io -> buat form baru -> tempel endpoint-nya di bawah ini:
const FORMSPREE_ENDPOINT = ""; // Contoh: "https://formspree.io/f/xyzwabcd"

// Opsi 2 (Cadangan otomatis jika FORMSPREE_ENDPOINT dibiarkan kosong):
// Ganti dengan nomor WhatsApp kamu (format 628xxx tanpa + atau 0 di depan)
const SENDER_WHATSAPP_NUMBER = "6281234567890";

// ==================== GLOBAL STATE ====================
let currentSlide = 1;
const totalSlides = 13;
let audioCtx = null;
let isMusicPlaying = false;
let usingHtmlAudio = false;
let countdownTimer = null;

// Progress Mini Games (Wajib selesai untuk lanjut ke slide berikutnya)
const gameStatus = {
    1: false, // Slide 3: Tangkap 5 Hati Kecil
    2: false, // Slide 5: Tangkap 6 Kelopak Bunga
    3: false, // Slide 7: Urutkan Angka 1 - 6
    4: false, // Slide 8: Cocokkan 4 Pasang Kartu
    5: false, // Slide 9: Hapus Tirai Embun >= 55%
    6: false, // Slide 10: Mini Puzzle 4 Potongan (Tap to Arrange)
    7: false  // Slide 11: Isi Tangki Semangat 100%
};

const slideGameMap = {
    3: 1,
    5: 2,
    7: 3,
    8: 4,
    9: 5,
    10: 6,
    11: 7
};

// ==================== AUDIO ENGINE (ABOUT YOU - THE 1975 + FALLBACK) ====================
function ensureAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
}

function playSoftChime(freq = 587.33) {
    ensureAudioContext();
    if (!audioCtx) return;
    try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
    } catch (e) {}
}

function playCelebrationChord() {
    const notes = [293.66, 369.99, 440.00, 587.33]; // D major
    notes.forEach((n, idx) => {
        setTimeout(() => playSoftChime(n), idx * 90);
    });
}

// Fallback melodi halus bernuansa "About You - The 1975" (D Major) jika file mp3 lokal belum ada
const aboutYouFallbackNotes = [
    { f: 369.99, d: 0.9 }, { f: 440.00, d: 0.9 }, { f: 587.33, d: 1.4 }, { f: 493.88, d: 1.2 },
    { f: 440.00, d: 0.9 }, { f: 369.99, d: 1.4 }, { f: 329.63, d: 1.6 },
    { f: 369.99, d: 0.9 }, { f: 440.00, d: 0.9 }, { f: 587.33, d: 1.4 }, { f: 659.25, d: 1.2 },
    { f: 587.33, d: 1.6 }, { f: 440.00, d: 1.8 }
];
let fallbackIndex = 0;

function scheduleNextAboutYouNote() {
    if (!isMusicPlaying || usingHtmlAudio) return;
    ensureAudioContext();
    if (!audioCtx) return;

    const note = aboutYouFallbackNotes[fallbackIndex % aboutYouFallbackNotes.length];
    fallbackIndex++;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const oscSub = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    oscSub.type = 'triangle';
    osc.frequency.setValueAtTime(note.f, now);
    oscSub.frequency.setValueAtTime(note.f / 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.d + 0.45);

    osc.connect(gain);
    oscSub.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    oscSub.start(now);
    osc.stop(now + note.d + 0.5);
    oscSub.stop(now + note.d + 0.5);

    setTimeout(scheduleNextAboutYouNote, note.d * 1000);
}

function updateMusicUI(playing) {
    const label = document.getElementById('music-label');
    const eq = document.getElementById('eq-container');
    const hint = document.getElementById('countdown-music-hint');
    if (label) label.textContent = 'About Sinta - The 2005';
    if (eq) eq.classList.add('eq-playing');
    if (playing && hint) {
        hint.textContent = '🎵 Memutar: About Sinta - The 2005';
    }
}

function startSynthFallback() {
    ensureAudioContext();
    if (audioCtx && audioCtx.state === 'running' && !isMusicPlaying) {
        usingHtmlAudio = false;
        isMusicPlaying = true;
        updateMusicUI(true);
        scheduleNextAboutYouNote();
    }
}

function startMusicAutomatically() {
    const bgAudio = document.getElementById('bg-audio');

    if (bgAudio) {
        bgAudio.volume = 1.0;
        if (!bgAudio.paused && isMusicPlaying) return;

        const playPromise = bgAudio.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                usingHtmlAudio = true;
                isMusicPlaying = true;
                updateMusicUI(true);
            }).catch(() => {
                if (!isMusicPlaying) startSynthFallback();
            });
            return;
        }
    }
    if (!isMusicPlaying) startSynthFallback();
}

['pointerdown', 'touchstart', 'click', 'keydown'].forEach(evt => {
    document.addEventListener(evt, () => {
        startMusicAutomatically();
    }, { passive: true });
});

// ==================== TOMBOL TAP AWAL + 10-SECOND COUNTDOWN LAMBAT ====================
const countdownCaptions = {
    10: "Tarik napas dulu pelan-pelan ya, Sin...",
    9: "Aku nyiapin sesuatu yang sederhana nih buat kamu...",
    8: "Pastikan kamu lagi santai dan nyaman bacanya ya...",
    7: "Ngga usah buru-buru, pelan-pelan aja...",
    6: "Bentar lagi halamannya kebuka...",
    5: "Lima detik lagi nih, siap-siap ya...",
    4: "Semoga hadiah kecil ini bisa bikin kamu senyum hari ini...",
    3: "Tiga...",
    2: "Dua...",
    1: "Satu... ✨"
};

function beginExperience() {
    startMusicAutomatically();

    const gate = document.getElementById('intro-gate');
    const box = document.getElementById('intro-countdown-box');
    if (gate) gate.classList.add('hidden');
    if (box) box.classList.remove('hidden');

    startIntroCountdown();
}

function startIntroCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    let timeLeft = 10;
    const numEl = document.getElementById('countdown-number');
    const capEl = document.getElementById('countdown-caption');

    if (numEl) numEl.textContent = timeLeft;
    if (capEl) capEl.textContent = countdownCaptions[10];

    countdownTimer = setInterval(() => {
        if (!isMusicPlaying) startMusicAutomatically();
        timeLeft--;
        if (timeLeft > 0) {
            if (numEl) numEl.textContent = timeLeft;
            if (capEl && countdownCaptions[timeLeft]) {
                capEl.textContent = countdownCaptions[timeLeft];
            }
            if (!isMusicPlaying) {
                playSoftChime(440 + (10 - timeLeft) * 24);
            }
        } else {
            finishCountdown();
        }
    }, 2455);
}

function finishCountdown() {
    if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
    }
    startMusicAutomatically();

    const overlay = document.getElementById('countdown-overlay');
    if (overlay && !overlay.classList.contains('fade-out')) {
        overlay.classList.add('fade-out');
        fireConfettiBurst();
        playCelebrationChord();
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 950);
    }
}

// ==================== NAVIGATION & STRICT GAME LOCKING ====================
function initNavigationDots() {
    const container = document.getElementById('progress-dots');
    if (!container) return;
    container.innerHTML = '';
    for (let i = 1; i <= totalSlides; i++) {
        const dot = document.createElement('button');
        dot.className = 'w-2 h-2 rounded-full transition-all duration-300 bg-roseBlush hover:bg-rosePrimary/60';
        dot.setAttribute('aria-label', `Bab ${i}`);
        dot.onclick = () => goToSlide(i);
        dot.id = `nav-dot-${i}`;
        container.appendChild(dot);
    }
}

function isSlideLockedForward(slideNum) {
    const gameId = slideGameMap[slideNum];
    if (gameId && !gameStatus[gameId]) {
        return true;
    }
    return false;
}

function updateNavigationUI() {
    const numEl = document.getElementById('current-slide-num');
    const totalEl = document.getElementById('total-slide-num');
    if (numEl) numEl.textContent = currentSlide;
    if (totalEl) totalEl.textContent = totalSlides;

    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const btnNextText = document.getElementById('btn-next-text');

    if (btnPrev) btnPrev.disabled = currentSlide === 1;

    if (btnNext) {
        if (currentSlide === totalSlides) {
            btnNext.style.display = 'none';
        } else {
            btnNext.style.display = 'flex';
            const locked = isSlideLockedForward(currentSlide);
            if (locked) {
                btnNext.disabled = true;
                btnNext.classList.add('opacity-50', 'cursor-not-allowed');
                btnNext.classList.remove('hover:scale-105', 'active:scale-95');
                if (btnNextText) btnNextText.textContent = 'Mainin Dulu Ya 🔒';
            } else {
                btnNext.disabled = false;
                btnNext.classList.remove('opacity-50', 'cursor-not-allowed');
                btnNext.classList.add('hover:scale-105', 'active:scale-95');
                if (btnNextText) btnNextText.textContent = 'Lanjut';
            }
        }
    }

    for (let i = 1; i <= totalSlides; i++) {
        const dot = document.getElementById(`nav-dot-${i}`);
        if (!dot) continue;
        if (i === currentSlide) {
            dot.className = 'w-5 h-2 rounded-full transition-all duration-300 bg-rosePrimary';
        } else if (i < currentSlide) {
            dot.className = 'w-2 h-2 rounded-full transition-all duration-300 bg-rosePrimary/50';
        } else {
            dot.className = 'w-2 h-2 rounded-full transition-all duration-300 bg-roseBlush';
        }
    }
}

function showGameLockToast() {
    const panel = document.querySelector(`#slide-${currentSlide} .glass-panel`);
    if (panel) {
        panel.animate([
            { transform: 'translateX(0px)' },
            { transform: 'translateX(-8px)' },
            { transform: 'translateX(8px)' },
            { transform: 'translateX(-5px)' },
            { transform: 'translateX(5px)' },
            { transform: 'translateX(0px)' }
        ], { duration: 360, easing: 'ease-in-out' });
    }
    playSoftChime(310);
}

function goToSlide(targetSlide) {
    if (targetSlide < 1 || targetSlide > totalSlides || targetSlide === currentSlide) return;

    if (targetSlide > currentSlide) {
        for (let s = currentSlide; s < targetSlide; s++) {
            if (isSlideLockedForward(s)) {
                showGameLockToast();
                return;
            }
        }
    }

    const oldEl = document.getElementById(`slide-${currentSlide}`);
    const newEl = document.getElementById(`slide-${targetSlide}`);
    if (!oldEl || !newEl) return;

    const goingForward = targetSlide > currentSlide;
    oldEl.classList.remove('active');
    if (goingForward) oldEl.classList.add('exit-left');

    setTimeout(() => {
        oldEl.classList.remove('exit-left');
    }, 600);

    currentSlide = targetSlide;
    newEl.scrollTop = 0;
    newEl.classList.add('active');
    updateNavigationUI();
    playSoftChime(523.25 + (currentSlide % 5) * 45);

    if (currentSlide === 9) {
        setTimeout(initScratchCanvas, 120);
    }
    if (currentSlide === totalSlides) {
        fireConfettiBurst();
    }
}

function nextSlide() {
    if (isSlideLockedForward(currentSlide)) {
        showGameLockToast();
        return;
    }
    if (currentSlide < totalSlides) {
        goToSlide(currentSlide + 1);
    }
}

function prevSlide() {
    if (currentSlide > 1) {
        goToSlide(currentSlide - 1);
    }
}

// ==================== CONTENT INTERACTIONS ====================
let openedNotesCount = 0;
function toggleChapterNote(cardEl) {
    const body = cardEl.querySelector('.note-body');
    const icon = cardEl.querySelector('.note-icon');
    const isHidden = body.classList.contains('hidden');

    if (isHidden) {
        body.classList.remove('hidden');
        if (!cardEl.classList.contains('opened')) {
            cardEl.classList.add('opened');
            openedNotesCount++;
            const counterEl = document.getElementById('note-counter');
            if (counterEl) counterEl.textContent = `${openedNotesCount}/3 cerita terbuka`;
        }
        if (icon) icon.textContent = '✨';
        playSoftChime(659.25);
    } else {
        body.classList.add('hidden');
        if (icon) icon.textContent = '💌';
    }
}

function toggleFlipCard(cardEl) {
    cardEl.classList.toggle('flipped');
    playSoftChime(cardEl.classList.contains('flipped') ? 698.46 : 523.25);
}

let openedPrayersCount = 0;
function togglePrayerCard(cardEl) {
    const body = cardEl.querySelector('.prayer-body');
    const status = cardEl.querySelector('.prayer-status');
    const isHidden = body.classList.contains('hidden');

    if (isHidden) {
        body.classList.remove('hidden');
        if (!cardEl.classList.contains('opened')) {
            cardEl.classList.add('opened');
            openedPrayersCount++;
            const counterEl = document.getElementById('prayer-counter');
            if (counterEl) counterEl.textContent = `${openedPrayersCount}/4 doa terbuka`;
            if (openedPrayersCount === 4) {
                fireConfettiBurst();
                playCelebrationChord();
            }
        }
        if (status) status.textContent = 'Aamiin ✨';
        playSoftChime(659.25);
    } else {
        body.classList.add('hidden');
        if (status) status.textContent = 'Ketuk buat baca →';
    }
}

// ==================== 7 INTERACTIVE MINI GAMES ====================
function completeMiniGame(gameId, msgId) {
    if (gameStatus[gameId]) return;
    gameStatus[gameId] = true;
    playCelebrationChord();
    updateNavigationUI();

    const msgEl = document.getElementById(msgId);
    if (msgEl) {
        msgEl.classList.remove('hidden');
        msgEl.classList.add('animate-bounce');
        setTimeout(() => msgEl.classList.remove('animate-bounce'), 1200);
    }

    if (typeof confetti === 'function') {
        confetti({
            particleCount: 42,
            spread: 62,
            origin: { y: 0.7 },
            colors: ['#E15B88', '#FFB3C6', '#D4AF37', '#FFFFFF']
        });
    }
}

// GAME 1: Tangkap 5 Hati Kecil
let g1Score = 0;
function catchHeartGame() {
    if (gameStatus[1]) return;
    g1Score++;
    const scoreEl = document.getElementById('g1-score');
    if (scoreEl) scoreEl.textContent = `${g1Score} / 5`;
    playSoftChime(440 + g1Score * 60);

    const target = document.getElementById('g1-target');
    const arena = document.getElementById('g1-arena');
    if (target && arena) {
        const maxX = Math.max(20, arena.clientWidth - 70);
        const maxY = Math.max(20, arena.clientHeight - 70);
        const rx = Math.floor(Math.random() * maxX);
        const ry = Math.floor(Math.random() * maxY);
        target.style.transform = 'none';
        target.style.left = `${rx}px`;
        target.style.top = `${ry}px`;
    }

    if (g1Score >= 5) {
        if (target) target.textContent = '💖';
        completeMiniGame(1, 'g1-msg');
    }
}

// GAME 2: Tangkap 6 Kelopak Bunga
let g2Score = 0;
let g2Interval = null;
function startPetalGame() {
    if (gameStatus[2]) return;
    g2Score = 0;
    const scoreEl = document.getElementById('g2-score');
    const startBtn = document.getElementById('g2-start-btn');
    const arena = document.getElementById('g2-arena');
    if (scoreEl) scoreEl.textContent = '0 / 6';
    if (startBtn) startBtn.classList.add('hidden');
    if (!arena) return;

    if (g2Interval) clearInterval(g2Interval);
    const petals = ['🌸', '🌺', '🌷', '💮'];

    g2Interval = setInterval(() => {
        if (gameStatus[2]) {
            clearInterval(g2Interval);
            return;
        }
        const item = document.createElement('button');
        item.className = 'falling-item';
        item.textContent = petals[Math.floor(Math.random() * petals.length)];
        const leftPct = 8 + Math.random() * 78;
        item.style.left = `${leftPct}%`;
        const duration = 2.5 + Math.random() * 1.1;
        item.style.animationDuration = `${duration}s`;

        item.onpointerdown = (e) => {
            e.stopPropagation();
            if (item.dataset.caught) return;
            item.dataset.caught = 'true';
            g2Score++;
            if (scoreEl) scoreEl.textContent = `${g2Score} / 6`;
            playSoftChime(520 + g2Score * 45);
            item.textContent = '✨';
            item.style.transform = 'scale(1.4)';
            setTimeout(() => item.remove(), 200);

            if (g2Score >= 6) {
                clearInterval(g2Interval);
                completeMiniGame(2, 'g2-msg');
            }
        };

        arena.appendChild(item);
        setTimeout(() => {
            if (item.parentNode) item.remove();
        }, duration * 1000 + 100);
    }, 620);
}

// GAME 3: Urutkan Angka 1 - 6
let g3Expected = 1;
function tapNumberOrder(btn, num) {
    if (gameStatus[3]) return;
    const nextEl = document.getElementById('g3-next');
    const hintEl = document.getElementById('g3-hint');

    if (num === g3Expected) {
        btn.classList.remove('bg-white', 'text-inkDark', 'border-roseBlush');
        btn.classList.add('bg-rosePrimary', 'text-white', 'border-rosePrimary', 'scale-95');
        btn.disabled = true;
        playSoftChime(440 + num * 55);
        g3Expected++;
        if (hintEl) hintEl.textContent = '';

        if (g3Expected <= 6) {
            if (nextEl) nextEl.textContent = g3Expected;
        } else {
            if (nextEl) nextEl.textContent = 'Kelar!';
            completeMiniGame(3, 'g3-msg');
        }
    } else {
        btn.classList.add('bg-roseBlush');
        playSoftChime(280);
        if (hintEl) hintEl.textContent = `Eits, kelewatan tuh! Cari angka ${g3Expected} dulu ya~`;
        setTimeout(() => btn.classList.remove('bg-roseBlush'), 250);
    }
}

// GAME 4: Cocokkan 4 Pasang Kartu
const memSymbols = ['🌸', '🌸', '🎀', '🎀', '🍰', '🍰', '🧸', '🧸'];
let memFirstCard = null;
let memLockBoard = false;
let memMatchedPairs = 0;

function initMemoryGame() {
    const grid = document.getElementById('g4-grid');
    if (!grid) return;
    grid.innerHTML = '';
    memFirstCard = null;
    memLockBoard = false;
    memMatchedPairs = 0;

    const shuffled = [...memSymbols].sort(() => Math.random() - 0.5);
    shuffled.forEach((sym) => {
        const card = document.createElement('button');
        card.className = 'mem-card';
        card.dataset.symbol = sym;
        card.textContent = '?';
        card.onclick = () => flipMemoryCard(card);
        grid.appendChild(card);
    });
}

function flipMemoryCard(card) {
    if (gameStatus[4] || memLockBoard || card.classList.contains('revealed') || card.classList.contains('matched')) return;

    const hintEl = document.getElementById('g4-hint');
    card.classList.add('revealed');
    card.textContent = card.dataset.symbol;
    playSoftChime(587.33);

    if (!memFirstCard) {
        memFirstCard = card;
        if (hintEl) hintEl.textContent = 'Kira-kira kembarannya ngumpet di kartu mana ya?';
        return;
    }

    if (memFirstCard.dataset.symbol === card.dataset.symbol) {
        memFirstCard.classList.add('matched');
        card.classList.add('matched');
        memFirstCard = null;
        memMatchedPairs++;
        const pairEl = document.getElementById('g4-pairs');
        if (pairEl) pairEl.textContent = `${memMatchedPairs} / 4`;
        if (hintEl) hintEl.textContent = 'Ketemu satu pasang! Cari sisanya yuk~';
        playSoftChime(783.99);

        if (memMatchedPairs >= 4) {
            if (hintEl) hintEl.textContent = '';
            completeMiniGame(4, 'g4-msg');
        }
    } else {
        memLockBoard = true;
        if (hintEl) hintEl.textContent = 'Hehe, beda gambar nih! Coba buka kartu lain ya~';
        setTimeout(() => {
            if (memFirstCard) {
                memFirstCard.classList.remove('revealed');
                memFirstCard.textContent = '?';
            }
            card.classList.remove('revealed');
            card.textContent = '?';
            memFirstCard = null;
            memLockBoard = false;
        }, 650);
    }
}

// GAME 5: Hapus Tirai Embun >= 55%
let scratchInitialized = false;
function initScratchCanvas() {
    const canvas = document.getElementById('g5-canvas');
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (scratchInitialized && gameStatus[5]) return;
    scratchInitialized = true;

    canvas.width = rect.width;
    canvas.height = rect.height;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#F8BBD0');
    grad.addColorStop(0.5, '#F48FB1');
    grad.addColorStop(1, '#FCE4EC');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Gosok di sini pelan-pelan ya ✨', canvas.width / 2, canvas.height / 2);

    let isDrawing = false;
    let strokeCounter = 0;

    function scratchAt(clientX, clientY) {
        if (gameStatus[5]) return;
        const bounds = canvas.getBoundingClientRect();
        const x = clientX - bounds.left;
        const y = clientY - bounds.top;

        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(x, y, 26, 0, Math.PI * 2);
        ctx.fill();

        strokeCounter++;
        if (strokeCounter % 6 === 0) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let cleared = 0;
            const totalPixels = imgData.length / 4;
            for (let i = 3; i < imgData.length; i += 16) {
                if (imgData[i] < 128) cleared++;
            }
            const pct = Math.min(100, Math.round((cleared / (totalPixels / 4)) * 100));
            const pctEl = document.getElementById('g5-pct');
            if (pctEl) pctEl.textContent = `${pct}%`;

            if (pct >= 55) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                if (pctEl) pctEl.textContent = '100%';
                completeMiniGame(5, 'g5-msg');
            }
        }
    }

    canvas.onpointerdown = (e) => {
        isDrawing = true;
        scratchAt(e.clientX, e.clientY);
    };
    canvas.onpointermove = (e) => {
        if (isDrawing) scratchAt(e.clientX, e.clientY);
    };
    window.addEventListener('pointerup', () => {
        isDrawing = false;
    });
}

// GAME 6: Mini Puzzle 4 Potongan — Tap to Arrange
let puzzle4Order = [0, 1, 2, 3];
let puzzle4SelectedSlot = null;
let puzzle4ImageURL = '';

function createFourPiecePuzzleIllustration() {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 400;
    const ctx = c.getContext('2d');

    // Kuadran 0 (Kiri Atas): Nuansa Pink Pastel & Pita
    ctx.fillStyle = '#FFD6E5';
    ctx.fillRect(0, 0, 200, 200);

    // Kuadran 1 (Kanan Atas): Nuansa Putih Mutiara & Bintang
    ctx.fillStyle = '#FFF9FB';
    ctx.fillRect(200, 0, 200, 200);

    // Kuadran 2 (Kiri Bawah): Nuansa Peach Hangat & Daun Hijau
    ctx.fillStyle = '#FFE5D4';
    ctx.fillRect(0, 200, 200, 200);

    // Kuadran 3 (Kanan Bawah): Nuansa Pink Lembut & Bunga
    ctx.fillStyle = '#FFEAF2';
    ctx.fillRect(200, 200, 200, 200);

    // Bingkai lingkaran putih besar di tengah menyatukan 4 potongan
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(200, 200, 148, 0, Math.PI * 2);
    ctx.fill();

    // Daun hijau lembut di kiri & kanan kue (sentuhan hijau)
    const drawLeaf = (lx, ly, angle) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(angle);
        ctx.fillStyle = '#9CCC9C';
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    };
    drawLeaf(108, 255, -0.5);
    drawLeaf(292, 255, 0.5);
    drawLeaf(115, 130, -0.8);
    drawLeaf(285, 130, 0.8);

    // Pita pink cantik di bagian atas
    ctx.fillStyle = '#F48FB1';
    ctx.beginPath();
    ctx.ellipse(178, 86, 22, 13, -0.35, 0, Math.PI * 2);
    ctx.ellipse(222, 86, 22, 13, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E15B88';
    ctx.beginPath();
    ctx.arc(200, 88, 9, 0, Math.PI * 2);
    ctx.fill();

    // Kue Ulang Tahun 2 Tingkat (Pink, Putih & Peach)
    ctx.fillStyle = '#F8BBD0';
    ctx.beginPath();
    ctx.ellipse(200, 286, 114, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tingkat bawah (Peach lembut)
    ctx.fillStyle = '#FFCCB6';
    ctx.beginPath();
    ctx.roundRect(114, 214, 172, 68, 16);
    ctx.fill();

    // Krim putih tingkat bawah
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(114, 214, 172, 20, 10);
    ctx.fill();

    // Tingkat atas (Pink rose)
    ctx.fillStyle = '#F06292';
    ctx.beginPath();
    ctx.roundRect(140, 156, 120, 60, 14);
    ctx.fill();

    // Krim putih tingkat atas
    ctx.fillStyle = '#FFF9FB';
    ctx.beginPath();
    ctx.roundRect(140, 156, 120, 18, 9);
    ctx.fill();

    // Lilin & Api
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(194, 118, 12, 38);
    ctx.fillStyle = '#81C784';
    ctx.fillRect(194, 128, 12, 6);
    ctx.fillRect(194, 142, 12, 6);

    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.ellipse(200, 108, 7, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Angka "21" & Tulisan "Sinta"
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('21', 200, 201);

    ctx.fillStyle = '#B83B66';
    ctx.font = 'italic bold 25px Georgia, serif';
    ctx.fillText('Sinta 🤍', 200, 263);

    // Dekorasi bunga kecil di sudut
    const drawMiniFlower = (fx, fy, color) => {
        ctx.fillStyle = color;
        for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(a) * 10, fy + Math.sin(a) * 10, 7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#FFF59D';
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();
    };
    drawMiniFlower(64, 68, '#F48FB1');
    drawMiniFlower(336, 68, '#FFAB91');
    drawMiniFlower(64, 332, '#81C784');
    drawMiniFlower(336, 332, '#F48FB1');

    return c.toDataURL('image/png');
}

function initMiniPuzzle4() {
    const grid = document.getElementById('puzzle-grid-4');
    const hintImg = document.getElementById('g6-hint-img');
    if (!grid) return;

    puzzle4ImageURL = createFourPiecePuzzleIllustration();
    if (hintImg) hintImg.src = puzzle4ImageURL;

    // Acak urutan awal dan pastikan tidak langsung selesai dari awal
    do {
        puzzle4Order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    } while (puzzle4Order.every((val, idx) => val === idx));

    puzzle4SelectedSlot = null;
    renderMiniPuzzle4();
}

function renderMiniPuzzle4() {
    const grid = document.getElementById('puzzle-grid-4');
    const countEl = document.getElementById('g6-count');
    const noteEl = document.getElementById('g6-status-note');
    if (!grid) return;

    grid.innerHTML = '';
    let correctCount = 0;

    puzzle4Order.forEach((pieceIdx, slotIdx) => {
        if (pieceIdx === slotIdx) correctCount++;

        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'puzzle-tile-4';
        if (pieceIdx === slotIdx && !gameStatus[6]) {
            tile.classList.add('in-place');
        }
        if (puzzle4SelectedSlot === slotIdx) {
            tile.classList.add('selected');
        }

        const col = pieceIdx % 2;
        const row = Math.floor(pieceIdx / 2);
        tile.style.backgroundImage = `url(${puzzle4ImageURL})`;
        tile.style.backgroundSize = '200% 200%';
        tile.style.backgroundPosition = `${col * 100}% ${row * 100}%`;

        tile.onclick = () => handlePuzzle4Tap(slotIdx);
        grid.appendChild(tile);
    });

    if (countEl) countEl.textContent = `${correctCount} / 4`;

    if (correctCount === 4 && !gameStatus[6]) {
        grid.classList.add('completed');
        if (noteEl) noteEl.textContent = '';
        completeMiniGame(6, 'g6-msg');
    }
}

function handlePuzzle4Tap(slotIdx) {
    if (gameStatus[6]) return;
    const noteEl = document.getElementById('g6-status-note');

    if (puzzle4SelectedSlot === null) {
        puzzle4SelectedSlot = slotIdx;
        playSoftChime(550);
        if (noteEl) noteEl.textContent = 'Nah, sekarang ketuk potongan lain buat dituker posisinya ya!';
        renderMiniPuzzle4();
        return;
    }

    if (puzzle4SelectedSlot === slotIdx) {
        puzzle4SelectedSlot = null;
        playSoftChime(440);
        if (noteEl) noteEl.textContent = 'Ketuk salah satu potongan dulu buat mulai nuker ya!';
        renderMiniPuzzle4();
        return;
    }

    // Tukar kedua potongan
    const temp = puzzle4Order[puzzle4SelectedSlot];
    puzzle4Order[puzzle4SelectedSlot] = puzzle4Order[slotIdx];
    puzzle4Order[slotIdx] = temp;
    puzzle4SelectedSlot = null;

    playSoftChime(680);
    if (noteEl) noteEl.textContent = 'Ketuk dua potongan lagi kalo masih ada yang ketuker ya~';
    renderMiniPuzzle4();
}

function togglePuzzleHint() {
    const preview = document.getElementById('g6-hint-preview');
    const btn = document.getElementById('g6-hint-btn');
    if (!preview || !btn) return;

    const isHidden = preview.classList.contains('hidden');
    if (isHidden) {
        preview.classList.remove('hidden');
        btn.textContent = '🙈 Tutup Petunjuk';
        playSoftChime(620);
    } else {
        preview.classList.add('hidden');
        btn.textContent = '👀 Intip Gambar Utuh';
        playSoftChime(480);
    }
}

// GAME 7: Isi Tangki Semangat 100%
let g8Energy = 0;
function chargeEnergy() {
    if (gameStatus[7]) return;
    g8Energy = Math.min(100, g8Energy + 15);
    const bar = document.getElementById('g8-bar');
    const pct = document.getElementById('g8-pct');
    if (bar) bar.style.width = `${g8Energy}%`;
    if (pct) pct.textContent = `${g8Energy}%`;
    playSoftChime(420 + g8Energy * 4);

    if (g8Energy >= 100) {
        completeMiniGame(7, 'g8-msg');
    }
}

// ==================== KIRIM PESAN DARI SINTA (TANPA DITAMPILKAN ULANG DI WEB) ====================
async function sendSecretMessageToSender() {
    const input = document.getElementById('sinta-secret-message');
    const btn = document.getElementById('send-secret-btn');
    const box = document.getElementById('secret-reply-box');
    const sentNotice = document.getElementById('secret-reply-sent');

    if (!input) return;
    const messageText = input.value.trim();

    if (!messageText) {
        input.focus();
        return;
    }

    input.value = "";
    if (btn) {
        btn.disabled = true;
        btn.textContent = "Mengirim...";
    }

    let deliveredSilently = false;

    if (FORMSPREE_ENDPOINT && FORMSPREE_ENDPOINT.startsWith("https://")) {
        try {
            const response = await fetch(FORMSPREE_ENDPOINT, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    pengirim: "Sinta Dewi Putri Rahayu",
                    pesan: messageText,
                    waktu: new Date().toLocaleString("id-ID")
                })
            });
            if (response.ok) {
                deliveredSilently = true;
            }
        } catch (err) {
            deliveredSilently = false;
        }
    }

    if (!deliveredSilently && SENDER_WHATSAPP_NUMBER) {
        const waText = encodeURIComponent(`Pesan dari Sinta:\n\n"${messageText}"`);
        window.open(`https://wa.me/${SENDER_WHATSAPP_NUMBER}?text=${waText}`, "_blank");
    }

    if (box) box.remove();
    if (sentNotice) sentNotice.classList.remove('hidden');

    playCelebrationChord();
    fireConfettiBurst();
}

// ==================== CONFETTI & CURSOR GLOW ====================
function fireConfettiBurst() {
    if (typeof confetti !== 'function') return;
    confetti({
        particleCount: 75,
        spread: 75,
        origin: { y: 0.65 },
        colors: ['#E15B88', '#FFB3C6', '#D4AF37', '#FFFFFF']
    });
}

document.addEventListener('mousemove', (e) => {
    const glow = document.getElementById('cursor-glow');
    if (glow) {
        glow.style.left = `${e.clientX}px`;
        glow.style.top = `${e.clientY}px`;
    }
});

// ==================== 3D BACKGROUND (HATI, KELOPAK BUNGA, BINTANG BERKILAU, PITA & BERUANG KECIL) ====================
let bgScene, bgCamera, bgRenderer, bgGroup;
let starMeshes = [];
let bearGroup = null;
let nextBearSpawnTime = 0;

function createHeartGeometry() {
    const shape = new THREE.Shape();
    const x = 0, y = 0;
    shape.moveTo(x, y + 0.12);
    shape.bezierCurveTo(x, y + 0.24, x - 0.22, y + 0.24, x - 0.22, y + 0.08);
    shape.bezierCurveTo(x - 0.22, y - 0.06, x, y - 0.16, x, y - 0.26);
    shape.bezierCurveTo(x, y - 0.16, x + 0.22, y - 0.06, x + 0.22, y + 0.08);
    shape.bezierCurveTo(x + 0.22, y + 0.24, x, y + 0.24, x, y + 0.12);

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.02,
        bevelThickness: 0.02
    });
    geo.center();
    return geo;
}

function createStarGeometry() {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.22;
    const innerR = 0.09;
    for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelSegments: 1,
        steps: 1,
        bevelSize: 0.01,
        bevelThickness: 0.01
    });
    geo.center();
    return geo;
}

function createRibbonGroup(matMain, matCenter) {
    const ribbon = new THREE.Group();
    const loopGeo = new THREE.TorusGeometry(0.14, 0.035, 8, 16);
    const leftLoop = new THREE.Mesh(loopGeo, matMain);
    leftLoop.position.set(-0.13, 0, 0);
    leftLoop.scale.set(1.2, 0.85, 0.6);

    const rightLoop = new THREE.Mesh(loopGeo, matMain);
    rightLoop.position.set(0.13, 0, 0);
    rightLoop.scale.set(1.2, 0.85, 0.6);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), matCenter);
    ribbon.add(leftLoop, rightLoop, knot);
    return ribbon;
}

function createCuteBearGroup() {
    const bear = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xE6B89C, roughness: 0.65 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xFFF0F5, roughness: 0.5 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x6D4C41, roughness: 0.4 });
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xF48FB1, roughness: 0.4 });

    // Kepala
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), furMat);
    bear.add(head);

    // Telinga
    const earGeo = new THREE.SphereGeometry(0.15, 12, 12);
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(-0.32, 0.34, 0);
    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.32, 0.34, 0);
    bear.add(earL, earR);

    // Moncong putih lembut
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), innerMat);
    muzzle.position.set(0, -0.08, 0.34);
    muzzle.scale.set(1.15, 0.85, 0.7);
    bear.add(muzzle);

    // Hidung & Mata
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), noseMat);
    nose.position.set(0, -0.03, 0.47);
    const eyeGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, noseMat);
    eyeL.position.set(-0.14, 0.08, 0.39);
    const eyeR = new THREE.Mesh(eyeGeo, noseMat);
    eyeR.position.set(0.14, 0.08, 0.39);
    bear.add(nose, eyeL, eyeR);

    // Pita pink kecil di bawah kepala
    const bow = createRibbonGroup(bowMat, innerMat);
    bow.position.set(0, -0.44, 0.25);
    bow.scale.set(1.1, 1.1, 1.1);
    bear.add(bow);

    bear.visible = false;
    bear.userData = { active: false, speedX: 0.025, bobOffset: 0 };
    return bear;
}

function initBackground3D() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas || typeof THREE === 'undefined') return;

    bgScene = new THREE.Scene();
    bgCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    bgCamera.position.z = 18;

    bgRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    bgRenderer.setSize(window.innerWidth, window.innerHeight);
    bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

    bgGroup = new THREE.Group();
    bgScene.add(bgGroup);
    starMeshes = [];

    const ambient = new THREE.AmbientLight(0xffffff, 1.15);
    bgScene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffd6e5, 1.15);
    dirLight.position.set(10, 15, 10);
    bgScene.add(dirLight);

    // Geometri dekorasi sesuai tema ulang tahun Sinta
    const heartGeo = createHeartGeometry();
    const petalGeo = new THREE.SphereGeometry(0.24, 10, 10);
    petalGeo.scale(1, 0.22, 1.45);
    const starGeo = createStarGeometry();

    const matPink = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.4, metalness: 0.08 });
    const matDeepPink = new THREE.MeshStandardMaterial({ color: 0xe15b88, roughness: 0.4, metalness: 0.08 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.08 });
    const matStar = new THREE.MeshStandardMaterial({ color: 0xffe082, roughness: 0.25, metalness: 0.35 });

    // 1. Dekorasi utama: Hati pink & putih + kelopak bunga (ringan & tidak terlalu ramai)
    for (let i = 0; i < 36; i++) {
        const isHeart = i % 2 === 0;
        const mat = isHeart
            ? (i % 4 === 0 ? matWhite : matPink)
            : (i % 3 === 0 ? matWhite : matPink);

        const mesh = new THREE.Mesh(isHeart ? heartGeo : petalGeo, mat);
        mesh.position.set(
            (Math.random() - 0.5) * 32,
            (Math.random() - 0.5) * 24,
            -2 - Math.random() * 12
        );
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        mesh.userData = {
            type: 'fall',
            speedY: 0.007 + Math.random() * 0.011,
            rotSpeed: 0.004 + Math.random() * 0.009,
            swayOffset: Math.random() * Math.PI * 2
        };
        bgGroup.add(mesh);
    }

    // 2. Pita dekoratif lembut (beberapa buah saja)
    for (let r = 0; r < 6; r++) {
        const ribbon = createRibbonGroup(matDeepPink, matWhite);
        ribbon.position.set(
            (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 22,
            -3 - Math.random() * 10
        );
        ribbon.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
        ribbon.userData = {
            type: 'fall',
            speedY: 0.006 + Math.random() * 0.008,
            rotSpeed: 0.003 + Math.random() * 0.006,
            swayOffset: Math.random() * Math.PI * 2
        };
        bgGroup.add(ribbon);
    }

    // 3. Bintang kecil yang sesekali berkilau
    for (let s = 0; s < 12; s++) {
        const star = new THREE.Mesh(starGeo, matStar);
        star.position.set(
            (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 20,
            -4 - Math.random() * 10
        );
        star.userData = {
            type: 'twinkle',
            phase: Math.random() * Math.PI * 2,
            speed: 1.5 + Math.random() * 1.5
        };
        bgGroup.add(star);
        starMeshes.push(star);
    }

    // 4. Boneka beruang kecil yang muncul sesekali melintas pelan
    bearGroup = createCuteBearGroup();
    bgScene.add(bearGroup);
    nextBearSpawnTime = Date.now() + 9000;

    window.addEventListener('resize', () => {
        if (!bgCamera || !bgRenderer) return;
        bgCamera.aspect = window.innerWidth / window.innerHeight;
        bgCamera.updateProjectionMatrix();
        bgRenderer.setSize(window.innerWidth, window.innerHeight);
    });
}

function animateAll() {
    requestAnimationFrame(animateAll);
    if (!bgGroup || !bgRenderer || !bgScene || !bgCamera) return;

    const now = Date.now();
    const t = now * 0.001;

    bgGroup.children.forEach(item => {
        if (item.userData.type === 'fall') {
            item.position.y -= item.userData.speedY;
            item.position.x += Math.sin(t + item.userData.swayOffset) * 0.0035;
            item.rotation.y += item.userData.rotSpeed;
            item.rotation.z += item.userData.rotSpeed * 0.5;
            if (item.position.y < -13) {
                item.position.y = 13;
            }
        } else if (item.userData.type === 'twinkle') {
            const pulse = 0.55 + Math.max(0, Math.sin(t * item.userData.speed + item.userData.phase)) * 0.75;
            item.scale.set(pulse, pulse, pulse);
            item.rotation.z += 0.004;
        }
    });

    // Kemunculan boneka beruang kecil sesekali di tepi atas/bawah agar tidak menghalangi konten tengah
    if (bearGroup) {
        if (!bearGroup.userData.active && now >= nextBearSpawnTime) {
            bearGroup.userData.active = true;
            const fromLeft = Math.random() > 0.5;
            bearGroup.userData.speedX = fromLeft ? 0.028 : -0.028;
            bearGroup.userData.bobOffset = Math.random() * Math.PI * 2;
            const yBand = Math.random() > 0.5 ? 7.8 : -7.8;
            bearGroup.position.set(fromLeft ? -16 : 16, yBand, -5);
            bearGroup.visible = true;
        } else if (bearGroup.userData.active) {
            bearGroup.position.x += bearGroup.userData.speedX;
            bearGroup.position.y += Math.sin(t * 2.2 + bearGroup.userData.bobOffset) * 0.008;
            bearGroup.rotation.z = Math.sin(t * 2 + bearGroup.userData.bobOffset) * 0.14;

            if (Math.abs(bearGroup.position.x) > 17.5) {
                bearGroup.userData.active = false;
                bearGroup.visible = false;
                nextBearSpawnTime = now + 18000;
            }
        }
    }

    bgRenderer.render(bgScene, bgCamera);
}

// ==================== BOOTSTRAP ON LOAD ====================
window.addEventListener('DOMContentLoaded', () => {
    initNavigationDots();
    updateNavigationUI();
    initMemoryGame();
    initMiniPuzzle4();
    initBackground3D();
    animateAll();
});