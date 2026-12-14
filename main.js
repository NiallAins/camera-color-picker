import { getPaletteColors, getTargetColors } from './color.js';
import { PALETTE_SIZE, SAMPLE_REFRESH } from './consts.js';

//
// Private variables
//

const
    EL_PAGE = document.getElementById('page'),
    EL_INSTALL = document.getElementById('ui_startInstall'),
    EL_OUTPUT = document.getElementById('output_colorsContent'),
    EL_SAVE = document.getElementById('output_controlsSave'),
    EL_TOAST = document.getElementById('toast'),
    VIDEO = document.getElementById('video_player'),
    CAN_VID = document.getElementById('video_canvas'),
    CAN_OUT = document.getElementById('output_canvas'),
    CTX_TAR = CAN_VID.getContext('2d', { willReadFrequently: true }),
    CTX_OUT = CAN_OUT.getContext('2d'),
    CAN_Q = 2,
    H_COLOR = 56,
    W_PAGE_SM = 352,
    W_PAD = 16,
    W_LINE = 2,
    F_SIZE = 20,
    DUR_TOAST_FADE = 400,
    DUR_TOAST_SHOW = 2400;

let
    hasToast = false,
    videoAspect = 1,
    saveMode = false,
    paletteMode = false,
    colorLoopTimer,
    toastTimer;


//
// Public functions
//

function startCamera(frontCamera = false) {
    VIDEO.style.scale = `${ frontCamera ? '-1' : '1'} 1`;

    if (navigator.mediaDevices.getUserMedia) {
        navigator
            .mediaDevices
            .getUserMedia({
                video: frontCamera
                    ? true
                    : { facingMode: { exact: 'environment' } }
            })
            .then(stream => {
                VIDEO.srcObject = stream;
                setTimeout(() => {
                    _initCanvas();
                    _colorLoop();
                    EL_PAGE.classList.add('page--active');
                    const
                        RATIO_H = VIDEO.videoWidth / window.innerWidth,
                        RATIO_V = VIDEO.videoHeight / window.innerHeight;
                    EL_PAGE.style.setProperty(
                        '--w-video',
                        RATIO_H < RATIO_V
                            ? (VIDEO.videoWidth / RATIO_V) + 'px'
                            : window.innerWidth
                    );
                }, 100);
            })
            .catch(e => {
                if (!frontCamera) {
                    startCamera(true);
                } else {
                    _showError();
                }
            });
    } else {
        _showError();
    }
}

function toggleSaveMode(isSaveMode) {
    saveMode = isSaveMode;
    EL_PAGE.classList.toggle('page--save', isSaveMode);
}

function togglePaletteMode(isPaletteMode) {
    paletteMode = isPaletteMode;
    EL_PAGE.classList.toggle('page--palette', isPaletteMode);
    clearTimeout(colorLoopTimer);
    _colorLoop();
}

function copyColor(value) {
    const clipboardItem = new ClipboardItem({ "text/plain": value });
    navigator.clipboard.write([ clipboardItem ]);

    clearTimeout(toastTimer);
    EL_PAGE.classList.remove('page--toast');
    toastTimer = setTimeout(() => {
        EL_TOAST.innerHTML = `Copied &nbsp;<b>${ value }</b>`;
        EL_PAGE.classList.add('page--toast');
        hasToast = true;
        toastTimer = setTimeout(
            () => {
                EL_PAGE.classList.remove('page--toast');
                hasToast = false;
            },
            DUR_TOAST_SHOW
        );
    }, hasToast ? DUR_TOAST_FADE : 0);
}


//
// Private functions
//

function _showError() {
    EL_PAGE.classList.add('page--error');
}

function _initCanvas() {
    videoAspect = VIDEO.videoHeight / VIDEO.videoWidth;
    CAN_VID.width = VIDEO.videoWidth;
    CAN_VID.height = VIDEO.videoHeight;

    EL_PAGE.style.setProperty(
        '--v-offset-vid',
        window.innerHeight > window.innerWidth
            ? ((window.innerHeight - CAN_VID.height) / -3) + 'px'
            : 0
    );

    const
        OUT_W = W_PAGE_SM,
        OUT_H = Math.min(
            window.innerHeight - (W_PAD * 4),
            (W_PAGE_SM * videoAspect) + (PALETTE_SIZE * H_COLOR)
        );
    
    CAN_OUT.width = OUT_W * CAN_Q;
    CAN_OUT.height = OUT_H * CAN_Q;
    CAN_OUT.style.aspectRatio = OUT_W / OUT_H;

    CTX_OUT.fillStyle = '#ffffff';
    CTX_OUT.textBaseline = 'middle';
    CTX_OUT.font = `${ F_SIZE * CAN_Q }px Helvetica`;
    CTX_OUT.lineWidth = W_LINE * CAN_Q;
}

