import names from './color-names.json' with { type: 'json' };
import { TARGET_SIZE, SAMPLE_QUALITY, PALETTE_SIZE } from './consts.js';


//
// Public functions
//

export function getTargetColors(ctx, vid) {
    ctx.drawImage(
        vid,
        (vid.videoWidth - TARGET_SIZE) * -0.5,
        (vid.videoHeight - TARGET_SIZE ) * -0.5
    );

    const
        data = ctx.getImageData(0, 0, TARGET_SIZE, TARGET_SIZE).data,
        rgb = _getAverage(data),
        colors = _getNearestColors(rgb);

    return colors.map(c => ({
        ...c,
        dark: _isDark(...c.rgb)
    }));
}

export function getPaletteColors(ctx, vid) {
    let colors = [];
    const
        width = ctx.canvas.width,
        height = ctx.canvas.height,
        blockSize = Math.floor(
            Math.max(width, height) / SAMPLE_QUALITY
        );

    ctx.drawImage(vid, 0, 0);
    
    for (let x = 0; x < width; x += blockSize) {
        for (let y = 0; y < height; y += blockSize) {
            const color = _getAverage(
                ctx.getImageData(x, y, blockSize, blockSize).data
            );
            if (color) {
                colors.push(color);
            }
        }
    }
    colors.forEach(c => {
        ctx.fillStyle = `rgb(${c.r} ${c.g} ${c.b})`;
        ctx.fillRect(c.x, c.y, blockSize, blockSize);
    });
    while(colors.length > PALETTE_SIZE) {
        let
            minDist = Infinity,
            min0, min1;
        for (let c = 0; c < colors.length; c++) {
            for (let d = c + 1; d < colors.length; d++) {
                let dist =
                    Math.pow(colors[c].r - colors[d].r, 2) +
                    Math.pow(colors[c].g - colors[d].g, 2) +
                    Math.pow(colors[c].b - colors[d].b, 2);
                if (dist < minDist) {
                    minDist = dist;
                    min0 = c;
                    min1 = d;
                }
            }
        }
        colors[min0].r = Math.floor((colors[min0].r + colors[min1].r) / 2);
        colors[min0].g = Math.floor((colors[min0].g + colors[min1].g) / 2);
        colors[min0].b = Math.floor((colors[min0].b + colors[min1].b) / 2);
        colors.splice(min1, 1);
    }
    colors = colors
        .sort((a, b) => _getHue(a) - _getHue(b))
        .map(c => _getNearestColors(c, true));
    
    for (let x = 0; x < width - blockSize; x += blockSize) {
        for (let y = 0; y < height - blockSize; y += blockSize) {
            let color = _getAverage(
                ctx.getImageData(x, y, blockSize, blockSize).data
            );
            let near;
            colors.forEach(c => {
                const dist =
                    Math.pow(color.r - c.r, 2) +
                    Math.pow(color.g - c.g, 2) +
                    Math.pow(color.b - c.b, 2)
                if (!near || dist < near.dist) {
                    near = {
                        color: c,
                        dist: dist
                    };
                }
            });
            ctx.fillStyle = `rgb(${near.color.r}, ${near.color.g}, ${near.color.b})`;
            ctx.fillRect(x, y, blockSize, blockSize);
        }
    }
    
    return colors.map(c => ({
        ...c,
        dark: _isDark(...c.rgb)
    }));
}


//
// Private functions
//

function _getHue(color) {
    const
        red = color.r,
        green = color.g,
        blue = color.b,
        min = Math.min(Math.min(red, green), blue),
        max = Math.max(Math.max(red, green), blue);
    let hue = 0;

    if (min === max) {
        return 0;
    }

    if (max === red) {
        hue = (green - blue) / (max - min);
    } else if (max == green) {
        hue = 2 + (blue - red) / (max - min);
    } else {
        hue = 4 + (red - green) / (max - min);
    }

    hue = hue * 60;
    if (hue < 0) {
        hue = hue + 360;
    }

    return Math.round(hue);
}

function _isDark(r, g, b) {
    return ((r + g + b) / 3) < 128
}

function _getAverage(data) {
    let
        r = 0,
        g = 0,
        b = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) {
            return;
        }
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
    }
    r = Math.floor(r / (data.length / 4));
    g = Math.floor(g / (data.length / 4));
    b = Math.floor(b / (data.length / 4));
    return { r, g, b };
}

function _getNearestColors(color, single = false) {
    let nears = [];
    names.forEach(n => {
        let dist = Math.sqrt(
            Math.pow(color.r - n.rgb[0], 2) +
            Math.pow(color.g - n.rgb[1], 2) +
            Math.pow(color.b - n.rgb[2], 2)
        );
        if (nears.length < 4 || dist < nears[3].dist) {
            nears.push({
                name: n.name,
                hex: n.hex,
                rgb: n.rgb,
                dist
            });
            nears.sort((a, b) => a.dist - b.dist);
            if (nears.length > PALETTE_SIZE) {
                nears.pop();
            }
        }
    });
    return single ? nears[0] : nears;
}