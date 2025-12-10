/**
 * PLAYER.JS - V4.1 Core Engine
 * Handles the "Video-Free" playback logic (Audio + Slides + Text)
 */

class PlayerEngine {
    constructor() {
        this.isPlaying = false;
        this.currentBlockIndex = 0;
        this.progress = 0; // 0 to 100 per block
        this.lessonData = null;
        this.timer = null;

        // Mock Duration (since we don't have real audio yet)
        this.blockDuration = 5000; // 5 seconds per block for testing
        this.lastTick = 0;
        this.elapsed = 0;

        // UI References
        this.ui = {
            title: document.getElementById('lesson-context-title'),
            stage: document.getElementById('visual-stage'),
            slideTitle: document.getElementById('slide-title'),
            slideText: document.getElementById('slide-text'),
            blockTitle: document.getElementById('block-title'),
            playBtn: document.getElementById('play-pause-btn'),
            icon: document.querySelector('#play-pause-btn span'),
            progressBar: document.getElementById('progress-fill'),
            progressThumb: document.getElementById('progress-thumb'),
            timeCurrent: document.getElementById('time-current'),
            timeTotal: document.getElementById('time-total'),
            navText: document.getElementById('lesson-progress-text'),
            nextBtn: document.querySelector('button[onclick="player.nextBlock()"]')
        };

        this.canAdvance = false;
    }

    // --- DATA LOADING ---

    loadLesson(lesson) {
        console.log("Player: Loading Lesson", lesson);
        this.lessonData = lesson;
        this.currentBlockIndex = 0;
        this.elapsed = 0;
        this.canAdvance = false;
        this.updateUI();
    }

    initDebug() {
        console.log("Player: Init Debug Mode");
        const mockLesson = {
            title: "Debug Lesson: Color Theory",
            blocks: [
                {
                    title: "Introduction to Primary Colors",
                    content: {
                        en_US: {
                            script: { text: "Red, Yellow, and Blue are the three primary colors. They cannot be created by mixing other colors." },
                            visuals: [{ url: 'assets/images/placeholder_red.jpg' }]
                        }
                    }
                },
                {
                    title: "The Secondary Colors",
                    content: {
                        en_US: {
                            script: { text: "When you mix two primary colors, you get a secondary color. Red and Yellow make Orange." },
                            visuals: [{ url: 'assets/images/placeholder_orange.jpg' }]
                        }
                    }
                },
                {
                    title: "Review",
                    content: {
                        en_US: {
                            script: { text: "Let's review. Primary colors are the source. Secondary colors are the children." },
                            visuals: []
                        }
                    }
                }
            ]
        };
        this.loadLesson(mockLesson);
    }

    // --- PLAYBACK CONTROL ---

    togglePlay() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (this.elapsed >= this.blockDuration) return; // Don't play if done
        this.isPlaying = true;
        this.ui.icon.textContent = 'pause';
        this.lastTick = performance.now();
        requestAnimationFrame((t) => this.tick(t));
    }

    pause() {
        this.isPlaying = false;
        this.ui.icon.textContent = 'play_arrow';
    }

    nextBlock() {
        // STRICT NAV LOCK
        if (!this.canAdvance) {
            console.log("Player: Locked. Must finish block.");
            return;
        }

        if (this.lessonData && this.currentBlockIndex < this.lessonData.blocks.length - 1) {
            this.currentBlockIndex++;
            this.elapsed = 0;
            this.canAdvance = false; // Reset lock
            this.updateUI();
            this.play(); // Auto-play next
        } else {
            console.log("Player: End of Lesson");
            this.pause();
        }
    }

    prevBlock() {
        if (this.currentBlockIndex > 0) {
            this.currentBlockIndex--;
            this.elapsed = 0;
            this.canAdvance = true; // Reviewing previous allowed? Usually yes.
            this.updateUI();
        }
    }

    // --- GAME LOOP ---

    tick(now) {
        if (!this.isPlaying) return;

        const delta = now - this.lastTick;
        this.lastTick = now;

        this.elapsed += delta;

        // Progress Calculation
        const pct = Math.min((this.elapsed / this.blockDuration) * 100, 100);
        this.updateProgress(pct);

        if (this.elapsed >= this.blockDuration) {
            // Block Complete
            this.isPlaying = false;
            this.ui.icon.textContent = 'replay'; // Reset to replay icon? Or just play
            this.canAdvance = true;
            this.updateUI(); // To enable button

            // SAVE PROGRESS
            this.saveProgress();

            // Auto Advance check
            const autoAdvance = document.getElementById('auto-advance').checked;
            if (autoAdvance) {
                this.nextBlock();
            }
        } else {
            requestAnimationFrame((t) => this.tick(t));
        }
    }

    // --- PERSISTENCE ---

    saveProgress() {
        if (!this.lessonData) return;

        const storageKey = `LMS_PROGRESS_LESSON_${this.lessonData.id}`;
        let progress = JSON.parse(localStorage.getItem(storageKey)) || {
            lessonId: this.lessonData.id,
            completedBlockIds: [],
            totalSeconds: 0
        };

        const currentBlock = this.lessonData.blocks[this.currentBlockIndex];

        // Avoid double counting
        if (!progress.completedBlockIds.includes(currentBlock.id)) {
            progress.completedBlockIds.push(currentBlock.id);
            // Add actual duration of block (assuming we only save when full duration met)
            // Using blockDuration / 1000 to get seconds
            progress.totalSeconds += (this.blockDuration / 1000);

            localStorage.setItem(storageKey, JSON.stringify(progress));
            console.log("Player: Progress Saved", progress);
        }
    }

    // --- RENDERING ---

    updateUI() {
        if (!this.lessonData) return;

        const block = this.lessonData.blocks[this.currentBlockIndex];
        const content = block.content?.en_US || {};

        // Text
        this.ui.title.textContent = this.lessonData.title;
        this.ui.blockTitle.textContent = block.title;
        this.ui.slideTitle.textContent = block.title;
        this.ui.slideText.textContent = content.script?.text || "No script available.";
        this.ui.navText.textContent = `Block ${this.currentBlockIndex + 1} of ${this.lessonData.blocks.length}`;

        // Buttons
        if (this.ui.nextBtn) {
            this.ui.nextBtn.style.opacity = this.canAdvance ? '1' : '0.5';
            this.ui.nextBtn.style.cursor = this.canAdvance ? 'pointer' : 'not-allowed';
        }

        // Visual (Placeholder logic)
        // In real app, check content.visuals[0].url
        // For debug, random gradients
        const hue = (this.currentBlockIndex * 60) % 360;
        this.ui.stage.style.backgroundImage = `linear-gradient(0deg, rgba(16, 29, 34, 0.9) 0%, rgba(16, 29, 34, 0) 50%), linear-gradient(45deg, hsl(${hue}, 50%, 20%), hsl(${hue + 40}, 50%, 20%))`;

        // Reset Progress if new block
        if (this.elapsed === 0) this.updateProgress(0);
    }

    updateProgress(pct) {
        this.ui.progressBar.style.width = `${pct}%`;
        this.ui.progressThumb.style.left = `${pct}%`;

        // Time Text
        const currentSec = Math.floor(this.elapsed / 1000);
        const totalSec = Math.floor(this.blockDuration / 1000);
        this.ui.timeCurrent.textContent = this.formatTime(currentSec);
        this.ui.timeTotal.textContent = this.formatTime(totalSec);
    }

    formatTime(sec) {
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = (sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }
}

// Global Instance
const player = new PlayerEngine();
