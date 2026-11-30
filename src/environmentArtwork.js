import { TILE_SIZE } from "./constants.js";
import { decorationTypes } from "./data/environmentDecorations.js";

// Transparent, cached tile-sized artwork. No collision or gameplay state.
export function createDecorationRenderer(ctx) {
  const cache = new Map();
  function sprite(type, variant) {
    const key = type + ":" + variant;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TILE_SIZE;
    const c = canvas.getContext("2d");
    c.scale(TILE_SIZE / 48, TILE_SIZE / 48);
    const oval = (x,y,rx,ry,color) => {
      c.fillStyle=color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
    };
    const blade = (x,y,dx,h,color) => {
      c.fillStyle=color; c.beginPath(); c.moveTo(x-1.5,y);
      c.quadraticCurveTo(x+dx*.3,y-h*.65,x+dx,y-h);
      c.quadraticCurveTo(x+dx*.65,y-h*.35,x+1.5,y); c.fill();
    };
    const shift = [-5,3,-2,5][variant];
    if (type === "shortGrass") {
      for (const [x,y] of [[15+shift,31],[29-shift,36]]) {
        blade(x,y,-5,7,"#559b59"); blade(x,y,1,10,"#438e50");
        blade(x,y,6,6,"#a0d99a");
      }
    } else if (type === "wildflowers") {
      const petal = ["#fff4cf","#f5d45e","#c9a5e8","#efb4c2"][variant];
      for (const [x,y] of [[17+shift,27],[28,34],[32-shift,22]]) {
        blade(x,y+7,0,9,"#488e50"); blade(x,y+7,-4,4,"#69a85b");
        for (let i=0;i<5;i++) {
          const a=i*Math.PI*2/5;
          oval(x+Math.cos(a)*2.5,y+Math.sin(a)*2.5,1.8,1.8,petal);
        }
        oval(x,y,1.4,1.4,"#b88a42");
      }
    } else if (type === "flowerBed") {
      c.fillStyle="#927b55"; c.fillRect(4,9,40,30);
      c.fillStyle="#66543c"; c.fillRect(7,12,34,24);
      const petal=["#f5d45e","#f2e8d1","#dca0c4"][variant];
      for(let row=0;row<2;row++)for(let col=0;col<4;col++){
        const x=12+col*8,y=17+row*12;
        oval(x,y+3,4,3,"#518b4c");
        for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval(x+Math.cos(a)*2.4,y+Math.sin(a)*2.4,1.8,1.8,petal);}
        oval(x,y,1.3,1.3,"#b88a42");
      }
    } else if (type === "gardenEdging") {
      c.save();c.translate(24,24);c.rotate(variant*Math.PI/2);c.translate(-24,-24);
      c.fillStyle="#76583b";c.fillRect(0,21,48,5);
      c.fillStyle="#ad8755";c.fillRect(0,20,48,3);
      for(const x of [3,19,35]){c.fillStyle="#795b3b";c.fillRect(x,16,5,12);c.fillStyle="#c4a16b";c.fillRect(x,16,5,3);}
      c.restore();
    } else if (type === "smallStone") {
      const x=24+shift,y=32;
      oval(x,y+2,8,3,"rgba(55,83,53,0.16)");
      oval(x,y,7+variant,4+variant*.5,"#84958a");
      oval(x-2,y-1.5,4,2,"#b4bfb0");
      if (variant===2) oval(x+10,y+3,3,2,"#9da99c");
    } else if (type === "lowShrub") {
      const x=24+shift,y=32;
      oval(x,y+3,12,4,"rgba(55,83,53,0.16)");
      oval(x-6,y,6,5,"#49874e"); oval(x+6,y,6,5,"#49874e");
      oval(x,y-4,8,7,"#599b54"); oval(x-3,y-6,4,3,"#80b76a");
      if (variant===1) oval(x+4,y-4,2,2,"#e9d9a2");
    }
    cache.set(key,canvas);
    return canvas;
  }
  return function drawDecoration(decoration, px, py) {
    const {type,variant}=decoration;
    if (!Object.hasOwn(decorationTypes,type) || !Number.isInteger(variant) ||
        variant<0 || variant>=decorationTypes[type].variants) return;
    ctx.drawImage(sprite(type,variant),px,py);
  };
}
