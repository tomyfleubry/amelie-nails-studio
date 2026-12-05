import { createPhotoPolish } from "./nail-polish.js?v=esmaltes-foto";
import { createNailColorPhotos } from "./nail-color-photos.js?v=esmaltes-foto";

(() => {
  const studio = document.querySelector("[data-nail-studio]");
  const canvas = studio.querySelector(".studio-canvas");
  const context = canvas.getContext("2d");
  const photo = studio.querySelector(".studio-photo");
  if (!context) return;

  const cropTop = 380;
  const originalColor = "#711b35";
  const palette = [
    ["Porcelana", "#fff4e5"], ["Crema", "#e8d1b8"], ["Rosa leche", "#f1c8cb"], ["Nude", "#cb9a86"],
    ["Durazno", "#eaa08b"], ["Coral", "#e76b67"], ["Tomate", "#d9373a"], ["Cereza", "#a42738"],
    ["Bordó", originalColor], ["Ciruela", "#56334c"], ["Frambuesa", "#b1346b"], ["Fucsia", "#d74687"],
    ["Lila", "#c5a6dc"], ["Violeta", "#8258ac"], ["Lavanda azul", "#929cdb"], ["Cielo", "#8ac1df"],
    ["Azul cobalto", "#315dcb"], ["Marino", "#233750"], ["Turquesa", "#4ab7b3"], ["Menta", "#add7bb"],
    ["Salvia", "#8ea78d"], ["Oliva", "#777d46"], ["Bosque", "#285f49"], ["Limón", "#d1d965"],
    ["Champán", "#dbc48b"], ["Mostaza", "#d7a645"], ["Terracota", "#a95b47"], ["Chocolate", "#683d34"],
    ["Café claro", "#9d786b"], ["Gris humo", "#87868d"], ["Noche", "#283039"], ["Negro tinta", "#1a191e"],
  ];

  const shapes = {
    almond: { name: "Almendrada", profile: [[.3, .88], [.54, 1], [.76, .78], [.94, .4], [1, .03]] },
    oval: { name: "Ovalada", profile: [[.3, .9], [.54, 1], [.76, .97], [.91, .81], [1.02, .55], [1.09, .03]] },
    square: { name: "Cuadrada", profile: [[.3, .9], [.57, .97], [.9, .97], [1.08, .96], [1.11, .85]] },
    softSquare: { name: "Cuadrada suave", profile: [[.3, .9], [.57, 1], [.86, .99], [1, .86], [1.07, .58]] },
    coffin: { name: "Bailarina", profile: [[.3, .9], [.59, 1], [.81, .88], [1.13, .63], [1.19, .52]] },
    pointed: { name: "Stiletto", profile: [[.3, .9], [.52, 1], [.77, .76], [1.03, .42], [1.27, .025]] },
  };

  const gems = {
    ivory: { name: "Marfil", color: "#e9d8b8", shape: "round" },
    rose: { name: "Rosa", color: "#e6a3b5", shape: "round" },
    gold: { name: "Dorada", color: "#d6aa57", shape: "round" },
    silver: { name: "Plateada", color: "#9baeb9", shape: "round" },
    opal: { name: "Ópalo", color: "#c7c3e5", shape: "drop" },
    crystal: { name: "Cristal", color: "#c0dce1", shape: "diamond" },
    heart: { name: "Corazón", color: "#dc6d96", shape: "heart" },
    star: { name: "Estrella", color: "#e0b663", shape: "star" },
    flower: { name: "Flor", color: "#eee0d1", shape: "flower" },
  };

  // Each outline follows a visible nail in the original 1600 × 2134 photograph.
  const contours = [
    [[410, 654], [546, 510], 61, "M379 622 C379 591 415 553 455 524 C493 498 534 497 551 509 C572 523 558 564 530 600 C499 642 458 675 423 672 C395 674 376 654 379 622Z"],
    [[626, 747], [786, 564], 62, "M602 725 C590 693 629 642 667 606 C704 571 742 552 770 555 C795 556 807 573 797 602 C784 646 751 694 711 731 C674 766 624 775 602 725Z"],
    [[655, 951], [800, 782], 57, "M634 931 C620 904 648 858 680 823 C714 787 758 767 787 773 C812 775 820 797 809 826 C791 873 755 919 718 950 C685 980 652 974 634 931Z"],
    [[639, 1310], [749, 1193], 40, "M624 1297 C626 1274 643 1244 666 1222 C695 1197 728 1181 751 1188 C768 1192 767 1210 758 1234 C742 1269 707 1305 678 1322 C655 1335 631 1333 624 1297Z"],
    [[1315, 674], [1164, 518], 56, "M1152 541 C1152 518 1173 507 1202 514 C1243 524 1286 557 1315 593 C1341 624 1348 666 1321 683 C1291 703 1256 682 1225 652 C1190 621 1156 576 1152 541Z"],
    [[1121, 735], [977, 575], 53, "M963 593 C967 574 978 562 1002 567 C1040 570 1081 601 1112 635 C1142 667 1158 707 1138 732 C1117 757 1091 753 1069 742 C1038 724 1001 684 984 654 C967 625 960 605 963 593Z"],
    [[1082, 940], [950, 761], 48, "M937 785 C940 764 952 751 970 755 C1003 756 1038 786 1064 821 C1094 862 1117 909 1096 938 C1078 963 1051 959 1030 943 C994 916 966 875 948 838 C935 814 933 800 937 785Z"],
    [[1089, 1296], [1006, 1165], 30, "M996 1181 C991 1167 1001 1157 1018 1162 C1042 1173 1066 1200 1085 1229 C1099 1252 1111 1279 1097 1298 C1086 1314 1069 1303 1054 1288 C1031 1266 1010 1230 1000 1203 C996 1194 994 1186 996 1181Z"],
  ];

  const shift = new DOMMatrix().translate(0, -cropTop);
  const nails = contours.map(([base, tip, width, outline]) => {
    const origin = { x: base[0], y: base[1] - cropTop };
    const length = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
    const up = { x: (tip[0] - base[0]) / length, y: (tip[1] - base[1]) / length };
    const across = { x: -up.y, y: up.x };
    const original = new Path2D();
    original.addPath(new Path2D(outline), shift);
    return { origin, length, up, across, width, paths: new Map([["almond", original]]) };
  });

  const select = studio.querySelector("[data-studio-scope]");
  const undo = studio.querySelector("[data-studio-undo]");
  const reset = studio.querySelector("[data-studio-reset]");
  const status = studio.querySelector("[data-studio-status]");
  const currentPolish = studio.querySelector("[data-current-polish]");
  const stage = canvas.parentElement;
  const colorPhotos = createNailColorPhotos(palette, canvas, scheduleRender);
  const gemSize = studio.querySelector("[data-gem-size]");
  const brushColor = studio.querySelector("[data-brush-color]");
  const brushSize = studio.querySelector("[data-brush-size]");
  const letter = studio.querySelector("[data-letter-text]");
  const letterStyle = studio.querySelector("[data-letter-style]");
  const letterColor = studio.querySelector("[data-letter-color]");
  const letterSize = studio.querySelector("[data-letter-size]");
  const placeLetter = studio.querySelector("[data-place-letter]");
  const tabs = [...studio.querySelectorAll("[role=tab]")];
  const history = [];

  function emptyDesign() {
    return nails.map(() => ({ color: null, shape: "almond", decorations: [] }));
  }

  let design = emptyDesign();
  let tool = "color";
  let selectedGem = "ivory";
  let stroke = null;
  let hover = -1;
  let keyboardSelection = false;
  let redraw = 0;
  let paintPolish;
  let photoStatus = "";

  function point(nail, across, along) {
    return {
      x: nail.origin.x + nail.across.x * across + nail.up.x * along,
      y: nail.origin.y + nail.across.y * across + nail.up.y * along,
    };
  }

  function smooth(number) {
    const amount = Math.min(1, Math.max(0, number));
    return amount * amount * (3 - 2 * amount);
  }

  function radiusAt(profile, along) {
    const next = profile.findIndex(([at]) => at >= along);
    if (next === 0) return profile[0][1];
    if (next < 0) return 0;
    const [left, previous] = profile[next - 1];
    const [right, radius] = profile[next];
    return previous + (radius - previous) * (along - left) / (right - left);
  }

  function hull(left, right) {
    const outline = left.concat(right.reverse());
    const path = new Path2D();
    path.moveTo(outline[0].x, outline[0].y);
    for (let i = 1; i < outline.length; i++) {
      const previous = outline[i - 1];
      const next = outline[i];
      path.quadraticCurveTo(previous.x, previous.y, (previous.x + next.x) / 2, (previous.y + next.y) / 2);
    }
    path.lineTo(outline.at(-1).x, outline.at(-1).y);
    path.closePath();
    return path;
  }

  function originalWidth(nail, along) {
    const original = nail.paths.get("almond");
    let left = Infinity;
    let right = -Infinity;
    for (let side = -nail.width * 1.55; side <= nail.width * 1.55; side += 1.8) {
      const sample = point(nail, side, along);
      if (context.isPointInPath(original, sample.x, sample.y)) {
        left = Math.min(left, side);
        right = side;
      }
    }
    return [left, right];
  }

  function nailPath(nail, shape) {
    if (nail.paths.has(shape)) return nail.paths.get(shape);
    const { profile } = shapes[shape];
    const length = profile.at(-1)[0];
    const left = [];
    const right = [];
    for (let row = 0; row <= 100; row++) {
      const along = -.15 + (length + .15) * row / 100;
      let [low, high] = originalWidth(nail, along * nail.length);
      if (along > .29) {
        const expansion = smooth((along - .29) / .21);
        const radius = radiusAt(profile, along) * nail.width;
        if (low < high) {
          low += (Math.min(low, -radius) - low) * expansion;
          high += (Math.max(high, radius) - high) * expansion;
        } else {
          low = -radius;
          high = radius;
        }
      }
      if (low > high) continue;
      left.push(point(nail, low, along * nail.length));
      right.push(point(nail, high, along * nail.length));
    }
    const path = hull(left, right);
    nail.paths.set(shape, path);
    return path;
  }

  function blend(color, light, amount) {
    const rgb = color.slice(1).match(/../g).map(channel => parseInt(channel, 16));
    return `rgb(${rgb.map((channel, index) => Math.round(channel + (light[index] - channel) * amount)).join(",")})`;
  }

  function gemstonePath(shape) {
    const path = new Path2D();
    if (shape === "round") {
      path.arc(0, 0, .94, 0, Math.PI * 2);
      return path;
    }
    if (shape === "heart") {
      return new Path2D("M0 1 C-.38 .55 -1 .15 -1 -.38 C-1 -1 -.3 -1.16 0 -.59 C.3 -1.16 1 -1 1 -.38 C1 .15 .38 .55 0 1Z");
    }
    if (shape === "drop") {
      return new Path2D("M0 -1 C.31 -.72 .83 -.22 .83 .32 C.83 1 -.83 1 -.83 .32 C-.83 -.22 -.31 -.72 0 -1Z");
    }
    if (shape === "diamond") {
      return new Path2D("M0 -1 .88 -.43 .74 .55 0 1 -.74 .55 -.88 -.43Z");
    }
    const flower = shape === "flower";
    for (let i = 0; i <= (flower ? 50 : 10); i++) {
      const angle = Math.PI * 2 * i / (flower ? 50 : 10) - Math.PI / 2;
      const radius = flower ? .78 + .2 * Math.cos(angle * 5 + Math.PI / 2) : (i % 2 ? .46 : 1);
      path[i === 0 ? "moveTo" : "lineTo"](Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    path.closePath();
    return path;
  }

  const gemPaths = new Map([...new Set(Object.values(gems).map(gem => gem.shape))].map(shape => [shape, gemstonePath(shape)]));

  function drawGem(ctx, gem, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const pearl = ctx.createRadialGradient(-.29, -.36, 0, -.06, -.12, 1.1);
    pearl.addColorStop(0, "#fffefa");
    pearl.addColorStop(.3, blend(gem.color, [255, 255, 255], .62));
    pearl.addColorStop(.68, gem.color);
    pearl.addColorStop(1, blend(gem.color, [43, 29, 46], .52));
    ctx.fillStyle = pearl;
    ctx.shadowColor = "rgb(32 16 26 / .52)";
    ctx.shadowBlur = size * .14;
    ctx.shadowOffsetY = size * .11;
    ctx.fill(gemPaths.get(gem.shape));
    ctx.shadowColor = "transparent";
    if (gem.shape === "diamond") {
      ctx.fillStyle = "rgb(255 255 255 / .54)";
      ctx.fill(new Path2D("M0 -1 .2 -.21 -.88 -.43Z M.2 -.21 .74 .55 0 1Z"));
      ctx.fillStyle = "rgb(37 66 83 / .22)";
      ctx.fill(new Path2D("M0 -1 .88 -.43 .2 -.21Z M-.88 -.43 .2 -.21 0 1Z"));
    }
    if (gem.shape === "flower") {
      ctx.fillStyle = "#c79a52";
      ctx.beginPath();
      ctx.arc(0, 0, .23, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStroke(ctx, decoration) {
    const { points, size, color } = decoration;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (points.length === 1) {
      ctx.arc(points[0].x, points[0].y, size / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const previous = points[i - 1];
      const next = points[i];
      ctx.quadraticCurveTo(previous.x, previous.y, (previous.x + next.x) / 2, (previous.y + next.y) / 2);
    }
    ctx.lineTo(points.at(-1).x, points.at(-1).y);
    ctx.stroke();
  }

  function drawDecoration(nail, decoration) {
    if (decoration.type === "stroke") {
      drawStroke(context, decoration);
      return;
    }
    if (decoration.type === "gem") {
      drawGem(context, gems[decoration.gem], decoration.x, decoration.y, decoration.size * nail.width / 55);
      return;
    }
    const fonts = {
      editorial: `${decoration.size}px Gloock, Georgia, serif`,
      simple: `600 ${decoration.size}px "Bricolage Grotesque", sans-serif`,
      cursiva: `italic ${decoration.size}px "Segoe Script", Georgia, serif`,
    };
    context.save();
    context.translate(decoration.x, decoration.y);
    context.rotate(Math.atan2(nail.across.y, nail.across.x));
    context.font = fonts[decoration.style];
    context.fillStyle = decoration.color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(decoration.text, 0, 0, nail.width * 1.55);
    context.restore();
  }

  function render() {
    redraw = 0;
    const frames = design.map(entry => entry.color && entry.shape === "almond" ? colorPhotos.getFrame(entry.color) : null);
    const loading = frames.some(frame => frame?.status === "loading");
    const nextStatus = loading ? "loading" : (frames.some(frame => frame?.status === "error") ? "error" : "");
    if (photoStatus !== nextStatus) {
      photoStatus = nextStatus;
      if (loading) stage.setAttribute("aria-busy", "true");
      else stage.removeAttribute("aria-busy");
      updateControls();
    }
    if (loading) return;

    if (!paintPolish && design.some(entry => entry.shape !== "almond")) {
      paintPolish = createPhotoPolish(photo, canvas.width, canvas.height, cropTop);
    }
    const firstFrame = frames[0];
    const wholePhoto = firstFrame?.status === "ready" && frames.every(frame => frame === firstFrame);
    if (wholePhoto) context.drawImage(firstFrame.image, 0, 0, canvas.width, canvas.height);
    else context.drawImage(photo, 0, cropTop, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);

    design.forEach((entry, index) => {
      const nail = nails[index];
      const path = nailPath(nail, entry.shape);
      const frame = frames[index];
      if (entry.shape !== "almond") paintPolish(context, nail, entry.shape, path, entry.color);
      else if (!wholePhoto && frame?.status === "ready") colorPhotos.drawPatch(context, nail, frame.image);
      context.save();
      context.clip(path);
      entry.decorations.forEach(decoration => drawDecoration(nail, decoration));
      if (stroke?.index === index) drawStroke(context, stroke.decoration);
      context.restore();
    });
    const active = hover >= 0 ? hover : (keyboardSelection && select.value !== "all" ? Number(select.value) : -1);
    if (active < 0 || stroke) return;
    context.save();
    context.strokeStyle = "#fffaf1";
    context.shadowColor = "rgb(23 55 58 / .7)";
    context.shadowBlur = 3;
    context.lineWidth = 2.2;
    context.stroke(nailPath(nails[active], design[active].shape));
    context.restore();
  }

  function scheduleRender() {
    if (!redraw) redraw = requestAnimationFrame(render);
  }

  const targetNails = () => select.value === "all" ? design.map((_, index) => index) : [Number(select.value)];

  function makeButton(className, label, value) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.value = value;
    button.setAttribute("aria-pressed", "false");
    button.title = label;
    return button;
  }

  function sampleButton(className, label, value, draw) {
    const button = makeButton(className, label, value);
    const sample = document.createElement("canvas");
    sample.className = `${className}-sample`;
    sample.width = 50;
    sample.height = className === "studio-shape" ? 68 : 48;
    sample.setAttribute("aria-hidden", "true");
    draw(sample.getContext("2d"));
    button.append(sample, label);
    return button;
  }

  function drawShapeSample(ctx, profile) {
    const end = profile.at(-1)[0];
    const left = [{ x: 25, y: 62 }];
    const right = [{ x: 25, y: 62 }];
    for (let i = 0; i <= 28; i++) {
      const along = end * i / 28;
      const side = along < .3 ? 17 * Math.sqrt(along / .3) : 19 * radiusAt(profile, along);
      left.push({ x: 25 - side, y: 62 - along * 41 });
      right.push({ x: 25 + side, y: 62 - along * 41 });
    }
    const path = hull(left, right);
    ctx.fillStyle = "#d9b9b5";
    ctx.strokeStyle = "#76565c";
    ctx.lineWidth = 1.65;
    ctx.fill(path);
    ctx.stroke(path);
  }

  const swatches = palette.map(([name, value]) => {
    const button = makeButton("studio-swatch", name, value);
    button.style.setProperty("--swatch", value);
    button.setAttribute("aria-label", name);
    button.addEventListener("click", () => applyPolish(value));
    return button;
  });
  studio.querySelector(".studio-swatches").append(...swatches);

  const shapeButtons = Object.entries(shapes).map(([id, shape]) => {
    const button = sampleButton("studio-shape", shape.name, id, ctx => drawShapeSample(ctx, shape.profile));
    button.addEventListener("click", () => updateNails(targetNails(), entry => (
      entry.shape === id ? entry : { ...entry, shape: id }
    ), `Forma ${shape.name.toLowerCase()} aplicada.`));
    return button;
  });
  studio.querySelector(".studio-shapes").append(...shapeButtons);

  const gemButtons = Object.entries(gems).map(([id, gem]) => {
    const button = sampleButton("studio-gem", gem.name, id, ctx => drawGem(ctx, gem, 25, 24, 17));
    button.addEventListener("click", () => {
      selectedGem = id;
      updateControls();
    });
    return button;
  });
  studio.querySelector(".studio-gems").append(...gemButtons);

  function updateControls() {
    const selected = targetNails().map(index => design[index]);
    const color = selected[0].color;
    const shape = selected[0].shape;
    const sameColor = selected.every(entry => entry.color === color);
    const sameShape = selected.every(entry => entry.shape === shape);
    swatches.forEach(button => button.setAttribute("aria-pressed", String(sameColor && color === button.dataset.value)));
    shapeButtons.forEach(button => button.setAttribute("aria-pressed", String(sameShape && shape === button.dataset.value)));
    gemButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.value === selectedGem)));
    const polishName = sameColor
      ? (color ? (palette.find(([, value]) => value === color)?.[0] || color.toUpperCase()) : "Foto original")
      : "Varios colores";
    const photoFeedback = { loading: "Cargando foto…", error: "La foto no cargó. Tocá el color para reintentar." };
    currentPolish.textContent = photoFeedback[photoStatus] || polishName;
    undo.disabled = history.length === 0;
    reset.disabled = design.every(entry => !entry.color && entry.shape === "almond" && !entry.decorations.length);
    placeLetter.disabled = !letter.value.trim();
  }

  function commit(next, message) {
    if (next.every((entry, index) => entry === design[index])) return;
    history.push(design);
    if (history.length > 50) history.shift();
    design = next;
    status.textContent = message;
    updateControls();
    scheduleRender();
  }

  function updateNails(indices, update, message) {
    commit(design.map((entry, index) => indices.includes(index) ? update(entry, index) : entry), message);
  }

  function applyPolish(color) {
    const indices = targetNails();
    if (indices.some(index => design[index].shape === "almond")) colorPhotos.prepareFrame(color);
    updateNails(indices, entry => (entry.color === color ? entry : { ...entry, color }), "Color aplicado.");
    scheduleRender();
  }

  function addDecoration(indices, build, message) {
    updateNails(indices, (entry, index) => ({
      ...entry,
      decorations: [...entry.decorations, build(index)],
    }), message);
  }

  function pearlAt(position) {
    return { ...position, type: "gem", gem: selectedGem, size: Number(gemSize.value) };
  }

  function lettersAt(position) {
    return {
      ...position, type: "letters", text: letter.value.trim(), style: letterStyle.value,
      color: letterColor.value, size: Number(letterSize.value),
    };
  }

  function center(index) {
    return point(nails[index], 0, nails[index].length * .52);
  }

  function activateTab(tab) {
    tool = tab.id.replace(/^studio-|-tab$/g, "");
    canvas.classList.toggle("is-brush", tool === "brush");
    tabs.forEach(item => {
      const active = item === tab;
      item.tabIndex = active ? 0 : -1;
      item.setAttribute("aria-selected", String(active));
      document.getElementById(item.getAttribute("aria-controls")).hidden = !active;
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", event => {
      const positions = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in positions)) return;
      event.preventDefault();
      const next = tabs[(positions[event.key] + tabs.length) % tabs.length];
      activateTab(next);
      next.focus();
    });
  });

  letter.addEventListener("input", updateControls);
  select.addEventListener("change", () => {
    keyboardSelection = true;
    updateControls();
    scheduleRender();
  });
  select.addEventListener("blur", () => {
    keyboardSelection = false;
    scheduleRender();
  });
  studio.querySelector("[data-place-gem]").addEventListener("click", () => {
    addDecoration(targetNails(), index => pearlAt(center(index)), "Perlita colocada.");
  });
  placeLetter.addEventListener("click", () => {
    if (letter.value.trim()) addDecoration(targetNails(), index => lettersAt(center(index)), "Texto colocado.");
  });

  undo.addEventListener("click", () => {
    if (!history.length) return;
    design = history.pop();
    status.textContent = "Cambio deshecho.";
    updateControls();
    scheduleRender();
  });
  reset.addEventListener("click", () => commit(emptyDesign(), "Diseño reiniciado."));

  function pointerPosition(event, rect) {
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height,
    };
  }

  function hitTest(position) {
    return nails.findIndex((nail, index) => context.isPointInPath(nailPath(nail, design[index].shape), position.x, position.y));
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || stroke) return;
    const position = pointerPosition(event, canvas.getBoundingClientRect());
    const index = hitTest(position);
    if (index < 0) return;
    if (tool === "color" || tool === "shape") {
      select.value = String(index);
      hover = index;
      updateControls();
      scheduleRender();
      return;
    }
    if (tool === "gem") addDecoration([index], () => pearlAt(position), "Perlita colocada.");
    if (tool === "letters") {
      if (letter.value.trim()) addDecoration([index], () => lettersAt(position), "Texto colocado.");
      else letter.focus();
    }
    if (tool === "brush") {
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      stroke = {
        index, pointerId: event.pointerId,
        decoration: { type: "stroke", points: [position], color: brushColor.value, size: Number(brushSize.value) },
      };
      scheduleRender();
    }
  });

  canvas.addEventListener("pointermove", event => {
    const rect = canvas.getBoundingClientRect();
    if (stroke?.pointerId === event.pointerId) {
      const moves = event.getCoalescedEvents?.() || [];
      for (const move of moves.length ? moves : [event]) stroke.decoration.points.push(pointerPosition(move, rect));
      scheduleRender();
      return;
    }
    if (event.pointerType === "touch") return;
    const index = hitTest(pointerPosition(event, rect));
    if (index !== hover) {
      hover = index;
      scheduleRender();
    }
  });
  canvas.addEventListener("pointerup", event => {
    if (stroke?.pointerId !== event.pointerId) return;
    const { index, decoration } = stroke;
    const last = pointerPosition(event, canvas.getBoundingClientRect());
    const previous = decoration.points.at(-1);
    if (Math.hypot(previous.x - last.x, previous.y - last.y) > .5) decoration.points.push(last);
    stroke = null;
    addDecoration([index], () => decoration, "Trazo agregado.");
  });
  function cancelStroke(event) {
    if (stroke?.pointerId !== event.pointerId) return;
    stroke = null;
    scheduleRender();
  }
  canvas.addEventListener("pointercancel", cancelStroke);
  canvas.addEventListener("lostpointercapture", cancelStroke);
  canvas.addEventListener("pointerleave", () => {
    hover = -1;
    scheduleRender();
  });

  function initializePreview() {
    if (!photo.naturalWidth || !canvas.hidden) return;
    render();
    canvas.hidden = false;
    canvas.parentElement.classList.add("has-canvas");
    studio.querySelector(".studio-preview-footer").hidden = false;
    studio.querySelector(".studio-tools").hidden = false;
    updateControls();
  }

  photo.addEventListener("load", initializePreview, { once: true });
  if (photo.complete) initializePreview();
  document.fonts?.ready.then(() => {
    if (!canvas.hidden) scheduleRender();
  });
})();
