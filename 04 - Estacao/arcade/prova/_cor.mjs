import fs from "node:fs";
import { NES } from "jsnes";
import { PNG } from "pngjs";
const rom = fs.readFileSync("roms/homebrew/raven_teste.nes");
let buf=null; const nes=new NES({onFrame:b=>{buf=b;},emulateSound:false}); nes.loadROM(new Uint8Array(rom));
for (let i=0;i<121;i++) nes.frame();
const s=new Map();
for (let i=0;i<buf.length;i++){ const v=buf[i]; s.set(v,(s.get(v)||0)+1); }
console.log("valores u32 crus:", [...s.entries()].map(([v,c])=>`0x${v.toString(16).padStart(8,"0")} x${c}`).join(" | "));
const p = PNG.sync.read(fs.readFileSync("out/nes_frame120.png"));
const px=(x,y)=>{const i=(p.width*y+x)<<2; return [p.data[i],p.data[i+1],p.data[i+2]];};
console.log("PNG (0,0):", px(0,0), " (10,10):", px(10,10), " (11,10):", px(11,10));
