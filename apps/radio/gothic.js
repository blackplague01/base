import { AethelgardGothicSynth } from './src/AethelgardGothicSynth.js';

document.addEventListener('DOMContentLoaded', () => {
    const synth = new AethelgardGothicSynth();
    const instButtonsContainer = document.getElementById('instrument-buttons');
    const keyboard = document.getElementById('piano-keyboard');
    const activeNoteDisplay = document.getElementById('active-note-display');
    const polyphonyCounter = document.getElementById('polyphony-counter');
    const volumeSlider = document.getElementById('synth-volume');
    const volumeVal = document.getElementById('synth-volume-val');
    const btnDemoToccata = document.getElementById('btn-demo-toccata');
    const btnDemoHarpsichord = document.getElementById('btn-demo-harpsichord');

    // 1. Gera botões de seleção de instrumentos
    Object.values(synth.instruments).forEach(inst => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn-inst ${inst.id === synth.currentInstrument ? 'active' : ''}`;
        btn.innerHTML = `<span>${inst.icone}</span> <span>${inst.name}</span>`;
        btn.addEventListener('click', () => {
            synth.setInstrument(inst.id);
            document.querySelectorAll('.btn-inst').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeNoteDisplay.textContent = `TIMBRE: ${inst.name.toUpperCase()}`;
        });
        instButtonsContainer.appendChild(btn);
    });

    // 2. Mapeamento de 2 Oitavas de Piano (C3 a C5 · MIDI 48 a 72)
    // Notas brancas e teclas QWERTY correspondentes
    const whiteNotes = [
        { midi: 48, note: 'C3', key: 'a' },
        { midi: 50, note: 'D3', key: 's' },
        { midi: 52, note: 'E3', key: 'd' },
        { midi: 53, note: 'F3', key: 'f' },
        { midi: 55, note: 'G3', key: 'g' },
        { midi: 57, note: 'A3', key: 'h' },
        { midi: 59, note: 'B3', key: 'j' },
        { midi: 60, note: 'C4', key: 'k' },
        { midi: 62, note: 'D4', key: 'l' },
        { midi: 64, note: 'E4', key: 'ç' },
        { midi: 65, note: 'F4', key: ';' },
        { midi: 67, note: 'G4', key: '/' },
        { midi: 69, note: 'A4', key: 'z' },
        { midi: 71, note: 'B4', key: 'x' },
        { midi: 72, note: 'C5', key: 'c' }
    ];

    // Notas pretas associadas às brancas correspondentes
    const blackNotes = [
        { midi: 49, note: 'C#3', key: 'w', whiteIndex: 0 },
        { midi: 51, note: 'D#3', key: 'e', whiteIndex: 1 },
        { midi: 54, note: 'F#3', key: 't', whiteIndex: 3 },
        { midi: 56, note: 'G#3', key: 'y', whiteIndex: 4 },
        { midi: 58, note: 'A#3', key: 'u', whiteIndex: 5 },
        { midi: 61, note: 'C#4', key: 'o', whiteIndex: 7 },
        { midi: 63, note: 'D#4', key: 'p', whiteIndex: 8 },
        { midi: 66, note: 'F#4', key: '[', whiteIndex: 10 },
        { midi: 68, note: 'G#4', key: ']', whiteIndex: 11 },
        { midi: 70, note: 'A#4', key: '\\', whiteIndex: 12 }
    ];

    const keyElementMap = new Map(); // midi -> element
    const charKeyMap = new Map();    // char -> { midi, element }

    // Renderiza teclas brancas
    whiteNotes.forEach((wn, idx) => {
        const keyDiv = document.createElement('div');
        keyDiv.className = 'white-key';
        keyDiv.dataset.midi = wn.midi;
        keyDiv.innerHTML = `
            <span class="key-label">${wn.note}</span>
            <span class="key-hint">[${wn.key.toUpperCase()}]</span>
        `;
        keyDiv.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            triggerNote(wn.midi, keyDiv);
        });

        keyboard.appendChild(keyDiv);
        keyElementMap.set(wn.midi, keyDiv);
        charKeyMap.set(wn.key.toLowerCase(), { midi: wn.midi, element: keyDiv });
    });

    // Renderiza teclas pretas com posicionamento preciso
    const whiteKeyWidth = 52;
    blackNotes.forEach(bn => {
        const keyDiv = document.createElement('div');
        keyDiv.className = 'black-key';
        keyDiv.dataset.midi = bn.midi;
        const leftPos = (bn.whiteIndex * whiteKeyWidth) + (whiteKeyWidth - 16);
        keyDiv.style.left = `${leftPos}px`;
        keyDiv.innerHTML = `
            <span class="key-label">${bn.note}</span>
            <span class="key-hint">[${bn.key.toUpperCase()}]</span>
        `;
        keyDiv.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            triggerNote(bn.midi, keyDiv);
        });

        keyboard.appendChild(keyDiv);
        keyElementMap.set(bn.midi, keyDiv);
        charKeyMap.set(bn.key.toLowerCase(), { midi: bn.midi, element: keyDiv });
    });

    function triggerNote(midiPitch, element) {
        synth.ensureAudio();
        synth.playNote(midiPitch, 2.0, 0.8);

        if (element) {
            element.classList.add('active');
            setTimeout(() => element.classList.remove('active'), 250);
        }

        const noteObj = [...whiteNotes, ...blackNotes].find(n => n.midi === midiPitch);
        activeNoteDisplay.textContent = `NOTA: ${noteObj ? noteObj.note : midiPitch} (MIDI ${midiPitch})`;
        updatePolyphonyUI();
    }

    function updatePolyphonyUI() {
        if (polyphonyCounter && synth.activeEnvelopes) {
            polyphonyCounter.textContent = `Vozes: ${synth.activeEnvelopes.length} / ${synth.maxPolyphony}`;
        }
    }

    setInterval(updatePolyphonyUI, 300);

    // Mapeamento de Teclado QWERTY físico
    window.addEventListener('keydown', (e) => {
        if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        const char = e.key.toLowerCase();
        if (charKeyMap.has(char)) {
            e.preventDefault();
            const { midi, element } = charKeyMap.get(char);
            triggerNote(midi, element);
        }
    });

    // Controle de volume
    volumeSlider.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        synth.setVolume(v);
        volumeVal.textContent = `${Math.round(v * 100)}%`;
    });

    // Botões de Demonstração
    btnDemoToccata.addEventListener('click', () => {
        activeNoteDisplay.textContent = 'EXECUTANDO: TOCCATA DO VAZIO (RE MENOR)';
        synth.playDemoToccata();
    });

    btnDemoHarpsichord.addEventListener('click', () => {
        activeNoteDisplay.textContent = 'EXECUTANDO: CRAVO & CELLO (LA MENOR)';
        synth.playDemoHarpsichord();
    });
});
