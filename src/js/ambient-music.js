
/* ambient-music.js
   Soft dreamy piano + tiny bell background melody.
   Starts only after the visitor presses Sound On.
*/

export function initAmbientMusic() {
    const buttons = document.querySelectorAll('[data-music-toggle]');

    if (!buttons.length) return;

    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
        buttons.forEach(button => {
            button.disabled = true;
            button.textContent = 'Audio unavailable';
        });
        return;
    }

    let audioContext = null;
    let masterGain = null;
    let musicTimer = null;
    let noteIndex = 0;
    let isPlaying = false;

    // A gentle, dreamy progression in C major.
    const melody = [
        72, 76, 79, 76,
        74, 77, 81, 77,
        71, 74, 79, 74,
        72, 76, 79, 84
    ];

    const bassNotes = [
        48, 48, 55, 55,
        45, 45, 52, 52,
        43, 43, 50, 50,
        48, 48, 55, 55
    ];

    function frequency(note) {
        return 440 * Math.pow(2, (note - 69) / 12);
    }

    function createAudio() {
        if (audioContext) return;

        audioContext = new AudioContextClass();

        masterGain = audioContext.createGain();
        masterGain.gain.value = 0;

        masterGain.connect(audioContext.destination);
    }

    function playNote(note, startTime, duration, volume, type = 'sine') {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(
            frequency(note),
            startTime
        );

        envelope.gain.setValueAtTime(0.0001, startTime);
        envelope.gain.exponentialRampToValueAtTime(
            volume,
            startTime + 0.04
        );
        envelope.gain.exponentialRampToValueAtTime(
            0.0001,
            startTime + duration
        );

        oscillator.connect(envelope);
        envelope.connect(masterGain);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.05);
    }

    function playNextStep() {
        if (!isPlaying || !audioContext) return;

        const now = audioContext.currentTime;

        const melodyNote = melody[noteIndex];
        const bassNote = bassNotes[noteIndex];

        // Soft piano-like main note.
        playNote(
            melodyNote,
            now,
            1.8,
            0.055,
            'sine'
        );

        // Delicate high bell accent on selected notes.
        if (noteIndex % 4 === 0) {
            playNote(
                melodyNote + 12,
                now + 0.08,
                2.4,
                0.018,
                'sine'
            );
        }

        // Very quiet warm bass underneath.
        if (noteIndex % 2 === 0) {
            playNote(
                bassNote,
                now,
                2.2,
                0.025,
                'triangle'
            );
        }

        noteIndex = (noteIndex + 1) % melody.length;
    }

    async function startMusic() {
        createAudio();

        await audioContext.resume();

        isPlaying = true;

        masterGain.gain.cancelScheduledValues(
            audioContext.currentTime
        );

        masterGain.gain.setTargetAtTime(
            0.55,
            audioContext.currentTime,
            1.2
        );

        playNextStep();

        musicTimer = window.setInterval(
            playNextStep,
            480
        );

        updateButtons();
    }

    function stopMusic() {
        isPlaying = false;

        if (musicTimer) {
            window.clearInterval(musicTimer);
            musicTimer = null;
        }

        if (audioContext && masterGain) {
            masterGain.gain.cancelScheduledValues(
                audioContext.currentTime
            );

            masterGain.gain.setTargetAtTime(
                0.0001,
                audioContext.currentTime,
                0.25
            );
        }

        updateButtons();
    }

    function updateButtons() {
        buttons.forEach(button => {
            button.setAttribute(
                'aria-pressed',
                String(isPlaying)
            );

            const label = button.querySelector('[data-music-label]');

            if (label) {
                label.textContent = isPlaying
                    ? 'Sound On'
                    : 'Sound Off';
            }

            button.classList.toggle('is-playing', isPlaying);
        });
    }

    buttons.forEach(button => {
        button.addEventListener('click', async () => {
            if (isPlaying) {
                stopMusic();
            } else {
                try {
                    await startMusic();
                } catch (error) {
                    console.warn('Could not start background music:', error);
                    stopMusic();
                }
            }
        });
    });

    // Pause while the browser tab is hidden.
    document.addEventListener('visibilitychange', () => {
        if (!audioContext || !isPlaying) return;

        if (document.hidden) {
            audioContext.suspend();
        } else {
            audioContext.resume();
        }
    });

    updateButtons();
}
