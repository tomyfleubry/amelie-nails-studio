const toLinear = Array.from({ length: 256 }, (_, value) => {
  const channel = value / 255;
  return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
});

const toDisplay = Uint8Array.from({ length: 4097 }, (_, value) => {
  const channel = value / 4096;
  return Math.round(255 * (channel <= .0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - .055));
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (start, end, progress) => start + (end - start) * progress;

function nailPoint(nail, side, along) {
  return [
    nail.origin.x + nail.across.x * side + nail.up.x * along,
    nail.origin.y + nail.across.y * side + nail.up.y * along,
  ];
}

function createSurface(width, height) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return surface;
}

export function nailRegion(nail, width, height) {
  const corners = [-nail.width * 1.66, nail.width * 1.66].flatMap(side => (
    [-.22, 1.52].map(along => nailPoint(nail, side, nail.length * along))
  ));
  const x = Math.max(0, Math.floor(Math.min(...corners.map(point => point[0]))));
  const y = Math.max(0, Math.floor(Math.min(...corners.map(point => point[1]))));
  const right = Math.min(width, Math.ceil(Math.max(...corners.map(point => point[0]))));
  const bottom = Math.min(height, Math.ceil(Math.max(...corners.map(point => point[1]))));
  return { x, y, width: right - x, height: bottom - y };
}

function readMatte(region, path, margin = 0) {
  const surface = createSurface(region.width, region.height);
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  ctx.translate(-region.x, -region.y);
  ctx.fill(path);
  if (margin) {
    ctx.lineJoin = "round";
    ctx.lineWidth = margin * 2;
    ctx.stroke(path);
  }
  const { data } = ctx.getImageData(0, 0, region.width, region.height);
  return Uint8Array.from({ length: region.width * region.height }, (_, i) => data[i * 4 + 3]);
}

function refineMatte(region, core, margin, photo) {
  const { width, height } = region;
  const matte = new Uint8Array(core.length);
  for (let y = 3; y < height - 3; y++) {
    for (let x = 3; x < width - 3; x++) {
      const i = y * width + x;
      if (!margin[i]) continue;
      const red = photo[i * 4];
      const green = photo[i * 4 + 1];
      const blue = photo[i * 4 + 2];
      const polish = clamp((151 - red) / 18, 0, 1)
        * clamp((red - green - 12) / 13, 0, 1)
        * clamp((blue - green + 9) / 9, 0, 1);
      const interior = Math.min(core[i], core[i - 3], core[i + 3], core[i - width * 3], core[i + width * 3]);
      matte[i] = Math.max(interior, Math.min(margin[i], 255 * polish), core[i] * .56);
    }
  }
  const feathered = new Uint8Array(matte.length);
  for (let i = width + 1; i < matte.length - width - 1; i++) {
    feathered[i] = Math.round((
      matte[i] * 4 + 2 * (matte[i - 1] + matte[i + 1] + matte[i - width] + matte[i + width]) +
      matte[i - width - 1] + matte[i - width + 1] + matte[i + width - 1] + matte[i + width + 1]
    ) / 16);
  }
  return feathered;
}

function clearDots(region, photo, matte) {
  const { width, height } = region;
  const dots = new Uint8Array(matte.length);
  for (let y = 6; y < height - 6; y++) {
    for (let x = 6; x < width - 6; x++) {
      const i = y * width + x;
      const red = photo[i * 4];
      const green = photo[i * 4 + 1];
      const blue = photo[i * 4 + 2];
      if (matte[i] < 110 || green < 102 || blue < 109 || red - green > 47) continue;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          if (dx * dx + dy * dy <= 26) dots[i + dy * width + dx] = 1;
        }
      }
    }
  }

  const result = new Uint8ClampedArray(photo);
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (let i = 0; i < dots.length; i++) {
    if (!dots[i] || !matte[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const rgb = [0, 0, 0];
    let weight = 0;
    for (const [dx, dy] of directions) {
      for (let distance = 1; distance <= 26; distance++) {
        const nextX = x + dx * distance;
        const nextY = y + dy * distance;
        if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) break;
        const sample = nextY * width + nextX;
        if (dots[sample] || matte[sample] < 165) continue;
        const sampleWeight = 1 / distance;
        weight += sampleWeight;
        for (let channel = 0; channel < 3; channel++) rgb[channel] += photo[sample * 4 + channel] * sampleWeight;
        break;
      }
    }
    if (weight) {
      for (let channel = 0; channel < 3; channel++) result[i * 4 + channel] = rgb[channel] / weight;
    }
  }
  return result;
}

const firstRow = -.19;
const rowStep = .0125;

function measureRows(nail, region, matte) {
  const rows = [];
  for (let row = 0; row < 137; row++) {
    const along = firstRow + row * rowStep;
    const axis = nailPoint(nail, 0, along * nail.length);
    let left = Infinity;
    let right = -Infinity;
    for (let side = -nail.width * 1.6; side <= nail.width * 1.6; side += 1.25) {
      const x = Math.floor(axis[0] + nail.across.x * side) - region.x;
      const y = Math.floor(axis[1] + nail.across.y * side) - region.y;
      if (x < 0 || x >= region.width || y < 0 || y >= region.height || matte[y * region.width + x] < 115) continue;
      left = Math.min(left, side);
      right = side;
    }
    if (left < right) rows[row] = { left, right };
  }
  const first = rows.findIndex(Boolean);
  const last = rows.length - 1;
  return { rows, first, last, tip: firstRow + last * rowStep };
}

