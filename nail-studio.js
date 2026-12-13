import { createNailColorPhotos } from "./nail-color-photos.js?v=paleta";

(() => {
  const studio = document.querySelector("[data-nail-studio]");
  const canvas = studio.querySelector(".studio-canvas");
  const context = canvas.getContext("2d");
  const photo = studio.querySelector(".studio-photo");
  if (!context) return;

  const cropTop = 380;
  const palette = [
    ["Porcelana", "#fff4e5"], ["Crema", "#e8d1b8"], ["Rosa leche", "#f1c8cb"], ["Nude", "#cb9a86"],
    ["Durazno", "#eaa08b"], ["Coral", "#e76b67"], ["Tomate", "#d9373a"], ["Cereza", "#a42738"],
    ["Bordó", "#711b35"], ["Ciruela", "#56334c"], ["Frambuesa", "#b1346b"], ["Fucsia", "#d74687"],
    ["Lila", "#c5a6dc"], ["Violeta", "#8258ac"], ["Lavanda azul", "#929cdb"], ["Cielo", "#8ac1df"],
    ["Azul cobalto", "#315dcb"], ["Marino", "#233750"], ["Turquesa", "#4ab7b3"], ["Menta", "#add7bb"],
    ["Salvia", "#8ea78d"], ["Oliva", "#777d46"], ["Bosque", "#285f49"], ["Limón", "#d1d965"],
    ["Champán", "#dbc48b"], ["Mostaza", "#d7a645"], ["Terracota", "#a95b47"], ["Chocolate", "#683d34"],
    ["Café claro", "#9d786b"], ["Gris humo", "#87868d"], ["Noche", "#283039"], ["Negro tinta", "#1a191e"],
  ];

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
    return { origin, length, up, across, width, path: original };
  });

  const scope = studio.querySelector("[data-studio-scope]");
  const scopeTrigger = scope.querySelector("summary");
  const scopeSelection = scope.querySelector("#studio-scope-selection");
  const scopeOptions = [...scope.querySelectorAll("[data-nail-scope]")];
  const undo = studio.querySelector("[data-studio-undo]");
  const reset = studio.querySelector("[data-studio-reset]");
  const currentPolish = studio.querySelector("[data-current-polish]");
  const stage = canvas.parentElement;
  const colorPhotos = createNailColorPhotos(palette, canvas, scheduleRender);
  const history = [];
  const defaultColor = palette[0][1];
  const defaultFrame = { image: photo, status: "ready" };
  const startingColors = nails.map(() => defaultColor);
  let colors = startingColors;
  let selectedNail = -1;
  let hover = -1;
  let redraw = 0;
  let photoStatus = "";

  const swatches = palette.map(([name, color]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "studio-swatch";
    button.dataset.value = color;
    button.title = name;
    button.setAttribute("aria-label", name);
    button.style.setProperty("--swatch", color);
    button.addEventListener("click", () => {
      if (color !== defaultColor) colorPhotos.prepareFrame(color);
      commit(colors.map((previous, index) => (
        selectedNail === -1 || selectedNail === index ? color : previous
      )));
      scheduleRender();
    });
    return button;
  });
  studio.querySelector(".studio-swatches").append(...swatches);

  function render() {
    redraw = 0;
    const frames = colors.map(color => color === defaultColor ? defaultFrame : colorPhotos.getFrame(color));
    const loading = frames.some(frame => frame.status === "loading");
    const nextStatus = loading ? "loading" : (frames.some(frame => frame.status === "error") ? "error" : "");
    if (photoStatus !== nextStatus) {
      photoStatus = nextStatus;
      if (loading) stage.setAttribute("aria-busy", "true");
      else stage.removeAttribute("aria-busy");
      updateControls();
    }
    if (loading) return;

    const first = frames[0];
    if (first.status === "ready" && frames.every(frame => frame === first)) {
      context.drawImage(first.image, 0, 0, canvas.width, canvas.height);
    } else {
      context.drawImage(photo, 0, 0, canvas.width, canvas.height);
      frames.forEach((frame, index) => {
        if (frame !== defaultFrame && frame.status === "ready") colorPhotos.drawPatch(context, nails[index], frame.image);
      });
    }

    const active = hover >= 0 ? hover : (scope.matches(":focus-within") ? selectedNail : -1);
    if (active < 0) return;
    context.save();
    context.strokeStyle = "#fffaf1";
    context.shadowColor = "rgb(23 55 58 / .7)";
    context.shadowBlur = 3;
    context.lineWidth = 2.2;
    context.stroke(nails[active].path);
    context.restore();
  }

  function scheduleRender() {
    if (!redraw) redraw = requestAnimationFrame(render);
  }

  function updateControls() {
    const color = selectedNail === -1 ? colors[0] : colors[selectedNail];
    const uniform = selectedNail !== -1 || colors.every(item => item === color);
    for (const button of swatches) {
      button.setAttribute("aria-pressed", String(uniform && color === button.dataset.value));
    }
    const polish = palette.find(([, value]) => value === color)[0];
    const feedback = {
      loading: "Cargando foto…",
      error: "La foto no cargó. Volvé a tocar el color para reintentar.",
    };
    const label = feedback[photoStatus] || (uniform ? polish : "Varios colores");
    if (currentPolish.textContent !== label) currentPolish.textContent = label;
    currentPolish.classList.toggle("sr-only", photoStatus !== "error");
    undo.disabled = history.length === 0;
    reset.disabled = colors.every(color => color === defaultColor);
  }

  function commit(next) {
    if (next.every((color, index) => color === colors[index])) return;
    history.push(colors);
    if (history.length > 50) history.shift();
    colors = next;
    updateControls();
    scheduleRender();
  }

  function chooseScope(index) {
    selectedNail = index;
    scopeSelection.textContent = index === -1
      ? "Todas las uñas"
      : `${index < 4 ? "Izquierda" : "Derecha"} · ${index % 4 + 1}`;
    for (const option of scopeOptions) {
      option.setAttribute("aria-pressed", String(Number(option.dataset.nailScope) === index));
    }
    updateControls();
    scheduleRender();
  }

  scope.addEventListener("click", event => {
    const choice = event.target.closest("[data-nail-scope]");
    if (!choice) return;
    chooseScope(Number(choice.dataset.nailScope));
    scope.open = false;
    scopeTrigger.focus();
  });
  scope.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !scope.open) return;
    event.preventDefault();
    scope.open = false;
    scopeTrigger.focus();
  });
  scope.addEventListener("focusin", scheduleRender);
  scope.addEventListener("focusout", event => {
    if (!scope.contains(event.relatedTarget)) scope.open = false;
    scheduleRender();
  });
  document.addEventListener("pointerdown", event => {
    if (scope.open && !scope.contains(event.target)) scope.open = false;
  });
  undo.addEventListener("click", () => {
    if (!history.length) return;
    colors = history.pop();
    updateControls();
    scheduleRender();
  });
  reset.addEventListener("click", () => commit(startingColors));

  function nailAtPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    return nails.findIndex(nail => context.isPointInPath(nail.path, x, y));
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const index = nailAtPointer(event);
    if (index < 0) return;
    hover = index;
    chooseScope(index);
  });

  canvas.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    const index = nailAtPointer(event);
    if (index === hover) return;
    hover = index;
    scheduleRender();
  });
  canvas.addEventListener("pointerleave", () => {
    hover = -1;
    scheduleRender();
  });

  function initializePreview() {
    if (!photo.naturalWidth || !canvas.hidden) return;
    render();
    canvas.hidden = false;
    stage.classList.add("has-canvas");
    studio.querySelector(".studio-preview-footer").hidden = false;
    studio.querySelector(".studio-palette").hidden = false;
    updateControls();
  }

  photo.addEventListener("load", initializePreview, { once: true });
  if (photo.complete) initializePreview();
})();
