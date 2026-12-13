function nailPoint(nail, side, along) {
  return [
    nail.origin.x + nail.across.x * side + nail.up.x * along,
    nail.origin.y + nail.across.y * side + nail.up.y * along,
  ];
}

function nailRegion(nail, width, height) {
  const corners = [-nail.width * 1.66, nail.width * 1.66].flatMap(side => (
    [-.22, 1.52].map(along => nailPoint(nail, side, nail.length * along))
  ));
  const x = Math.max(0, Math.floor(Math.min(...corners.map(point => point[0]))));
  const y = Math.max(0, Math.floor(Math.min(...corners.map(point => point[1]))));
  const right = Math.min(width, Math.ceil(Math.max(...corners.map(point => point[0]))));
  const bottom = Math.min(height, Math.ceil(Math.max(...corners.map(point => point[1]))));
  return { x, y, width: right - x, height: bottom - y };
}

function previewTile(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function createPatch(nail, canvasWidth, canvasHeight) {
  const region = nailRegion(nail, canvasWidth, canvasHeight);
  const { width, height, x, y } = region;
  const mask = previewTile(width, height);
  const maskContext = mask.getContext("2d");
  const outline = nail.path;

  // Blend outside the original cuticle and tip so the photographic nail stays intact.
  maskContext.translate(-x, -y);
  maskContext.fillStyle = "#fff";
  maskContext.strokeStyle = "#fff";
  maskContext.lineJoin = "round";
  maskContext.lineWidth = 25;
  maskContext.shadowColor = "#fff";
  maskContext.shadowBlur = 13;
  maskContext.fill(outline);
  maskContext.stroke(outline);

  const tile = previewTile(width, height);
  return { region, mask, tile, context: tile.getContext("2d"), source: null };
}

export function createNailColorPhotos(palette, canvas, onChange) {
  const urls = new Map(palette.map(([name, color], index) => {
    const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const number = String(index + 1).padStart(2, "0");
    return [color, new URL(`./assets/esmaltes/${number}-${slug}.webp`, import.meta.url).href];
  }));
  const frames = new Map();
  const patches = new WeakMap();

  function getFrame(color) {
    if (frames.has(color)) return frames.get(color);
    const image = new Image();
    const frame = { image, status: "loading" };
    frames.set(color, frame);
    image.decoding = "async";
    image.addEventListener("load", () => {
      frame.status = image.naturalWidth ? "ready" : "error";
      onChange();
    }, { once: true });
    image.addEventListener("error", () => {
      frame.status = "error";
      onChange();
    }, { once: true });
    image.src = urls.get(color);
    return frame;
  }

  function prepareFrame(color) {
    if (frames.get(color)?.status === "error") frames.delete(color);
    getFrame(color);
  }

  function drawPatch(context, nail, image) {
    if (!patches.has(nail)) patches.set(nail, createPatch(nail, canvas.width, canvas.height));
    const patch = patches.get(nail);
    const { x, y, width, height } = patch.region;
    if (patch.source !== image) {
      const scaleX = image.naturalWidth / canvas.width;
      const scaleY = image.naturalHeight / canvas.height;
      patch.context.clearRect(0, 0, width, height);
      patch.context.drawImage(image, x * scaleX, y * scaleY, width * scaleX, height * scaleY, 0, 0, width, height);
      patch.context.globalCompositeOperation = "destination-in";
      patch.context.drawImage(patch.mask, 0, 0);
      patch.context.globalCompositeOperation = "source-over";
      patch.source = image;
    }
    context.drawImage(patch.tile, x, y);
  }

  return { getFrame, prepareFrame, drawPatch };
}