function rangeAt(section, along) {
  const offset = clamp((along - firstRow) / rowStep, section.first, section.last);
  const row = Math.floor(offset);
  const current = section.rows[row] || section.rows[row + 1] || section.rows[section.last];
  const next = section.rows[row + 1] || current;
  return {
    left: mix(current.left, next.left, offset - row),
    right: mix(current.right, next.right, offset - row),
  };
}

function rgbAt(image, region, x, y, color) {
  const sx = clamp(x - region.x - .5, 0, region.width - 1.001);
  const sy = clamp(y - region.y - .5, 0, region.height - 1.001);
  const left = Math.floor(sx);
  const top = Math.floor(sy);
  const start = (top * region.width + left) * 4;
  const bottom = start + region.width * 4;
  for (let channel = 0; channel < 3; channel++) {
    color[channel] = Math.round(mix(
      mix(image[start + channel], image[start + 4 + channel], sx - left),
      mix(image[bottom + channel], image[bottom + 4 + channel], sx - left),
      sy - top,
    ));
  }
}

function writeColor(result, offset, color, pigment, interior) {
  if (!pigment) {
    for (let channel = 0; channel < 3; channel++) result[offset + channel] = color[channel];
    return;
  }
  // The burgundy channel carries the pigment. Green largely records the original neutral reflection.
  const reflection = toLinear[color[1]];
  const volume = clamp((toLinear[color[0]] - reflection) * 18.5, 0, 1.55);
  const shade = (.74 + .24 * volume) * mix(.84, 1, interior);
  const gloss = Math.min(.22, reflection * 1.45) * mix(.18, 1, interior);
  for (let channel = 0; channel < 3; channel++) {
    const base = pigment[channel];
    const light = base * shade + gloss * (.98 - base * .38);
    result[offset + channel] = toDisplay[Math.round(clamp(light, 0, 1) * 4096)];
  }
}

function appendShapeMatte(texture, nail, shape, path) {
  const outline = readMatte(texture.region, path, 1.25);
  const matte = outline.map((value, i) => Math.max(value, texture.matte[i]));
  const geometry = { matte, section: measureRows(nail, texture.region, matte) };
  texture.shapes.set(shape, geometry);
  return geometry;
}

function sampleWarped(nail, texture, geometry, image, x, y, color) {
  const dx = x - nail.origin.x;
  const dy = y - nail.origin.y;
  const along = (dx * nail.up.x + dy * nail.up.y) / nail.length;
  const side = dx * nail.across.x + dy * nail.across.y;
  const join = .37;
  if (along <= join) {
    rgbAt(image, texture.region, x, y, color);
    return;
  }
  const progress = (along - join) / Math.max(.2, geometry.section.tip - join);
  const originalAlong = mix(join, texture.section.tip - .01, clamp(progress, 0, 1));
  const target = rangeAt(geometry.section, along);
  const original = rangeAt(texture.section, originalAlong);
  const scale = clamp((side - target.left) / Math.max(1, target.right - target.left), .03, .97);
  const adaptedSide = mix(original.left, original.right, scale);
  const mappedSide = mix(side, adaptedSide, clamp((along - join) / .13, 0, 1));
  const [sourceX, sourceY] = nailPoint(nail, mappedSide, originalAlong * nail.length);
  rgbAt(image, texture.region, sourceX, sourceY, color);
}

export function createPhotoPolish(photo, width, height, cropTop) {
  const source = createSurface(width, height).getContext("2d", { willReadFrequently: true });
  source.drawImage(photo, 0, -cropTop);
  const textures = new WeakMap();

  function getTexture(nail) {
    if (textures.has(nail)) return textures.get(nail);
    const region = nailRegion(nail, width, height);
    const original = nail.paths.get("almond");
    const pixels = source.getImageData(region.x, region.y, region.width, region.height).data;
    const matte = refineMatte(region, readMatte(region, original), readMatte(region, original, 6), pixels);
    const layer = createSurface(region.width, region.height);
    const texture = {
      region, pixels, matte,
      clean: clearDots(region, pixels, matte),
      section: measureRows(nail, region, matte),
      layer, context: layer.getContext("2d"),
      shapes: new Map(), lastColor: null, lastShape: null,
    };
    textures.set(nail, texture);
    return texture;
  }

  return function paint(context, nail, shape, path, color) {
    const texture = getTexture(nail);
    const { region, layer } = texture;
    if (texture.lastColor !== color || texture.lastShape !== shape) {
      const shaped = shape !== "almond";
      const geometry = shaped ? (texture.shapes.get(shape) || appendShapeMatte(texture, nail, shape, path)) : null;
      const matte = geometry?.matte ?? texture.matte;
      const image = color ? texture.clean : texture.pixels;
      const pigment = color?.slice(1).match(/../g).map(channel => toLinear[parseInt(channel, 16)]);
      const output = texture.context.createImageData(region.width, region.height);
      const rgb = [0, 0, 0];
      for (let i = 0; i < matte.length; i++) {
        if (!matte[i]) continue;
        const offset = i * 4;
        if (shaped) {
          const x = region.x + i % region.width + .5;
          const y = region.y + Math.floor(i / region.width) + .5;
          sampleWarped(nail, texture, geometry, image, x, y, rgb);
        } else {
          for (let channel = 0; channel < 3; channel++) rgb[channel] = image[offset + channel];
        }
        const row = region.width;
        const interior = Math.min(matte[i], matte[i - 2] || 0, matte[i + 2] || 0, matte[i - 2 * row] || 0, matte[i + 2 * row] || 0) / 255;
        writeColor(output.data, offset, rgb, pigment, interior);
        output.data[offset + 3] = matte[i];
      }
      texture.context.putImageData(output, 0, 0);
      texture.lastColor = color;
      texture.lastShape = shape;
    }
    context.drawImage(layer, region.x, region.y);
  };
}
