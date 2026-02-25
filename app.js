/* ===== DAILY WIN TRACKER — APP.JS ===== */

(function () {
    'use strict';

    // ==================== CONSTANTS ====================
    const STORAGE_KEYS = {
        wins: 'dwt_wins',
        streak: 'dwt_streak',
        settings: 'dwt_settings'
    };

    const MOODS = {
        amazing: { emoji: '🔥', label: 'Amazing' },
        good: { emoji: '😊', label: 'Good' },
        okay: { emoji: '😌', label: 'Okay' },
        tough: { emoji: '😔', label: 'Tough' },
        resilient: { emoji: '💪', label: 'Resilient' }
    };

    const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];

    const ENCOURAGING_MESSAGES = [
        "You showed up. That's the win. 🌟",
        "Small steps, big life. Keep going! ✨",
        "Every win counts. You're building momentum! 🚀",
        "Look at you, stacking wins like a pro! 💜",
        "Progress over perfection. Always. 🌱",
        "Your future self will thank you for this. 💫",
        "This is what consistency looks like. 🔥",
        "One win closer to the person you're becoming. 🌈",
        "You're proof that small things matter. ⭐",
        "Celebrate this moment — you earned it! 🎉",
        "The streak doesn't define you, but wow, it's impressive! 💪",
        "Another day, another win. You're unstoppable! 🌊",
        "Notice how good it feels to show up for yourself. 💜",
        "Today's win is tomorrow's foundation. 🏗️",
        "You're doing better than you think. 🌻"
    ];

    const PLACEHOLDER_PROMPTS = [
        "I finished one chapter of my book...",
        "I went for a 10-minute walk...",
        "I drank enough water today...",
        "I learned something new about...",
        "I helped someone with...",
        "I stayed calm during...",
        "I completed a task I was avoiding...",
        "I cooked a healthy meal...",
        "I reached out to a friend...",
        "I took a break when I needed one...",
        "I wrote 100 words of my project...",
        "I meditated for 5 minutes...",
        "I organized my workspace...",
        "I said no to something draining..."
    ];

    const MILESTONE_DATA = {
        3: { icon: '🌱', title: '3-Day Sprout!', text: 'A habit is taking root. You\'ve shown up 3 days in a row!' },
        7: { icon: '⭐', title: '1 Week Wonder!', text: 'A full week of wins! You\'re building serious momentum.' },
        14: { icon: '🌟', title: '2-Week Warrior!', text: 'Two weeks of daily wins. You\'re the real deal.' },
        21: { icon: '🔥', title: 'Habit Formed!', text: '21 days — scientists say you\'ve just built a habit. Incredible!' },
        30: { icon: '🏆', title: 'Monthly Legend!', text: '30 straight days of winning. You\'re in rare territory.' },
        50: { icon: '💎', title: '50-Day Diamond!', text: 'Half a century of wins. You\'re a force of nature.' },
        75: { icon: '🌈', title: '75-Day Rainbow!', text: '75 days of choosing progress. Absolutely extraordinary.' },
        100: { icon: '👑', title: 'Century Champion!', text: '100 wins! You\'ve built an unshakable foundation.' },
        150: { icon: '🚀', title: 'Unstoppable Force!', text: '150 days. You\'re not just tracking wins — you ARE the win.' },
        200: { icon: '🌍', title: '200-Day Titan!', text: 'Two hundred days of showing up. The world notices.' },
        365: { icon: '🏅', title: 'Year of Wins!', text: 'A FULL YEAR! You\'ve transformed your life, one win at a time.' }
    };

    // ==================== STATE ====================
    let state = {
        wins: [],
        streak: { current: 0, best: 0, lastWinDate: null, milestones: [] },
        settings: { darkMode: false },
        selectedMood: null,
        heatmapDate: new Date(),
        reflectionWeekOffset: 0
    };

    // ==================== DOM REFS ====================
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    // ==================== STORAGE ====================
    function loadState() {
        try {
            const wins = localStorage.getItem(STORAGE_KEYS.wins);
            const streak = localStorage.getItem(STORAGE_KEYS.streak);
            const settings = localStorage.getItem(STORAGE_KEYS.settings);

            if (wins) state.wins = JSON.parse(wins);
            if (streak) state.streak = JSON.parse(streak);
            if (settings) state.settings = JSON.parse(settings);
        } catch (e) {
            console.warn('Failed to load state:', e);
        }
    }

    function saveWins() {
        localStorage.setItem(STORAGE_KEYS.wins, JSON.stringify(state.wins));
    }

    function saveStreak() {
        localStorage.setItem(STORAGE_KEYS.streak, JSON.stringify(state.streak));
    }

    function saveSettings() {
        localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    }

    // ==================== DATE HELPERS ====================
    function getToday() {
        return new Date().toISOString().split('T')[0];
    }

    function formatDate(dateStr) {
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    function formatDayName(dateStr) {
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('en-US', { weekday: 'short' });
    }

    function getWeekStart(date, offset = 0) {
        const d = new Date(date);
        d.setDate(d.getDate() - d.getDay() + (offset * 7));
        return d;
    }

    function getWinForDate(dateStr) {
        return state.wins.find(w => w.date === dateStr);
    }

    function getTodayWin() {
        return getWinForDate(getToday());
    }

    // ==================== STREAK LOGIC ====================
    function calculateStreak() {
        if (state.wins.length === 0) {
            state.streak.current = 0;
            saveStreak();
            return;
        }

        // Sort wins by date descending
        const sortedDates = [...new Set(state.wins.map(w => w.date))].sort().reverse();
        const today = getToday();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        // Streak only counts if most recent win is today or yesterday
        if (sortedDates[0] !== today && sortedDates[0] !== yesterdayStr) {
            state.streak.current = 0;
            saveStreak();
            return;
        }

        let streak = 1;
        for (let i = 0; i < sortedDates.length - 1; i++) {
            const curr = new Date(sortedDates[i] + 'T00:00:00');
            const prev = new Date(sortedDates[i + 1] + 'T00:00:00');
            const diff = (curr - prev) / (1000 * 60 * 60 * 24);
            if (diff === 1) {
                streak++;
            } else {
                break;
            }
        }

        state.streak.current = streak;
        state.streak.lastWinDate = sortedDates[0];

        if (streak > state.streak.best) {
            state.streak.best = streak;
        }

        saveStreak();
    }

    // ==================== CONFETTI SYSTEM ====================
    const confettiCanvas = $('#confettiCanvas');
    const confettiCtx = confettiCanvas.getContext('2d');
    let confettiParticles = [];
    let confettiAnimating = false;

    function resizeConfetti() {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }

    function launchConfetti() {
        resizeConfetti();
        confettiParticles = [];
        const colors = ['#7C3AED', '#A78BFA', '#F59E0B', '#10B981', '#EC4899', '#3B82F6', '#FDE68A', '#34D399'];

        for (let i = 0; i < 80; i++) {
            confettiParticles.push({
                x: Math.random() * confettiCanvas.width,
                y: confettiCanvas.height + 20,
                vx: (Math.random() - 0.5) * 8,
                vy: -(Math.random() * 15 + 8),
                w: Math.random() * 10 + 4,
                h: Math.random() * 6 + 3,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 12,
                gravity: 0.25 + Math.random() * 0.15,
                opacity: 1,
                decay: 0.005 + Math.random() * 0.005
            });
        }

        if (!confettiAnimating) {
            confettiAnimating = true;
            animateConfetti();
        }
    }

    function animateConfetti() {
        confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

        confettiParticles = confettiParticles.filter(p => p.opacity > 0);

        if (confettiParticles.length === 0) {
            confettiAnimating = false;
            return;
        }

        confettiParticles.forEach(p => {
            p.x += p.vx;
            p.vy += p.gravity;
            p.y += p.vy;
            p.rotation += p.rotationSpeed;
            p.opacity -= p.decay;

            confettiCtx.save();
            confettiCtx.translate(p.x, p.y);
            confettiCtx.rotate((p.rotation * Math.PI) / 180);
            confettiCtx.globalAlpha = Math.max(0, p.opacity);
            confettiCtx.fillStyle = p.color;
            confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            confettiCtx.restore();
        });

        requestAnimationFrame(animateConfetti);
    }

    // ==================== AMBIENT PARTICLES ====================
    const ambientCanvas = $('#ambientCanvas');
    const ambientCtx = ambientCanvas.getContext('2d');
    let ambientParticles = [];

    function resizeAmbient() {
        ambientCanvas.width = window.innerWidth;
        ambientCanvas.height = window.innerHeight;
    }

    function initAmbientParticles() {
        resizeAmbient();
        ambientParticles = [];
        const count = Math.min(30, Math.floor(window.innerWidth / 40));

        for (let i = 0; i < count; i++) {
            ambientParticles.push({
                x: Math.random() * ambientCanvas.width,
                y: Math.random() * ambientCanvas.height,
                radius: Math.random() * 2 + 0.5,
                vx: (Math.random() - 0.5) * 0.3,
                vy: (Math.random() - 0.5) * 0.3,
                opacity: Math.random() * 0.4 + 0.1,
                pulse: Math.random() * Math.PI * 2
            });
        }

        animateAmbient();
    }

    function animateAmbient() {
        ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const color = isDark ? '139, 92, 246' : '124, 58, 237';

        ambientParticles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.pulse += 0.01;

            // Wrap around
            if (p.x < 0) p.x = ambientCanvas.width;
            if (p.x > ambientCanvas.width) p.x = 0;
            if (p.y < 0) p.y = ambientCanvas.height;
            if (p.y > ambientCanvas.height) p.y = 0;

            const dynamicOpacity = p.opacity + Math.sin(p.pulse) * 0.15;

            ambientCtx.beginPath();
            ambientCtx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ambientCtx.fillStyle = `rgba(${color}, ${Math.max(0, dynamicOpacity)})`;
            ambientCtx.fill();
        });

        requestAnimationFrame(animateAmbient);
    }

    // ==================== THEME ====================
    function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.settings.darkMode ? 'dark' : 'light');
    }

    function toggleTheme() {
        state.settings.darkMode = !state.settings.darkMode;
        applyTheme();
        saveSettings();
    }

    // ==================== UI UPDATES ====================
    function updateStats() {
        const currentStreak = state.streak.current;
        const bestStreak = state.streak.best;
        const totalWins = state.wins.length;

        // This week wins
        const weekStart = getWeekStart(new Date());
        const thisWeekWins = state.wins.filter(w => {
            const d = new Date(w.date + 'T00:00:00');
            return d >= weekStart;
        }).length;

        $('#currentStreak').textContent = currentStreak;
        $('#totalWins').textContent = totalWins;
        $('#bestStreak').textContent = bestStreak;
        $('#thisWeekWins').textContent = thisWeekWins;

        // Streak ring (max at 30 for visual, wraps)
        const ringTarget = Math.min(currentStreak, 30);
        const circumference = 2 * Math.PI * 52; // r=52
        const offset = circumference - (ringTarget / 30) * circumference;
        const ring = $('#streakRingFill');
        ring.style.strokeDasharray = circumference;
        ring.style.strokeDashoffset = offset;

        // Add SVG gradient if not exists
        if (!$('#streakGradient')) {
            const svg = document.querySelector('.streak-ring');
            const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
            gradient.setAttribute('id', 'streakGradient');
            gradient.setAttribute('x1', '0%');
            gradient.setAttribute('y1', '0%');
            gradient.setAttribute('x2', '100%');
            gradient.setAttribute('y2', '100%');

            const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop1.setAttribute('offset', '0%');
            stop1.setAttribute('stop-color', '#7C3AED');

            const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop2.setAttribute('offset', '100%');
            stop2.setAttribute('stop-color', '#F59E0B');

            gradient.appendChild(stop1);
            gradient.appendChild(stop2);
            defs.appendChild(gradient);
            svg.insertBefore(defs, svg.firstChild);
        }
    }

    function updateWinInput() {
        const todayWin = getTodayWin();
        const winCard = $('#winCard');
        const loggedCard = $('#winLoggedCard');

        if (todayWin) {
            winCard.style.display = 'none';
            loggedCard.style.display = '';
            $('#loggedWinText').textContent = `"${todayWin.text}"`;
            $('#loggedMood').textContent = MOODS[todayWin.mood]?.emoji || '';
        } else {
            winCard.style.display = '';
            loggedCard.style.display = 'none';
            // Random placeholder
            const placeholder = PLACEHOLDER_PROMPTS[Math.floor(Math.random() * PLACEHOLDER_PROMPTS.length)];
            $('#winInput').setAttribute('placeholder', placeholder);
        }
    }

    // ==================== HEATMAP ====================
    function renderHeatmap() {
        const grid = $('#heatmapGrid');
        grid.innerHTML = '';

        const viewDate = state.heatmapDate;
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();

        // Update month label
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];
        $('#heatmapMonth').textContent = `${monthNames[month]} ${year}`;

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDow = firstDay.getDay(); // 0=Sun

        // Empty cells before first day
        for (let i = 0; i < startDow; i++) {
            const cell = document.createElement('div');
            cell.className = 'heatmap-cell empty';
            grid.appendChild(cell);
        }

        // Day cells
        const today = getToday();
        for (let day = 1; day <= lastDay.getDate(); day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const win = getWinForDate(dateStr);
            const cell = document.createElement('div');
            cell.className = 'heatmap-cell';

            if (dateStr === today) {
                cell.classList.add('today');
            }

            let level = 0;
            if (win) {
                // Level based on mood
                const moodLevels = { amazing: 3, good: 2, okay: 1, tough: 1, resilient: 2 };
                level = moodLevels[win.mood] || 1;
            }
            cell.setAttribute('data-level', level);

            // Tooltip
            const tooltip = document.createElement('span');
            tooltip.className = 'cell-tooltip';
            if (win) {
                tooltip.textContent = `${formatDate(dateStr)}: ${win.text.substring(0, 40)}${win.text.length > 40 ? '...' : ''} ${MOODS[win.mood]?.emoji || ''}`;
            } else {
                tooltip.textContent = `${formatDate(dateStr)}: No win logged`;
            }
            cell.appendChild(tooltip);
            grid.appendChild(cell);
        }
    }

    // ==================== WEEKLY REFLECTION ====================
    function renderReflection() {
        const weekStart = getWeekStart(new Date(), state.reflectionWeekOffset);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        // Update range label
        $('#weekRange').textContent = `${formatDate(weekStart.toISOString().split('T')[0])} – ${formatDate(weekEnd.toISOString().split('T')[0])}`;

        // Get wins for this week
        const weekWins = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const win = getWinForDate(dateStr);
            if (win) weekWins.push({ ...win, dayName: formatDayName(dateStr) });
        }

        if (weekWins.length === 0) {
            $('#reflectionEmpty').style.display = '';
            $('#reflectionFilled').style.display = 'none';
        } else {
            $('#reflectionEmpty').style.display = 'none';
            $('#reflectionFilled').style.display = '';

            // Stats
            $('#weekWinCount').textContent = weekWins.length;

            // Top mood
            const moodCounts = {};
            weekWins.forEach(w => {
                moodCounts[w.mood] = (moodCounts[w.mood] || 0) + 1;
            });
            const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0][0];
            $('#weekTopMood').textContent = MOODS[topMood]?.emoji || '-';

            // Wins list
            const list = $('#reflectionWinsList');
            list.innerHTML = '';
            weekWins.forEach(w => {
                const item = document.createElement('div');
                item.className = 'reflection-win-item';
                item.innerHTML = `
                    <span class="reflection-win-day">${w.dayName}</span>
                    <span class="reflection-win-text">${escapeHtml(w.text)}</span>
                    <span class="reflection-win-mood">${MOODS[w.mood]?.emoji || ''}</span>
                `;
                list.appendChild(item);
            });
        }
    }

    // ==================== HISTORY ====================
    function renderHistory() {
        const list = $('#historyList');
        const empty = $('#historyEmpty');

        if (state.wins.length === 0) {
            empty.style.display = '';
            return;
        }

        empty.style.display = 'none';
        // Clear non-empty items only
        const items = list.querySelectorAll('.history-item');
        items.forEach(i => i.remove());

        // Show wins in reverse chronological order
        const sorted = [...state.wins].sort((a, b) => b.date.localeCompare(a.date));
        sorted.forEach(w => {
            const item = document.createElement('div');
            item.className = 'history-item';
            item.innerHTML = `
                <span class="history-date">${formatDate(w.date)}</span>
                <span class="history-text">${escapeHtml(w.text)}</span>
                <span class="history-mood">${MOODS[w.mood]?.emoji || ''}</span>
            `;
            list.appendChild(item);
        });
    }

    // ==================== ENCOURAGEMENT ====================
    function showEncouragement() {
        const msg = ENCOURAGING_MESSAGES[Math.floor(Math.random() * ENCOURAGING_MESSAGES.length)];
        const toast = $('#encouragementToast');
        $('#encouragementText').textContent = msg;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    // ==================== MILESTONE CHECK ====================
    function checkMilestone(streakVal) {
        if (MILESTONES.includes(streakVal) && !state.streak.milestones.includes(streakVal)) {
            state.streak.milestones.push(streakVal);
            saveStreak();

            const data = MILESTONE_DATA[streakVal];
            if (data) {
                setTimeout(() => showMilestone(data), 1500);
            }
        }
    }

    function showMilestone(data) {
        $('#milestoneIcon').textContent = data.icon;
        $('#milestoneTitle').textContent = data.title;
        $('#milestoneText').textContent = data.text;
        const modal = $('#milestoneModal');
        modal.style.display = '';
        launchConfetti();
    }

    function closeMilestone() {
        $('#milestoneModal').style.display = 'none';
    }

    // ==================== LOG WIN ====================
    function logWin() {
        const input = $('#winInput');
        const text = input.value.trim();

        if (!text || !state.selectedMood) return;

        const win = {
            id: generateId(),
            date: getToday(),
            text: text,
            mood: state.selectedMood,
            createdAt: new Date().toISOString()
        };

        // Remove existing win for today if editing
        state.wins = state.wins.filter(w => w.date !== getToday());
        state.wins.push(win);
        saveWins();

        // Reset form
        input.value = '';
        $('#charCount').textContent = '0/280';
        state.selectedMood = null;
        $$('.mood-btn').forEach(b => b.classList.remove('active'));
        $('#logWinBtn').disabled = true;

        // Recalculate streak
        calculateStreak();

        // Celebrate!
        launchConfetti();
        showEncouragement();

        // Animate stats
        const statsRow = $('#statsRow');
        statsRow.style.animation = 'celebrate 0.6s var(--ease-spring)';
        setTimeout(() => statsRow.style.animation = '', 600);

        // Update all views
        updateAll();

        // Check milestone
        checkMilestone(state.streak.current);
    }

    // ==================== TABS ====================
    function switchTab(tabName) {
        // Update buttons
        $$('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update panels
        $('#heatmapPanel').classList.toggle('hidden', tabName !== 'heatmap');
        $('#reflectionPanel').classList.toggle('hidden', tabName !== 'reflection');
        $('#historyPanel').classList.toggle('hidden', tabName !== 'history');
    }

    // ==================== HELPERS ====================
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function updateAll() {
        updateStats();
        updateWinInput();
        renderHeatmap();
        renderReflection();
        renderHistory();
    }

    // ==================== EVENT LISTENERS ====================
    function initEventListeners() {
        // Theme toggle
        $('#themeToggle').addEventListener('click', toggleTheme);

        // Win input character count
        const winInput = $('#winInput');
        winInput.addEventListener('input', () => {
            const len = winInput.value.length;
            $('#charCount').textContent = `${len}/280`;
            updateLogBtnState();
        });

        // Mood selector
        $$('.mood-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('.mood-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.selectedMood = btn.dataset.mood;
                updateLogBtnState();
            });
        });

        // Log win button
        $('#logWinBtn').addEventListener('click', logWin);

        // Enter key to submit (Ctrl+Enter or Cmd+Enter)
        winInput.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                if (!$('#logWinBtn').disabled) {
                    logWin();
                }
            }
        });

        // Edit win button
        $('#editWinBtn').addEventListener('click', () => {
            const todayWin = getTodayWin();
            if (todayWin) {
                $('#winInput').value = todayWin.text;
                $('#charCount').textContent = `${todayWin.text.length}/280`;

                // Set mood
                state.selectedMood = todayWin.mood;
                $$('.mood-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.mood === todayWin.mood);
                });

                updateLogBtnState();
            }

            $('#winCard').style.display = '';
            $('#winLoggedCard').style.display = 'none';
        });

        // Tab navigation
        $$('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => switchTab(btn.dataset.tab));
        });

        // Heatmap navigation
        $('#heatmapPrev').addEventListener('click', () => {
            state.heatmapDate.setMonth(state.heatmapDate.getMonth() - 1);
            renderHeatmap();
        });

        $('#heatmapNext').addEventListener('click', () => {
            state.heatmapDate.setMonth(state.heatmapDate.getMonth() + 1);
            renderHeatmap();
        });

        // Reflection navigation
        $('#reflectionPrev').addEventListener('click', () => {
            state.reflectionWeekOffset--;
            renderReflection();
        });

        $('#reflectionNext').addEventListener('click', () => {
            state.reflectionWeekOffset++;
            renderReflection();
        });

        // Milestone modal close
        $('#milestoneClose').addEventListener('click', closeMilestone);
        $('#milestoneModal').addEventListener('click', (e) => {
            if (e.target === $('#milestoneModal')) closeMilestone();
        });

        // Resize handlers
        window.addEventListener('resize', () => {
            resizeConfetti();
            resizeAmbient();
        });
    }

    function updateLogBtnState() {
        const hasText = $('#winInput').value.trim().length > 0;
        const hasMood = state.selectedMood !== null;
        $('#logWinBtn').disabled = !(hasText && hasMood);
    }

    // ==================== INIT ====================
    function init() {
        loadState();
        applyTheme();
        calculateStreak();
        initEventListeners();
        updateAll();
        initAmbientParticles();

        // Randomize subtitle prompt
        const prompts = [
            "Even the smallest step forward counts ✨",
            "What made you proud today? 🌟",
            "No win is too small to celebrate 💜",
            "Your daily moment of triumph awaits 🚀",
            "Show up for yourself, every single day 🌱"
        ];
        $('#winPrompt').textContent = prompts[Math.floor(Math.random() * prompts.length)];
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
