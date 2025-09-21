class DigitalMala {
    constructor() {
        this.count = 0;
        this.totalBeads = 108;
        this.currentRotation = 0;
        this.soundEnabled = true;
        this.vibrationEnabled = true;
        
        // Audio context for sound effects
        this.audioContext = null;
        this.sounds = {};
        
        this.init();
    }
    
    init() {
        this.createBeads();
        this.bindEvents();
        this.initAudio();
        this.updateDisplay();
        this.checkDeviceCapabilities();
    }
    
    createBeads() {
        const malaCircle = document.getElementById('malaCircle');
        const radius = 140; // Half of the mala circle width
        const centerX = radius;
        const centerY = radius;
        
        for (let i = 0; i < this.totalBeads; i++) {
            const angle = (i * 360 / this.totalBeads) * Math.PI / 180;
            const x = centerX + radius * Math.cos(angle) - 6; // -6 to center the bead
            const y = centerY + radius * Math.sin(angle) - 6;
            
            const bead = document.createElement('div');
            bead.className = 'bead';
            bead.style.left = `${x}px`;
            bead.style.top = `${y}px`;
            bead.dataset.index = i;
            
            // Mark special beads (every 27th bead - quarters of 108)
            if (i === 0 || i === 26 || i === 53 || i === 80) {
                bead.classList.add('marker');
            }
            
            malaCircle.appendChild(bead);
        }
        
        // Set the first bead as active
        this.updateActiveBeads();
    }
    
    bindEvents() {
        const tapArea = document.getElementById('tapArea');
        const resetBtn = document.getElementById('resetBtn');
        const soundBtn = document.getElementById('soundBtn');
        const vibrateBtn = document.getElementById('vibrateBtn');
        const newRoundBtn = document.getElementById('newRoundBtn');
        const modalOverlay = document.getElementById('modalOverlay');
        
        // Main tap interaction
        tapArea.addEventListener('click', (e) => {
            e.preventDefault();
            this.handleTap();
        });
        
        // Touch events for better mobile experience
        tapArea.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.handleTap();
        });
        
        // Control buttons
        resetBtn.addEventListener('click', () => this.reset());
        soundBtn.addEventListener('click', () => this.toggleSound());
        vibrateBtn.addEventListener('click', () => this.toggleVibration());
        
        // Modal buttons
        newRoundBtn.addEventListener('click', () => this.startNewRound());
        
        // Close modal on background click
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) {
                this.startNewRound();
            }
        });
        
        // Prevent scrolling on mobile
        document.addEventListener('touchmove', (e) => {
            e.preventDefault();
        }, { passive: false });
        
        // Handle orientation changes
        window.addEventListener('orientationchange', () => {
            setTimeout(() => this.handleResize(), 100);
        });
        
        window.addEventListener('resize', () => this.handleResize());
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.createSounds();
        } catch (error) {
            console.log('Audio not supported on this device');
            this.soundEnabled = false;
            this.updateSoundButton();
        }
    }
    
    createSounds() {
        // Create different sound frequencies for different actions
        this.sounds = {
            tap: 800,      // Regular bead tap
            marker: 1200,  // Special marker bead
            complete: 600  // Completion sound
        };
    }
    
    playSound(type) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.setValueAtTime(this.sounds[type], this.audioContext.currentTime);
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.3, this.audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.3);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.3);
        } catch (error) {
            console.log('Error playing sound:', error);
        }
    }
    
    vibrate(pattern = [50]) {
        if (!this.vibrationEnabled || !navigator.vibrate) return;
        
        try {
            navigator.vibrate(pattern);
        } catch (error) {
            console.log('Vibration not supported');
        }
    }
    
    handleTap() {
        // Resume audio context if needed (for iOS)
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        
        this.count++;
        
        // Determine sound type
        const currentBeadIndex = (this.count - 1) % this.totalBeads;
        const isMarkerBead = currentBeadIndex === 0 || currentBeadIndex === 26 || 
                            currentBeadIndex === 53 || currentBeadIndex === 80;
        
        // Play appropriate sound
        if (this.count === this.totalBeads) {
            this.playSound('complete');
            this.vibrate([100, 50, 100, 50, 200]);
        } else if (isMarkerBead) {
            this.playSound('marker');
            this.vibrate([80]);
        } else {
            this.playSound('tap');
            this.vibrate([30]);
        }
        
        // Rotate mala
        const rotationStep = 360 / this.totalBeads;
        this.currentRotation -= rotationStep;
        
        const malaCircle = document.getElementById('malaCircle');
        malaCircle.style.transform = `rotate(${this.currentRotation}deg)`;
        malaCircle.style.transformOrigin = 'center center';
        
        // Update display
        this.updateDisplay();
        this.updateActiveBeads();
        this.updateProgress();
        
        // Check for completion
        if (this.count === this.totalBeads) {
            setTimeout(() => this.showCompletionModal(), 500);
        }
    }
    
    updateDisplay() {
        const countNumber = document.getElementById('countNumber');
        countNumber.textContent = this.count;
        
        // Add pulse animation on count change
        countNumber.style.animation = 'none';
        setTimeout(() => {
            countNumber.style.animation = 'pulse 0.3s ease-out';
        }, 10);
    }
    
    updateActiveBeads() {
        const beads = document.querySelectorAll('.bead');
        const currentBeadIndex = (this.count - 1) % this.totalBeads;
        
        beads.forEach((bead, index) => {
            bead.classList.remove('active', 'completed');
            
            if (this.count === 0) {
                if (index === 0) bead.classList.add('active');
            } else if (index === currentBeadIndex) {
                bead.classList.add('active');
            } else if (index < currentBeadIndex || 
                      (this.count > this.totalBeads && index < (this.count - 1) % this.totalBeads)) {
                bead.classList.add('completed');
            }
        });
    }
    
    updateProgress() {
        const progressCircle = document.getElementById('progressCircle');
        const progress = (this.count / this.totalBeads) * 100;
        const circumference = 2 * Math.PI * 45; // radius = 45
        const offset = circumference - (progress / 100) * circumference;
        
        progressCircle.style.strokeDashoffset = offset;
    }
    
    reset() {
        this.count = 0;
        this.currentRotation = 0;
        
        const malaCircle = document.getElementById('malaCircle');
        malaCircle.style.transform = 'rotate(0deg)';
        
        this.updateDisplay();
        this.updateActiveBeads();
        this.updateProgress();
        this.hideModal();
        
        // Play reset sound
        this.playSound('complete');
        this.vibrate([50, 50, 50]);
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        this.updateSoundButton();
        
        // Test sound
        if (this.soundEnabled) {
            this.playSound('tap');
        }
    }
    
    toggleVibration() {
        this.vibrationEnabled = !this.vibrationEnabled;
        this.updateVibrationButton();
        
        // Test vibration
        if (this.vibrationEnabled) {
            this.vibrate([50]);
        }
    }
    
    updateSoundButton() {
        const soundBtn = document.getElementById('soundBtn');
        const icon = soundBtn.querySelector('.btn-icon');
        const text = soundBtn.childNodes[2];
        
        if (this.soundEnabled) {
            icon.textContent = '🔊';
            text.textContent = 'Sound: ON';
            soundBtn.classList.remove('disabled');
        } else {
            icon.textContent = '🔇';
            text.textContent = 'Sound: OFF';
            soundBtn.classList.add('disabled');
        }
    }
    
    updateVibrationButton() {
        const vibrateBtn = document.getElementById('vibrateBtn');
        const icon = vibrateBtn.querySelector('.btn-icon');
        const text = vibrateBtn.childNodes[2];
        
        if (this.vibrationEnabled) {
            icon.textContent = '📳';
            text.textContent = 'Vibrate: ON';
            vibrateBtn.classList.remove('disabled');
        } else {
            icon.textContent = '📴';
            text.textContent = 'Vibrate: OFF';
            vibrateBtn.classList.add('disabled');
        }
    }
    
    showCompletionModal() {
        const modalOverlay = document.getElementById('modalOverlay');
        modalOverlay.classList.add('show');
        
        // Add celebration effect
        this.celebrateCompletion();
    }
    
    hideModal() {
        const modalOverlay = document.getElementById('modalOverlay');
        modalOverlay.classList.remove('show');
    }
    
    
    startNewRound() {
        this.reset();
    }
    
    celebrateCompletion() {
        // Add golden glow effect to all beads briefly
        const beads = document.querySelectorAll('.bead');
        beads.forEach((bead, index) => {
            setTimeout(() => {
                bead.style.boxShadow = '0 0 20px #FFD700, 0 0 30px #FFD700';
                setTimeout(() => {
                    bead.style.boxShadow = '';
                }, 200);
            }, index * 10);
        });
    }
    
    checkDeviceCapabilities() {
        // Check vibration support
        if (!navigator.vibrate) {
            const vibrateBtn = document.getElementById('vibrateBtn');
            vibrateBtn.style.display = 'none';
            this.vibrationEnabled = false;
        }
        
        // Check audio support
        if (!this.audioContext) {
            this.soundEnabled = false;
            this.updateSoundButton();
        }
    }
    
    handleResize() {
        // Recalculate bead positions if needed
        // This is mainly for orientation changes
        const malaCircle = document.getElementById('malaCircle');
        const rect = malaCircle.getBoundingClientRect();
        
        if (rect.width !== rect.height) {
            // Force re-layout if aspect ratio changed
            setTimeout(() => {
                window.location.reload();
            }, 100);
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const mala = new DigitalMala();
    
    // Add to global scope for debugging
    window.mala = mala;
    
    // Prevent zoom on double tap
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (event) => {
        const now = (new Date()).getTime();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
    
    // Add loading completion
    document.body.classList.add('loaded');
});

// Service Worker registration for PWA capabilities
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