function _colorLoop() {
    if (!saveMode) {
        const COLORS = paletteMode
            ? getPaletteColors(CTX_TAR, VIDEO)
            : getTargetColors(CTX_TAR, VIDEO);
        _setOutput(COLORS);
        _generateSave(COLORS);
    }
    colorLoopTimer = setTimeout(() => window.requestAnimationFrame(_colorLoop), SAMPLE_REFRESH);
}

function _setOutput(colors) {
    EL_OUTPUT.innerHTML = colors
        .map(c => `
            <button
                onclick="copyColor('${ c.name } #${ c.hex }')"
                class="output__colors-color ${ c.dark ? 'output__colors-color--dark' : '' }"
                style="background-color: #${ c.hex }"
            >
                <span>${ c.name }</span>
                <span>#${ c.hex }</span>
            </button>
        `)
        .join('\n');
}

function _generateSave(COLORS) {
    const
        C = CTX_OUT,
        W = CAN_OUT.width,
        P = W_PAD * CAN_Q,
        H = H_COLOR * CAN_Q;

    // Picture
    C.drawImage(VIDEO, 0, 0, W, W * videoAspect);

    // Credit
    C.save();
        C.globalAlpha = 0.5;
        C.font = `${ 10 * CAN_Q }px Helvetica`;
        C.textBaseline = 'bottom';
        C.textAlign = 'right';
        C.strokeStyle = '#000000';
        C.lineWidth = 3;
        C.strokeText('nialldesign.dev', W - P, (W * videoAspect) - (P * 0.75));
        C.fillText('nialldesign.dev', W - P, (W * videoAspect) - (P * 0.75));
    C.restore();

    // Target
    if (!paletteMode) {
        C.beginPath();
            C.arc(W * 0.5, W * 0.5 * videoAspect, P, 0, Math.PI * 2);
            C.strokeStyle = '#000000';
        C.stroke();
        C.beginPath();
            C.arc(W * 0.5, W * 0.5 * videoAspect, P + W_LINE, 0, Math.PI * 2);
            C.strokeStyle = '#ffffff';
        C.stroke();
    }

    // Colors
    C.save();
        C.translate(0, CAN_OUT.height);
        for (let c = PALETTE_SIZE - 1; c >= 0; c--) {
            C.save();
                C.fillStyle = `rgb(${ COLORS[c].rgb.join(', ') })`;
                C.fillRect(0, 0, W, H * -1);
            C.restore();

            C.translate(0, H * -0.5);
            C.fillText(COLORS[c].name, P, 0);

            C.save();
                C.textAlign = 'right';
                C.fillText('#' + COLORS[c].hex, W - P, 0);
            C.restore();

            C.translate(0, H * -0.5);
        }
    C.restore();

    EL_SAVE.download = `ColourCapture_${ COLORS[0].name.replace(/[^a-z]/ig, '') }.png`;
    EL_SAVE.href = CAN_OUT.toDataURL('image/png');
}

function _init() {
    // Register cache service worker
    if ('serviceWorker' in window.navigator){
        window.navigator.serviceWorker
            .register('/cache.js')
            .then(sw => console.log(sw).catch(err => console.log(err)))
    }

    // Web app download button
    let installEvent = null;
    EL_INSTALL.onclick = () => installEvent?.prompt();
    window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        installEvent = e;
        EL_INSTALL.classList.add('ui__start-install--active');
        EL_PAGE.classList.add('page--install');
    });

    EL_PAGE.style.setProperty('--h-color', H_COLOR + 'px');
    EL_PAGE.style.setProperty('--w-page-sm', W_PAGE_SM + 'px');
    EL_PAGE.style.setProperty('--dur-toast', DUR_TOAST_FADE + 'ms');
    EL_PAGE.style.setProperty('--f-size', F_SIZE + 'px');

    window.startCamera = startCamera.bind(this);
    window.toggleSaveMode = toggleSaveMode.bind(this);
    window.togglePaletteMode = togglePaletteMode.bind(this);
    window.copyColor = copyColor.bind(this);
}


//
// Init app
//

_init();