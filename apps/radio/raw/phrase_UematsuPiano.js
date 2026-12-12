// (method) phrase_UematsuPiano(t: any, b: any, m: any): void
function phrase_UematsuPiano(t, b, m) {
     const play = (n, s, d) => this.inst_Piano(this.N[n], t + s*b, d*b);
     const step = m % 4;
     if (step === 0) { play('D4', 0, 4); play('F4', 2, 2); play('E4', 3, 1); }
     if (step === 2) { play('A4', 0, 4); play('Bb4', 2, 1); play('A4', 3, 1); }
}

// Attach for debugging convenience (call with proper `this` context):
if (typeof window !== 'undefined') window.phrase_UematsuPiano = phrase_UematsuPiano;
