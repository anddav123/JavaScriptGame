import { TILE_SIZE } from "./constants.js";

export function createWorldObjectRenderer({
  canvas,
  ctx,
  worldToScreenX,
  worldToScreenY,
  clamp,
  drawRoundedRect,
  drawText
}) {
  function isOffscreen(px, py, width = TILE_SIZE, height = TILE_SIZE) {
    return px + width < 0 || py + height < 0 || px > canvas.width || py > canvas.height;
  }

  function drawTrigger(trigger) {
    const px = worldToScreenX(trigger.x);
    const py = worldToScreenY(trigger.y);

    if (isOffscreen(px, py)) {
      return;
    }

    if (trigger.kind.startsWith("cave")) {
      ctx.fillStyle = "rgba(24, 19, 20, 0.24)";
      ctx.beginPath();
      ctx.ellipse(px + 24, py + 40, 21, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#5f6260";
      ctx.beginPath();
      ctx.moveTo(px + 5, py + 40);
      ctx.lineTo(px + 9, py + 24);
      ctx.quadraticCurveTo(px + 12, py + 9, px + 26, py + 7);
      ctx.quadraticCurveTo(px + 40, py + 10, px + 43, py + 25);
      ctx.lineTo(px + 46, py + 40);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#363a3d";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#2d3134";
      ctx.beginPath();
      ctx.moveTo(px + 14, py + 40);
      ctx.lineTo(px + 16, py + 27);
      ctx.quadraticCurveTo(px + 24, py + 14, px + 33, py + 27);
      ctx.lineTo(px + 36, py + 40);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#111314";
      ctx.beginPath();
      ctx.moveTo(px + 18, py + 40);
      ctx.lineTo(px + 19, py + 30);
      ctx.quadraticCurveTo(px + 24, py + 22, px + 30, py + 30);
      ctx.lineTo(px + 32, py + 40);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(210, 219, 198, 0.2)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 12, py + 24);
      ctx.lineTo(px + 20, py + 16);
      ctx.moveTo(px + 34, py + 17);
      ctx.lineTo(px + 39, py + 28);
      ctx.stroke();

      drawRoundedRect(px + 8, py + 38, 36, 5, 0, "#3f443f");
      return;
    }

    drawRoundedRect(px + 8, py + 29, TILE_SIZE - 16, 13, 0, "#8b5f3d", "#4e2d1f");
    drawRoundedRect(px + 11, py + 32, TILE_SIZE - 22, 3, 0, "rgba(255, 221, 166, 0.22)");
    drawRoundedRect(px + 11, py + 38, TILE_SIZE - 22, 2, 0, "rgba(55, 32, 20, 0.28)");

    ctx.strokeStyle = "rgba(55, 32, 20, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 15, py + 35);
    ctx.lineTo(px + TILE_SIZE - 15, py + 35);
    ctx.moveTo(px + 15, py + 39);
    ctx.lineTo(px + TILE_SIZE - 15, py + 39);
    ctx.stroke();
  }

  function drawSign(sign) {
    const px = worldToScreenX(sign.x);
    const py = worldToScreenY(sign.y);
    if (isOffscreen(px, py)) return;

    drawRoundedRect(px + 22, py + 24, 5, 21, 0, "#6d4b2f", "#4e2d1f");
    drawRoundedRect(px + 10, py + 10, 28, 18, 0, "#b8834f", "#5b3723");
    drawRoundedRect(px + 13, py + 13, 22, 3, 0, "rgba(255, 222, 164, 0.3)");
    drawRoundedRect(px + 13, py + 23, 22, 3, 0, "rgba(73, 43, 25, 0.22)");

    ctx.strokeStyle = "rgba(73, 43, 25, 0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 16, py + 19);
    ctx.lineTo(px + 32, py + 19);
    ctx.stroke();

    drawText("!", px + 24, py + 24, { align: "center", font: "12px 'Press Start 2P'", color: "#fff1cd" });
  }

  function drawFurniture(furniture) {
    const px = worldToScreenX(furniture.x);
    const py = worldToScreenY(furniture.y);
    const width = (furniture.width || 1) * TILE_SIZE;
    const height = (furniture.height || 1) * TILE_SIZE;

    if (isOffscreen(px, py, width, height)) return;

    ctx.fillStyle = "rgba(45, 27, 20, 0.24)";
    ctx.beginPath();
    ctx.ellipse(px + width / 2, py + height - 7, Math.max(14, width / 2 - 7), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (furniture.type === "planter") {
      drawRoundedRect(px+5,py+17,width-10,23,3,"#a17b52","#6e5035");
      drawRoundedRect(px+8,py+12,width-16,19,3,"#66543c","#c09a68");
      for(let i=0;i<5;i++){
        const x=px+12+i*6,y=py+19+(i%2)*5;
        ctx.fillStyle="#52874c";ctx.beginPath();ctx.ellipse(x,y+3,5,4,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=["#f5d45e","#e7b1dd","#fff4cf"][i%3];ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();
      }
      return;
    }
    if (furniture.type === "noticeboard") {
      for(const x of [px+9,px+width-14])drawRoundedRect(x,py+12,5,31,1,"#79583b");
      drawRoundedRect(px+4,py+5,width-8,28,3,"#936d43","#60442e");
      for(const [x,y] of [[10,11],[25,14]]){ctx.fillStyle="#f0dfb9";ctx.fillRect(px+x,py+y,11,13);ctx.fillStyle="#a48d6d";for(let i=0;i<3;i++)ctx.fillRect(px+x+2,py+y+3+i*3,7,1);}
      return;
    }
    if (furniture.type === "crate") {
      drawRoundedRect(px+5,py+17,23,24,2,"#a77b4b","#63462e");
      drawRoundedRect(px+22,py+7,21,23,2,"#b58a58","#63462e");
      ctx.strokeStyle="#765237";ctx.lineWidth=3;
      for(const [x,y] of [[5,17],[22,7]]){ctx.beginPath();ctx.moveTo(px+x+3,py+y+3);ctx.lineTo(px+x+18,py+y+19);ctx.stroke();}
      return;
    }
    if (furniture.type === "barrel") {
      drawRoundedRect(px+10,py+10,28,32,9,"#a77b4b","#63462e");
      for(const y of [19,33])drawRoundedRect(px+10,py+y,28,4,1,"#68665d");
      ctx.fillStyle="#bd9865";ctx.beginPath();ctx.ellipse(px+24,py+12,13,6,0,0,Math.PI*2);ctx.fill();
      return;
    }
    if (furniture.type === "well") {
      const x=px+width/2,y=py+height/2;
      for(const [dy,rx,ry,color] of [[6,20,17,"#68695f"],[0,20,17,"#a8a79a"],[0,14,11,"#4e777e"],[-2,11,7,"#79a9b2"]]){
        ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y+dy,rx,ry,0,0,Math.PI*2);ctx.fill();
      }
      ctx.strokeStyle="#77796e";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(x,y+4,19,16,0,0,Math.PI);ctx.stroke();
      ctx.strokeStyle="#b8dce0";ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(x-2,y-2,7,3,0,Math.PI*.15,Math.PI*.85);ctx.stroke();
      ctx.strokeStyle="#77796e";ctx.lineWidth=1.5;
      for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(x+14*Math.cos(a),y+11*Math.sin(a));ctx.lineTo(x+20*Math.cos(a),y+17*Math.sin(a));ctx.stroke();}
      return;
    }
    if (furniture.type === "bench") {
      drawRoundedRect(px+7,py+10,width-14,8,2,"#765237","#503a28");
      drawRoundedRect(px+7,py+20,width-14,13,2,"#b38a55","#765237");
      for(const x of [px+10,px+width-14])drawRoundedRect(x,py+30,4,8,1,"#63462e");
      return;
    }
    if (furniture.type === "bed") {
      drawRoundedRect(px + 5, py + 6, width - 10, height - 13, 7, "#7a5434", "#4e2d1f");
      drawRoundedRect(px + 10, py + 10, width - 20, 17, 6, "#fff1cd", "#c8a46a");
      drawRoundedRect(px + 10, py + 27, width - 20, height - 39, 5, "#4f9fd8", "#2f5f83");
      drawRoundedRect(px + 14, py + 34, width - 28, 6, 0, "rgba(255, 255, 255, 0.24)");
      return;
    }

    if (furniture.type === "shelf") {
      drawRoundedRect(px + 4, py + 5, width - 8, height - 10, 4, "#7a5434", "#4e2d1f");
      drawRoundedRect(px + 8, py + 12, width - 16, 5, 0, "#4e2d1f");
      drawRoundedRect(px + 8, py + height - 19, width - 16, 5, 0, "#4e2d1f");

      const bookColors = ["#c8553d", "#3d8f6f", "#f0c15f", "#4d9a63", "#7f4f9f"];
      for (let i = 0; i < Math.floor((width - 16) / 8); i += 1) {
        const bookX = px + 10 + i * 8;
        drawRoundedRect(bookX, py + 18, 5, height - 37, 0, bookColors[i % bookColors.length]);
      }
      return;
    }

    if (furniture.type === "cabinet") {
      drawRoundedRect(px + 7, py + 4, width - 14, height - 8, 5, "#8b5f3d", "#4e2d1f");
      ctx.strokeStyle = "rgba(78, 45, 31, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + width / 2, py + 8);
      ctx.lineTo(px + width / 2, py + height - 10);
      ctx.stroke();
      drawRoundedRect(px + width / 2 - 8, py + height / 2, 4, 4, 0, "#f0c15f");
      drawRoundedRect(px + width / 2 + 4, py + height / 2, 4, 4, 0, "#f0c15f");
      drawRoundedRect(px + 12, py + 9, width - 24, 5, 0, "rgba(255, 221, 166, 0.2)");
      return;
    }

    if (furniture.type === "table" || furniture.type === "mapTable") {
      drawRoundedRect(px + 10, py + 29, 7, height - 36, 0, "#5b3723");
      drawRoundedRect(px + width - 17, py + 29, 7, height - 36, 0, "#5b3723");
      drawRoundedRect(px + 5, py + 11, width - 10, 23, 5, "#9c6644", "#4e2d1f");
      drawRoundedRect(px + 9, py + 15, width - 18, 5, 0, "rgba(255, 221, 166, 0.28)");

      if (furniture.type === "mapTable") {
        drawRoundedRect(px + 18, py + 17, width - 36, 11, 1, "#e8d6aa", "#7a5434");
        ctx.strokeStyle = "rgba(64, 92, 76, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 22, py + 24);
        ctx.quadraticCurveTo(px + width / 2, py + 14, px + width - 24, py + 23);
        ctx.stroke();
      } else {
        drawRoundedRect(px + width - 22, py + 17, 8, 9, 3, "#c8e6f5", "#4f6f7c");
      }
      return;
    }

    if (furniture.type === "stove") {
      drawRoundedRect(px + 9, py + 6, width - 18, height - 13, 5, "#4a4f50", "#242829");
      drawRoundedRect(px + 14, py + 14, width - 28, 13, 4, "#262b2c", "#111314");
      drawRoundedRect(px + 16, py + height - 24, width - 32, 11, 3, "#5f6260", "#242829");
      drawRoundedRect(px + width / 2 - 5, py + 2, 10, 12, 2, "#363a3d", "#1f2224");
      ctx.strokeStyle = "rgba(255, 241, 205, 0.24)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 17, py + 19);
      ctx.lineTo(px + width - 17, py + 19);
      ctx.stroke();
      return;
    }

    const cols = furniture.width || 1;
    const rows = furniture.height || 1;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const crateX = px + x * TILE_SIZE + 7;
        const crateY = py + y * TILE_SIZE + 6;
        drawRoundedRect(crateX, crateY, TILE_SIZE - 14, TILE_SIZE - 12, 3, "#b8834f", "#5b3723");
        ctx.strokeStyle = "rgba(91, 55, 35, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(crateX + 4, crateY + 4);
        ctx.lineTo(crateX + TILE_SIZE - 18, crateY + TILE_SIZE - 16);
        ctx.moveTo(crateX + TILE_SIZE - 18, crateY + 4);
        ctx.lineTo(crateX + 4, crateY + TILE_SIZE - 16);
        ctx.stroke();
      }
    }
  }

  function drawNatureObject(nature) {
    const px = worldToScreenX(nature.x);
    const py = worldToScreenY(nature.y);
    const width = (nature.width || 1) * TILE_SIZE;
    const height = (nature.height || 1) * TILE_SIZE;

    if (isOffscreen(px, py - TILE_SIZE * 1.5, width, height + TILE_SIZE * 1.5)) return;

    ctx.fillStyle = "rgba(45, 27, 20, 0.2)";
    ctx.beginPath();
    ctx.ellipse(px + width / 2, py + height - 7, Math.max(12, width / 2 - 5), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (nature.type === "tree") {
      const trunkX = px + width / 2 - 9;
      const trunkY = py + height - 44;
      drawRoundedRect(trunkX, trunkY, 18, 37, 3, "#8b5f3d", "#5b3723");
      ctx.strokeStyle = "rgba(91, 55, 35, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trunkX + 6, trunkY + 5);
      ctx.lineTo(trunkX + 5, trunkY + 33);
      ctx.moveTo(trunkX + 12, trunkY + 9);
      ctx.lineTo(trunkX + 13, trunkY + 34);
      ctx.stroke();

      const leafY = py + height - 75;
      const clusters = [
        [width / 2, -4, 30, "#2f8f55"],
        [width / 2 - 20, 10, 25, "#3fa761"],
        [width / 2 + 20, 10, 25, "#347f4d"],
        [width / 2 - 7, 23, 26, "#4eb66c"],
        [width / 2 + 11, 27, 22, "#3a9a5a"]
      ];

      for (const [cx, cy, radius, color] of clusters) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px + cx, leafY + cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(216, 246, 157, 0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + width / 2 - 12, leafY + 6, 10, Math.PI * 0.8, Math.PI * 1.35);
      ctx.arc(px + width / 2 + 12, leafY + 15, 9, Math.PI * 1.05, Math.PI * 1.55);
      ctx.stroke();
      return;
    }

    if (nature.type === "bush") {
      const centerX = 24;
      const centerY = 24;
      const midLeaves = [
        [-12, -8, 12], [2, -13, 14], [14, -5, 12],
        [12, 8, 12], [-2, 10, 14], [-15, 4, 12],
        [0, 0, 17]
      ];
      const highlights = [
        [-14, -14, 4, 7, -0.55, "#4eb66c"],
        [2, -18, 4, 7, 0.65, "#347f4d"],
        [16, -9, 4, 7, 0.75, "#4eb66c"],
        [-17, 4, 4, 7, 1.15, "#347f4d"],
        [2, 7, 4, 7, -0.2, "#3fa761"],
        [14, 9, 3, 5, 0.75, "#4eb66c"],
        [-4, -3, 3, 5, 0.2, "#347f4d"]
      ];

      ctx.save();
      ctx.translate(px, py + height - TILE_SIZE);
      ctx.scale(width / TILE_SIZE, height / TILE_SIZE);
      ctx.beginPath();
      ctx.rect(-4, -4, TILE_SIZE + 8, TILE_SIZE + 2);
      ctx.clip();

      ctx.fillStyle = "#2f8f55";
      ctx.beginPath();
      ctx.arc(centerX - 2, centerY + 4, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#3fa761";
      for (const [x, y, radius] of midLeaves) {
        ctx.beginPath();
        ctx.arc(centerX + x, centerY + y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const [x, y, radiusX, radiusY, rotation, color] of highlights) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(centerX + x, centerY + y, radiusX, radiusY, rotation, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return;
    }

    if (nature.type === "flowers") {
      ctx.strokeStyle = "#2f8f55";
      ctx.lineWidth = 2;
      const blooms = [
        [12, 30, "#f5c542"],
        [22, 24, "#f08ab5"],
        [33, 31, "#ffffff"],
        [38, 22, "#f5c542"],
        [17, 38, "#9fd7ff"]
      ];

      for (const [x, y, color] of blooms) {
        ctx.beginPath();
        ctx.moveTo(px + x, py + y + 7);
        ctx.lineTo(px + x, py + y);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px + x, py + y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    drawRoundedRect(px + 9, py + 24, width - 18, height - 30, 8, "#3fa761", "#2f8f55");
  }

  const townStyles = {
    "New Town Shop": ["#f0dfbd","#a94e39","#74382c","tile","#714d35","Shop"],
    "Sunmeadow Field Station": ["#e5dfc5","#587c59","#354f3d","tile","#5b4936","Ranger"],
    "New Town Cottage": ["#eee0c4","#c4a35e","#92713e","thatch","#6c5941",""],
    "Supply Shed": ["#a87b50","#817052","#514638","wood","#63462e",""],
    "East Gatehouse": ["#e2d3b4","#a34d3e","#69382e","tile","#624632","Gate"]
  };
  const townArtwork = new Map();
  function drawTownBuilding(building, px, py, width, height) {
    const style=townStyles[building.name];
    const doorOffset=building.door.x-building.x;
    const doorRow=building.door.y-building.y;
    const key=[building.name,width,height,doorOffset,doorRow].join(":");
    if(!townArtwork.has(key)){
      const image=document.createElement("canvas");
      image.width=width; image.height=height;
      const c=image.getContext("2d");
      const [wall,roof,dark,material,trim,sign]=style;
      const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      const line=(x,y,X,Y,color,w=2)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
      const base=height-5, eave=Math.round(height*.45), dx=doorOffset*TILE_SIZE+11, dy=doorRow*TILE_SIZE+6;
      rect(8,base-3,width-12,8,"rgba(40,35,24,.22)");
      rect(7,eave-4,width-14,base-eave+4,trim);
      rect(11,eave,width-22,base-eave-4,wall);
      if(material==="wood"){
        for(let x=14;x<width-10;x+=11)line(x,eave,x,base-4,"#805b3e",1);
      }else{
        rect(11,base-14,width-22,10,"#8d8b7e");
        for(let x=12;x<width-12;x+=15)line(x,base-14,x,base-4,"#686b62",1);
      }
      for(const x of [9,width-14])rect(x,eave,5,base-eave,trim);
      rect(9,eave,width-18,5,trim);
      // Broad pitched roof with ridge and distinct surface treatments.
      rect(3,5,width-6,eave-2,dark);
      rect(6,8,width-12,eave-9,roof);
      rect(6,8,width-12,5,dark);
      if(material==="tile"){
        for(let y=17;y<eave-3;y+=9){
          line(7,y,width-7,y,dark,1.5);
          for(let x=10+(Math.floor(y/9)%2)*8;x<width-9;x+=16)line(x,y-7,x,y,dark,1);
        }
      }else if(material==="thatch"){
        for(let x=9;x<width-8;x+=4)line(x,14,x+2,eave-3,x%3===0?"#e1c47e":"#a98848",1.5);
      }else{
        for(let x=12;x<width-8;x+=12)line(x,13,x,eave-3,dark,1.5);
      }
      rect(3,eave-3,width-6,5,dark);
      // Windows stay clear of the actual doorway.
      for(const x of [22,width-46]){
        if(x+24>dx-4&&x<dx+30)continue;
        const y=eave+12;
        rect(x-3,y-3,30,27,trim);
        rect(x,y,24,21,material==="wood"?"#62513e":"#9fc6cb");
        line(x+12,y,x+12,y+21,trim);line(x,y+10,x+24,y+10,trim);
        if(building.name==="New Town Cottage"){
          rect(x-9,y,5,21,"#68805a");rect(x+28,y,5,21,"#68805a");
        }
      }
      rect(dx-3,dy-3,32,45,trim);
      rect(dx,dy,26,42,building.name==="Sunmeadow Field Station"?"#496b4c":"#805537");
      line(dx+13,dy+3,dx+13,dy+39,trim);
      rect(dx+19,dy+23,3,4,"#e4bd69");
      if(sign){
        c.font="bold 11px sans-serif";c.textAlign="center";c.textBaseline="middle";
        const sw=Math.max(40,c.measureText(sign).width+16);
        rect(width/2-sw/2,eave+2,sw,15,trim);
        rect(width/2-sw/2+2,eave+4,sw-4,11,"#f1dfb6");
        c.fillStyle=trim;c.fillText(sign,width/2,eave+9);
      }
      if(building.name==="New Town Cottage"){
        rect(width-31,7,17,22,"#8a7969");rect(width-33,5,21,5,"#625b51");
      }
      if(building.name==="East Gatehouse"){
        for(const x of [7,width-20])rect(x,eave+5,13,base-eave-5,"#929184");
      }
      townArtwork.set(key,image);
    }
    ctx.drawImage(townArtwork.get(key),px,py);
  }

  function drawBuilding(building, distinctive = false) {
    const px = worldToScreenX(building.x);
    const py = worldToScreenY(building.y);
    const width = building.width * TILE_SIZE;
    const height = building.height * TILE_SIZE;
    const doorX = building.door ? worldToScreenX(building.door.x) + 11 : px + width / 2 - 13;
    const doorY = building.door ? worldToScreenY(building.door.y) + 6 : py + height - 48;
    const wallColor = building.wallColor || "#f3d49a";
    const trimColor = building.trimColor || "#6d4b2f";
    const roofColor = building.roofColor || "#b93c2f";
    const roofTrimColor = building.roofTrimColor || "#6d2d24";

    if (isOffscreen(px, py, width, height)) return;
    if(distinctive && Object.hasOwn(townStyles,building.name) && building.door){
      drawTownBuilding(building,px,py,width,height);
      return;
    }

    drawRoundedRect(px + 10, py + height - 10, width - 20, 8, 0, "rgba(45, 27, 20, 0.22)");
    drawRoundedRect(px + 6, py + 22, width - 12, height - 28, 0, wallColor, trimColor);

    ctx.strokeStyle = "rgba(109, 75, 47, 0.28)";
    ctx.lineWidth = 2;
    for (let y = py + 38; y < py + height - 14; y += 14) {
      ctx.beginPath();
      ctx.moveTo(px + 9, y);
      ctx.lineTo(px + width - 9, y + ((y / 14) % 2 === 0 ? 1 : -1));
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(255, 244, 198, 0.28)";
    ctx.fillRect(px + 13, py + 28, width - 26, 7);
    ctx.fillStyle = "rgba(92, 55, 35, 0.14)";
    ctx.fillRect(px + 9, py + height - 24, width - 18, 10);

    drawRoundedRect(px + 6, py + 6, width - 12, 34, 0, roofColor, roofTrimColor);

    ctx.strokeStyle = "rgba(255, 215, 141, 0.34)";
    ctx.lineWidth = 3;
    for (let x = px + 14; x < px + width - 18; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, py + 10);
      ctx.lineTo(x + 16, py + 36);
      ctx.stroke();
    }

    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 32);
    ctx.lineTo(px + width / 2, py + 2);
    ctx.lineTo(px + width - 8, py + 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = roofTrimColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 221, 151, 0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 19, py + 30);
    ctx.lineTo(px + width / 2, py + 9);
    ctx.lineTo(px + width - 19, py + 30);
    ctx.stroke();

    drawRoundedRect(doorX, doorY, 26, 42, 0, "#845535", "#4e2d1f");
    ctx.strokeStyle = "rgba(78, 45, 31, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(doorX + 13, doorY + 4);
    ctx.lineTo(doorX + 13, doorY + 38);
    ctx.moveTo(doorX + 4, doorY + 18);
    ctx.lineTo(doorX + 22, doorY + 18);
    ctx.stroke();
    drawRoundedRect(doorX + 18, doorY + 22, 4, 4, 0, "#f0c15f");

    const windowXs = width < 144 ? [px + width - 46] : [px + 22, px + width - 46];
    for (const windowX of windowXs) {
      drawRoundedRect(windowX, py + 54, 24, 22, 0, "#9fd7ff", "#4f6f7c");
      ctx.strokeStyle = "rgba(47, 77, 89, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(windowX + 12, py + 55);
      ctx.lineTo(windowX + 12, py + 75);
      ctx.moveTo(windowX + 1, py + 65);
      ctx.lineTo(windowX + 23, py + 65);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      ctx.fillRect(windowX + 4, py + 57, 7, 5);
    }

    const signText = typeof building.sign === "string" ? building.sign.trim() : "";
    if (signText) {
      let signFontSize = 8;
      let signFont = `${signFontSize}px 'Press Start 2P'`;
      const maxSignWidth = Math.max(42, width - 28);
      const maxTextWidth = maxSignWidth - 12;
      ctx.font = signFont;
      let measuredTextWidth = ctx.measureText(signText).width;

      while (signFontSize > 5 && measuredTextWidth > maxTextWidth) {
        signFontSize -= 1;
        signFont = `${signFontSize}px 'Press Start 2P'`;
        ctx.font = signFont;
        measuredTextWidth = ctx.measureText(signText).width;
      }

      const signWidth = clamp(measuredTextWidth + 18, 42, maxSignWidth);
      drawRoundedRect(px + width / 2 - signWidth / 2, py + 36, signWidth, 16, 0, "#fff1cd", "#6d4b2f");

      ctx.save();
      ctx.translate(px + width / 2, py + 48);
      ctx.scale(Math.min(1, (signWidth - 12) / measuredTextWidth), 1);
      drawText(signText, 0, 0, { align: "center", font: signFont, color: "#6d4b2f" });
      ctx.restore();
    }
  }

  function drawWorldObjects(map) {
    for (const trigger of map.triggers || []) {
      drawTrigger(trigger);
    }

    for (const building of map.buildings || []) {
      drawBuilding(building, map.name === "New Town" && map.revision === 3);
    }

    for (const furniture of map.furniture || []) {
      drawFurniture(furniture);
    }

    for (const nature of map.nature || []) {
      drawNatureObject(nature);
    }

    for (const sign of map.signs || []) {
      drawSign(sign);
    }
  }

  return {
    drawBuilding,
    drawFurniture,
    drawNatureObject,
    drawSign,
    drawTrigger,
    drawWorldObjects
  };
}
