const CONFIG = {
    METRICS_UPDATE_INTERVAL: 1000,
    AUDIO_UPDATE_INTERVAL: 2500,
    PROCESS_INTERVAL: 2000,
    CONNECTION_INTERVAL: 10000,
    UPDATE_CHECK_INTERVAL: 3600000
};

const state = {
    view: 'overview',
    processSort: 'cpu',
    netHistory: { down: [], up: [] },
    metrics: {}
};

function $(id) { return document.getElementById(id); }

function isMissing(value) {
    return value === null || value === undefined || value === '' || value === 'N/A' || value === 'Unavailable';
}

function num(value) {
    if (isMissing(value)) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

function fmt(value, unit, digits = 1) {
    const n = num(value);
    if (n === null) return '—';
    const text = Number.isInteger(digits) ? n.toFixed(digits) : String(n);
    return unit ? `${text} ${unit}` : text;
}

function fmtClock(mhz) {
    const n = num(mhz);
    if (n === null) return '—';
    if (n >= 1000) return `${(n / 1000).toFixed(2)} GHz`;
    return `${Math.round(n)} MHz`;
}

function fmtBytesPair(info, fallbackMb) {
    if (info && info.value != null && info.unit) return `${info.value} ${info.unit}`;
    const n = num(fallbackMb);
    if (n === null) return '—';
    if (n >= 1024) return `${(n / 1024).toFixed(1)} GB`;
    return `${n.toFixed(0)} MB`;
}

function levelClass(percent, temp) {
    if (temp != null && temp >= 85) return 'crit';
    if (percent != null && percent >= 90) return 'crit';
    if (temp != null && temp >= 75) return 'warn';
    if (percent != null && percent >= 75) return 'warn';
    return 'ok';
}

function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
}

function setBar(id, percent) {
    const el = $(id);
    if (!el) return;
    const n = num(percent);
    el.style.width = `${Math.max(0, Math.min(100, n ?? 0))}%`;
    el.classList.remove('warn', 'crit');
    const cls = levelClass(n);
    if (cls !== 'ok') el.classList.add(cls);
}

function showStatus(id, message, kind = '') {
    const el = $(id);
    if (!el) return;
    el.hidden = false;
    el.className = `status-msg ${kind}`.trim();
    el.textContent = message;
}

function hideStatus(id) {
    const el = $(id);
    if (el) el.hidden = true;
}

<<<<<<< HEAD
function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

=======
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
function toast(message) {
    document.querySelectorAll('.toast').forEach(n => n.remove());
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2400);
}

function icon(name) {
    return `<svg class="ico ${name}"><use href="#i-${name}"></use></svg>`;
}

function renderGauge(el, percent, temp) {
    if (!el) return;
    const r = 38;
    const c = 2 * Math.PI * r;
    const n = num(percent);
    const p = n === null ? 0 : Math.max(0, Math.min(100, n));
    const offset = c * (1 - p / 100);
    const cls = n === null ? '' : levelClass(n, temp);
    const label = n === null ? '—' : `${Math.round(p)}`;
    el.className = `gauge ${cls}`.trim();
    el.innerHTML = `
        <svg viewBox="0 0 100 100">
            <circle class="track" cx="50" cy="50" r="${r}"></circle>
            <circle class="fill" cx="50" cy="50" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
            <text class="val" x="50" y="${n === null ? 55 : 52}" text-anchor="middle">${label}</text>
            ${n === null ? '' : '<text class="unit" x="50" y="70" text-anchor="middle">%</text>'}
        </svg>`;
}

const api = {
    async fetchMetrics(endpoint) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000);
            const response = await fetch(endpoint, { cache: 'no-cache', signal: controller.signal });
            clearTimeout(timeoutId);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            return null;
        }
    },
    async postRequest(endpoint, data = {}) {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        let payload = {};
        try { payload = await response.json(); } catch (e) { payload = {}; }
        if (!response.ok) throw new Error(payload.message || payload.error || `HTTP ${response.status}`);
        return payload;
    }
};

function applyMetrics(data) {
    if (!data) return;
    state.metrics = data;
    const cpu = data.cpu || {};
    const ram = data.ram || {};
    const disk = data.disk || {};
    const gpu = data.gpu || {};
    const net = data.network || {};

    renderGauge($('gauge-cpu'), cpu.usage, cpu.temperature);
    renderGauge($('gauge-gpu'), gpu.utilization, gpu.temperature);
    renderGauge($('gauge-ram'), ram.usage);
    renderGauge($('gauge-disk'), disk.usage);

    setText('ov-cpu-name', cpu.name || 'CPU');
<<<<<<< HEAD
    if ($('ov-cpu-name')) $('ov-cpu-name').title = cpu.name || '';
    setText('ov-cpu-temp', fmt(cpu.temperature, '°C', 1));
    setText('ov-cpu-freq', fmtClock(cpu.frequency_mhz));
    setText('ov-gpu-name', gpu.name || 'GPU');
    if ($('ov-gpu-name')) $('ov-gpu-name').title = gpu.name || '';
=======
    setText('ov-cpu-temp', fmt(cpu.temperature, '°C', 1));
    setText('ov-cpu-freq', fmtClock(cpu.frequency_mhz));
    setText('ov-gpu-name', gpu.name || 'GPU');
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    setText('ov-gpu-temp', fmt(gpu.temperature, '°C', 1));
    setText('ov-gpu-mem', gpu.memory_used != null ? `${fmt(gpu.memory_used, 'MB', 0)} VRAM` : '—');
    setText('ov-ram-used', ram.used != null ? `${fmt(ram.used, 'GB', 1)} used` : '—');
    setText('ov-ram-avail', fmt(ram.available ?? ram.free, 'GB', 1));
    setText('ov-disk-label', disk.label ? `(${disk.label})` : '');
    setText('ov-disk-free', disk.free_space != null ? `${fmt(disk.free_space, 'GB', 1)} free` : '—');
<<<<<<< HEAD
    setText('ov-disk-read', `${fmt(disk.read_mbs ?? disk.read_speed, 'MB/s', 1)} read`);
    setText('ov-disk-write', `${fmt(disk.write_mbs ?? disk.write_speed, 'MB/s', 1)} write`);
=======
    setText('ov-disk-rw', `${fmt(disk.read_mbs ?? disk.read_speed, 'MB/s', 1)} ↓  ${fmt(disk.write_mbs ?? disk.write_speed, 'MB/s', 1)} ↑`);
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267

    setText('ov-net-down', fmt(net.download_mbps ?? net.download_speed_mbps, 'Mbps', 2));
    setText('ov-net-up', fmt(net.upload_mbps ?? net.upload_speed_mbps, 'Mbps', 2));
    setText('ov-net-totals', `${fmtBytesPair(net.received, net.bytes_recv_mb)} in · ${fmtBytesPair(net.sent, net.bytes_sent_mb)} out`);

    setText('cpu-usage', fmt(cpu.usage, '%', 1));
    setBar('cpu-usage-bar', cpu.usage);
    setText('cpu-temperature', fmt(cpu.temperature, '°C', 1));
    setText('cpu-frequency-current', fmtClock(cpu.frequency_mhz));
    setText('cpu-frequency-base', fmtClock(cpu.frequency_base_mhz));
    setText('cpu-cores', cpu.cores && cpu.threads ? `${cpu.cores} / ${cpu.threads}` : '—');
    setText('perf-cpu-name', cpu.name || '—');
    renderCores(cpu.per_core);

    setText('gpu-name', gpu.name || '—');
    setText('gpu-utilization', fmt(gpu.utilization, '%', 1));
    setBar('gpu-util-bar', gpu.utilization);
    setText('gpu-temperature', fmt(gpu.temperature, '°C', 1));
    const vram = (gpu.memory_used != null && gpu.memory_total != null)
        ? `${fmt(gpu.memory_used, '', 0)} / ${fmt(gpu.memory_total, 'MB', 0)}`
        : '—';
    setText('gpu-memory', vram);
    setBar('gpu-mem-bar', gpu.memory_percent);
    setText('gpu-clock', fmtClock(gpu.clock_mhz));
    setText('gpu-power', fmt(gpu.power_w, 'W', 1));
    setText('gpu-fan', fmt(gpu.fan_percent, '%', 0));

    setText('ram-usage', fmt(ram.usage, '%', 1));
    setBar('ram-usage-bar', ram.usage);
    setText('ram-used', fmt(ram.used, 'GB', 2));
    setText('ram-available', fmt(ram.available ?? ram.free, 'GB', 2));
    setText('ram-total', fmt(ram.total, 'GB', 2));

    setText('disk-rw', `${fmt(disk.read_mbs ?? disk.read_speed, 'MB/s', 2)} read · ${fmt(disk.write_mbs ?? disk.write_speed, 'MB/s', 2)} write`);
    renderDrives(disk.drives || []);

    setText('network-download-speed', fmt(net.download_mbps ?? net.download_speed_mbps, 'Mbps', 2));
    setText('network-upload-speed', fmt(net.upload_mbps ?? net.upload_speed_mbps, 'Mbps', 2));
    setText('network-received', fmtBytesPair(net.received, net.bytes_recv_mb));
    setText('network-sent', fmtBytesPair(net.sent, net.bytes_sent_mb));

    pushSpark(net.download_mbps ?? net.download_speed_mbps, net.upload_mbps ?? net.upload_speed_mbps);
}

function renderCores(cores) {
    const box = $('cpu-cores-bars');
    if (!box) return;
    if (!cores || !cores.length) {
        box.innerHTML = '';
        return;
    }
    box.innerHTML = cores.map(v => {
        const n = Math.max(0, Math.min(100, num(v) ?? 0));
        return `<span title="${n}%"><i style="height:${n}%"></i></span>`;
    }).join('');
}

function renderDrives(drives) {
    const box = $('disk-list');
    if (!box) return;
    if (!drives.length) {
        box.innerHTML = '<p class="muted">No drives found</p>';
        return;
    }
    box.innerHTML = drives.map(d => {
        const pct = num(d.percent) ?? 0;
        const cls = levelClass(pct);
        return `<div class="drive">
            <div class="drive-top">
                <strong>${d.device}</strong>
                <span class="muted">${fmt(d.used_gb, '', 1)} / ${fmt(d.total_gb, 'GB', 1)} · ${fmt(d.free_gb, 'GB', 1)} free</span>
            </div>
            <div class="bar"><i class="${cls}" style="width:${pct}%"></i></div>
        </div>`;
    }).join('');
}

function pushSpark(down, up) {
<<<<<<< HEAD
    const max = 72;
=======
    const max = 40;
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    state.netHistory.down.push(num(down) ?? 0);
    state.netHistory.up.push(num(up) ?? 0);
    if (state.netHistory.down.length > max) state.netHistory.down.shift();
    if (state.netHistory.up.length > max) state.netHistory.up.shift();
    drawSpark();
}

<<<<<<< HEAD
function rateLabel(v) {
    if (v >= 100) return `${Math.round(v)}`;
    if (v >= 10) return v.toFixed(1);
    return v.toFixed(2);
}

function sparkPath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
    }
}

function drawSparkCanvas(canvas, down, up) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width || canvas.clientWidth || 600));
    const h = Math.max(96, Math.floor(rect.height || canvas.clientHeight || 132));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pad = { l: 42, r: 12, t: 14, b: 16 };
    const peak = Math.max(0.4, ...down, ...up) * 1.12;
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const slots = 72;

    ctx.font = '11px "Segoe UI Variable", "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
        const y = pad.t + (plotH * i) / 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(w - pad.r, y);
        ctx.stroke();
        const value = peak * (1 - i / 3);
        ctx.fillStyle = 'rgba(168, 176, 194, 0.72)';
        ctx.fillText(i === 3 ? '0' : rateLabel(value), pad.l - 8, y);
    }

    const toPoints = (series) => series.map((v, i) => {
        const slot = slots - series.length + i;
        const x = pad.l + (slot / (slots - 1)) * plotW;
        const y = pad.t + plotH - (Math.max(0, v) / peak) * plotH;
        return [x, y];
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l - 2, pad.t - 8, plotW + 14, plotH + 18);
    ctx.clip();

    const paint = (series, stroke, fill) => {
        if (series.length < 2) return;
        const pts = toPoints(series);
        sparkPath(ctx, pts);
        ctx.lineTo(pts[pts.length - 1][0], pad.t + plotH);
        ctx.lineTo(pts[0][0], pad.t + plotH);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
        g.addColorStop(0, fill);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fill();

        sparkPath(ctx, pts);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();

        const last = pts[pts.length - 1];
        ctx.beginPath();
        ctx.arc(last[0], last[1], 6, 0, Math.PI * 2);
        ctx.fillStyle = stroke === '#5aa7ff' ? 'rgba(90,167,255,0.22)' : 'rgba(167,139,250,0.24)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(last[0], last[1], 3.2, 0, Math.PI * 2);
        ctx.fillStyle = stroke;
        ctx.fill();
    };

    paint(down, '#5aa7ff', 'rgba(90, 167, 255, 0.28)');
    paint(up, '#a78bfa', 'rgba(167, 139, 250, 0.22)');
    ctx.restore();
}

function drawSpark() {
    const down = state.netHistory.down;
    const up = state.netHistory.up;
    document.querySelectorAll('canvas.spark').forEach(canvas => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) return;
        drawSparkCanvas(canvas, down, up);
    });
=======
function drawSpark() {
    const canvas = $('net-spark');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const down = state.netHistory.down;
    const up = state.netHistory.up;
    const peak = Math.max(0.1, ...down, ...up);
    const plot = (series, color) => {
        if (series.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        series.forEach((v, i) => {
            const x = (i / (maxLen(series) - 1)) * w;
            const y = h - 6 - (v / peak) * (h - 12);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
    };
    function maxLen(s) { return Math.max(s.length, 2); }
    plot(down, '#5aa7ff');
    plot(up, '#8b94ff');
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
}

async function pollMetrics() {
    const data = await api.fetchMetrics('/metrics/all');
    applyMetrics(data);
}

const processes = {
    async load() {
        const data = await api.fetchMetrics(`/processes?sort_by=${state.processSort}&limit=12`);
        if (!data || !data.processes) return;
        this.render($('ov-processes'), data.processes.slice(0, 5), false);
        this.render($('processes-list'), data.processes, true);
    },
    render(container, items, canKill) {
        if (!container) return;
        if (!items.length) {
            container.innerHTML = '<p class="muted">No processes</p>';
            return;
        }
        container.innerHTML = items.map(p => `
            <div class="proc-row">
                <span class="name" title="${p.name} · PID ${p.pid}">${p.name}</span>
                <span class="metrics">${fmt(p.cpu_percent, '%', 1)} CPU · ${fmt(p.memory_mb, 'MB', 0)}</span>
<<<<<<< HEAD
                ${canKill ? `<button class="kill-btn" data-pid="${p.pid}">End</button>` : ''}
=======
                ${canKill ? `<button class="kill-btn" data-pid="${p.pid}">End</button>` : `<span class="muted">${fmt(p.cpu_percent, '%', 0)}</span>`}
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
            </div>
        `).join('');
        container.querySelectorAll('.kill-btn').forEach(btn => {
            btn.addEventListener('click', () => this.kill(Number(btn.dataset.pid)));
        });
    },
    kill(pid) {
        system.showConfirmation(`End process ${pid}? Unsaved work in that app may be lost.`, async () => {
            try {
                const result = await api.postRequest('/processes/kill', { pid });
                toast(result.message || 'Process ended');
                this.load();
            } catch (error) {
                toast(error.message || 'Could not end process');
            }
        });
    }
};

const speedTest = {
    running: false,
    async run() {
        if (this.running) return;
        this.running = true;
        showStatus('speed-test', 'Testing connection… this can take a minute.');
        setText('down-speed', '—');
        setText('up-speed', '—');
        setText('ping', '—');
        try {
            const response = await fetch('/speed_test');
            const data = await response.json();
            if (!response.ok || data.error) {
                showStatus('speed-test', data.error || 'Speed test failed.', 'err');
            } else {
                setText('down-speed', fmt(data.download_speed, 'Mbps', 2));
                setText('up-speed', fmt(data.upload_speed, 'Mbps', 2));
                setText('ping', fmt(data.ping, 'ms', 1));
                showStatus('speed-test', 'Speed test finished.', 'ok');
                setTimeout(() => hideStatus('speed-test'), 2500);
            }
        } catch (error) {
            showStatus('speed-test', 'Network error. Try again.', 'err');
        } finally {
            this.running = false;
        }
    }
};

const audio = {
<<<<<<< HEAD
    signature: '',
    dragging: false,
    paintSlider(input) {
        input.style.setProperty('--p', `${input.value}%`);
        const pct = input.closest('.volume-row')?.querySelector('.vol-pct');
        if (pct) pct.textContent = `${input.value}%`;
    },
    async updateControls() {
        if (this.dragging) return;
=======
    async updateControls() {
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
        const data = await api.fetchMetrics('/get_audio_sessions');
        const container = $('volume-controls-container');
        if (!container || !data) return;
        if (!data.sessions || !data.sessions.length) {
<<<<<<< HEAD
            this.signature = '';
            container.innerHTML = '<p class="muted center">No active audio sessions</p>';
            return;
        }
        const signature = data.sessions.map(s => `${s.name}:${Math.round(s.volume || 0)}:${s.muted ? 1 : 0}`).join('|');
        if (signature === this.signature) return;
        this.signature = signature;
        container.innerHTML = data.sessions.map(session => {
            const level = Math.round(session.volume || 0);
            const muted = !!session.muted;
            return `
            <div class="volume-row${muted ? ' is-muted' : ''}">
                <span class="vol-ico">${icon(muted ? 'mute' : 'volume')}</span>
                <span class="vol-name">${esc(session.name)}</span>
                <span class="vol-pct">${level}%</span>
                <input class="vol-slider" type="range" min="0" max="100" value="${level}" data-app="${esc(session.name)}" aria-label="${esc(session.name)} volume" style="--p:${level}%">
                <button type="button" class="vol-mute" data-app="${esc(session.name)}" data-mute="${muted ? '1' : '0'}" title="${muted ? 'Unmute' : 'Mute'}" aria-label="${muted ? 'Unmute' : 'Mute'}">${icon(muted ? 'mute' : 'volume')}</button>
            </div>`;
        }).join('');
        container.querySelectorAll('.vol-slider').forEach(input => {
            input.addEventListener('input', () => {
                this.dragging = true;
                this.paintSlider(input);
            });
            const release = () => setTimeout(() => { this.dragging = false; }, 350);
            input.addEventListener('change', () => this.setVolume(input.dataset.app, Number(input.value) / 100));
            input.addEventListener('pointerup', release);
            input.addEventListener('pointercancel', release);
        });
        container.querySelectorAll('.vol-mute').forEach(btn => {
            btn.addEventListener('click', () => this.toggleMute(btn.dataset.app, btn.dataset.mute === '1'));
        });
    },
    async setVolume(appName, level) {
        const next = Math.max(0, Math.min(1, level));
        await api.postRequest('/set_volume', { app_name: appName, level: next });
        this.signature = '';
        this.dragging = false;
        setTimeout(() => this.updateControls(), 280);
    },
    async toggleMute(appName, muted) {
        await api.postRequest('/set_volume', { app_name: appName, level: muted ? 0.5 : 0 });
        this.signature = '';
        setTimeout(() => this.updateControls(), 280);
=======
            container.innerHTML = '<p class="muted center">No active audio sessions</p>';
            return;
        }
        container.innerHTML = data.sessions.map(session => `
            <div class="volume-buttons">
                ${icon('volume')}
                <span>${session.name}</span>
                <span class="muted">${Math.round(session.volume || 0)}%</span>
                <button data-app="${session.name}" data-delta="0.1" title="Louder">${icon('plus')}</button>
                <button data-app="${session.name}" data-delta="-0.1" title="Quieter">${icon('minus')}</button>
                <button data-app="${session.name}" data-mute="${session.muted ? '1' : '0'}" title="Mute">${icon(session.muted ? 'mute' : 'volume')}</button>
            </div>
        `).join('');
        container.querySelectorAll('button[data-delta]').forEach(btn => {
            btn.addEventListener('click', () => this.adjustVolume(btn.dataset.app, Number(btn.dataset.delta)));
        });
        container.querySelectorAll('button[data-mute]').forEach(btn => {
            btn.addEventListener('click', () => this.toggleMute(btn.dataset.app, btn.dataset.mute === '1'));
        });
    },
    async adjustVolume(appName, delta) {
        const sessions = await api.fetchMetrics('/get_audio_sessions');
        const session = sessions?.sessions?.find(s => s.name === appName);
        if (!session) return;
        const next = Math.max(0, Math.min(1, ((session.volume || 0) / 100) + delta));
        await api.postRequest('/set_volume', { app_name: appName, level: next });
        setTimeout(() => this.updateControls(), 250);
    },
    async toggleMute(appName, muted) {
        await api.postRequest('/set_volume', { app_name: appName, level: muted ? 0.5 : 0 });
        setTimeout(() => this.updateControls(), 250);
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    }
};

const system = {
    showConfirmation(message, onConfirm) {
        const modal = document.createElement('div');
        modal.classList.add('modal-overlay');
        modal.innerHTML = `<div class="modal"><p>${message}</p><div class="modal-buttons">
            <button class="yes-button" id="confirm-yes">Yes</button>
            <button class="no-button" id="confirm-no">Cancel</button>
        </div></div>`;
        document.body.appendChild(modal);
        $('confirm-yes').addEventListener('click', () => { onConfirm(); modal.remove(); });
        $('confirm-no').addEventListener('click', () => modal.remove());
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    },
    async executeAction(endpoint, actionName) {
        try {
            await api.postRequest(endpoint);
            toast(`${actionName} started`);
        } catch (error) {
            toast(`Could not ${actionName.toLowerCase()}`);
        }
    }
};

function sendCommand(command) {
    api.postRequest(`/media/${command}`).catch(() => toast('Media command failed'));
}

const cache = {
    async clearCache() {
        showStatus('loading-message', 'Clearing standby memory…');
        try {
            const response = await fetch('/clear_cache', { method: 'POST' });
            const data = await response.json();
            if (data.status === 'success') {
                showStatus('loading-message', data.message || 'Memory cleared.', 'ok');
            } else {
                showStatus('loading-message', data.message || 'Failed to clear memory.', 'err');
            }
        } catch (error) {
            showStatus('loading-message', 'Could not clear memory.', 'err');
        }
    },
    async clearTempFiles() {
        showStatus('disk-loading-message', 'Clearing temporary files…');
        try {
            const response = await fetch('/clear_temp_files', { method: 'POST' });
            const data = await response.json();
            if (data.status === 'success') {
                showStatus('disk-loading-message', data.message || 'Temp files cleared.', 'ok');
            } else {
                showStatus('disk-loading-message', data.message || 'Failed to clear temp files.', 'err');
            }
        } catch (error) {
            showStatus('disk-loading-message', 'Could not clear temp files.', 'err');
        }
    }
};

const updater = {
    async checkForUpdates() {
        try {
            const response = await fetch('/check-update');
            if (!response.ok) return;
            const data = await response.json();
            const banner = $('update-message');
            if (banner) banner.hidden = data !== true;
        } catch (error) { /* ignore */ }
    },
    async updateApp() {
        try {
            await api.postRequest('/update');
            toast('Update started. The app will restart.');
        } catch (error) {
            toast('Update failed.');
        }
    }
};

const systemInfo = {
    async load() {
        const data = await api.fetchMetrics('/system_info');
        const box = $('system-info-content');
        if (!box) return;
        if (!data || data.error) {
<<<<<<< HEAD
            box.innerHTML = '<article class="card"><p class="muted">Could not load system information.</p></article>';
            return;
        }

        const os = data.os || {};
        const osName = [os.system, os.release].filter(Boolean).join(' ') || 'Windows';
        const build = os.version ? String(os.version).replace(/^.*?(\d+\.\d+\.\d+).*/, '$1') : '';
        const hostname = data.hostname || data.network?.hostname || 'This PC';
        const cpuClock = data.cpu?.base_mhz
            ? fmtClock(data.cpu.base_mhz)
            : (data.cpu?.max_frequency && data.cpu.max_frequency !== '—' ? data.cpu.max_frequency : null);

        const cards = [];
        cards.push(this.card('Computer', [
            ['PC name', hostname],
            ['Operating system', osName],
            ['Build', build],
            ['Architecture', os.architecture ? String(os.architecture).replace(/bit$/i, '-bit') : null]
        ], 'system'));
        cards.push(this.card('Processor', [
            ['Model', data.cpu?.model],
            ['Cores / threads', data.cpu?.physical_cores != null
                ? `${data.cpu.physical_cores} cores · ${data.cpu.logical_cores} threads` : null],
            ['Base clock', cpuClock]
        ], 'cpu'));
        cards.push(this.card('Memory', [
            ['Installed', data.memory?.total_gb != null ? `${data.memory.total_gb} GB` : null],
            ['Available now', data.memory?.available_gb != null ? `${data.memory.available_gb} GB` : null]
        ], 'ram'));
        if (data.motherboard) {
            cards.push(this.card('Motherboard', [
                ['Manufacturer', data.motherboard.manufacturer],
                ['Model', data.motherboard.product]
            ], 'system'));
        }

        const drives = (data.disk || []).map(d => {
            const pct = num(d.percent) ?? 0;
            return `<div class="sys-drive">
                <div class="drive-top">
                    <div>
                        <strong>${esc(d.device)}</strong>
                        <div class="muted">${esc(d.fstype || 'Disk')} · ${esc(d.mountpoint || '')}</div>
                    </div>
                    <span class="muted">${fmt(d.used_gb, '', 1)} / ${fmt(d.total_gb, 'GB', 1)} used</span>
                </div>
                <div class="bar"><i class="${levelClass(pct)}" style="width:${pct}%"></i></div>
                <div class="sys-drive-free">${fmt(d.free_gb, 'GB', 1)} free</div>
            </div>`;
        }).join('');

        const ifaces = (data.network?.interfaces || []).filter(i => i.is_up);
        const nics = ifaces.map(i => {
            const addrs = (i.addresses || []).map(a => a.address).filter(Boolean);
            return `<div class="sys-nic">
                <div class="sys-nic-top">
                    <strong>${esc(i.name)}</strong>
                    <span class="muted">${esc(i.speed || '—')}</span>
                </div>
                <div class="sys-nic-addrs">${addrs.length ? addrs.map(esc).join('<br>') : 'No IP address'}</div>
            </div>`;
        }).join('');

        box.innerHTML = `
            <article class="card sys-identity">
                <img class="brand-logo" src="/static/icon.png" alt="">
                <div>
                    <h2>${esc(hostname)}</h2>
                    <p class="muted">${esc(osName)}${build ? ` · Build ${esc(build)}` : ''}${os.architecture ? ` · ${esc(String(os.architecture).replace(/bit$/i, '-bit'))}` : ''}</p>
                </div>
            </article>
            <div class="sys-card-grid">${cards.join('')}</div>
            ${drives ? `<article class="card span-2"><header class="card-head"><h2>Storage</h2></header><div class="sys-drive-list">${drives}</div></article>` : ''}
            ${nics ? `<article class="card span-2"><header class="card-head"><h2>Network adapters</h2><span class="muted">${ifaces.length} connected</span></header><div class="sys-nic-list">${nics}</div></article>` : ''}
        `;
    },
    card(title, rows, iconName) {
        const body = rows.filter(r => r[1] && r[1] !== '—').map(([k, v]) =>
            `<div class="stat-row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`
        ).join('');
        if (!body) return '';
        return `<article class="card">
            <header class="card-head">
                <h2>${icon(iconName)} ${esc(title)}</h2>
            </header>
            ${body}
        </article>`;
    }
};

=======
            box.innerHTML = '<p class="muted">Could not load system information.</p>';
            return;
        }
        let html = '';
        html += block('Computer', [
            ['Name', data.hostname || data.network?.hostname],
            ['OS', data.os ? `${data.os.system} ${data.os.release}` : null],
            ['Architecture', data.os?.architecture]
        ]);
        html += block('CPU', [
            ['Model', data.cpu?.model],
            ['Cores', data.cpu ? `${data.cpu.physical_cores} physical / ${data.cpu.logical_cores} logical` : null],
            ['Base clock', data.cpu?.max_frequency]
        ]);
        html += block('Memory', [
            ['Installed', data.memory ? `${data.memory.total_gb} GB` : null],
            ['Available', data.memory ? `${data.memory.available_gb} GB` : null]
        ]);
        if (data.motherboard) {
            html += block('Motherboard', [
                ['Manufacturer', data.motherboard.manufacturer],
                ['Product', data.motherboard.product]
            ]);
        }
        if (data.disk?.length) {
            html += `<div class="sys-block"><h3>Storage</h3>${data.disk.map(d =>
                `<div class="sys-row"><strong>${d.device}</strong> · ${d.fstype || ''} · ${d.used_gb} / ${d.total_gb} GB (${d.percent}%)</div>`
            ).join('')}</div>`;
        }
        const ifaces = (data.network?.interfaces || []).filter(i => i.is_up);
        if (ifaces.length) {
            html += `<div class="sys-block"><h3>Network adapters</h3>${ifaces.map(i => {
                const addr = (i.addresses || []).map(a => a.address).filter(Boolean).join(', ');
                return `<div class="sys-row"><strong>${i.name}</strong> · ${i.speed}<div class="muted">${addr}</div></div>`;
            }).join('')}</div>`;
        }
        box.innerHTML = html || '<p class="muted">No system information available</p>';
    }
};

function block(title, rows) {
    const body = rows.filter(r => r[1] && r[1] !== '—').map(([k, v]) =>
        `<div class="stat-row"><span>${k}</span><strong>${v}</strong></div>`
    ).join('');
    return body ? `<div class="sys-block"><h3>${title}</h3>${body}</div>` : '';
}

>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
const networkMonitor = {
    async loadConnections() {
        const data = await api.fetchMetrics('/network_connections?limit=20');
        const box = $('network-connections-list');
        if (!box) return;
        const list = data?.connections || [];
        if (!list.length) {
            box.innerHTML = '<p class="muted">No active connections</p>';
            return;
        }
        box.innerHTML = list.map(c => `
            <div class="conn-row">
                <div class="who">${c.process_name} <span class="muted">PID ${c.pid} · ${c.status}</span></div>
                <div class="addr">${c.local_address} → ${c.remote_address}</div>
            </div>
        `).join('');
    }
};

const fileExplorer = {
    currentPath: '~',
    async load(path = null) {
        if (!path) path = this.currentPath;
        const data = await api.fetchMetrics(`/files/list?path=${encodeURIComponent(path)}`);
        const list = $('file-explorer-list');
        if (!data || data.error) {
<<<<<<< HEAD
            if (list) list.innerHTML = `<p class="muted">${esc(data?.error || 'Could not load files')}</p>`;
            setText('files-count', 'Unavailable');
=======
            if (list) list.innerHTML = `<p class="muted">${data?.error || 'Could not load files'}</p>`;
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
            return;
        }
        this.currentPath = data.path;
        const input = $('file-explorer-path');
        if (input) input.value = data.path;
<<<<<<< HEAD
        this.renderBreadcrumb(data.path);
        this.render(data.items || []);
    },
    renderBreadcrumb(fullPath) {
        const nav = $('file-breadcrumb');
        if (!nav) return;
        const crumbs = this.pathCrumbs(fullPath);
        nav.innerHTML = crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return last
                ? `<span class="crumb current">${esc(c.label)}</span>`
                : `<button type="button" class="crumb" data-path="${esc(c.path)}">${esc(c.label)}</button><span class="crumb-sep">/</span>`;
        }).join('');
        nav.querySelectorAll('button.crumb').forEach(btn => {
            btn.addEventListener('click', () => this.load(btn.dataset.path));
        });
    },
    pathCrumbs(fullPath) {
        const win = /\\/.test(fullPath) || /^[A-Za-z]:/.test(fullPath);
        const bits = fullPath.replace(/\\/g, '/').replace(/\/+$/, '').split('/').filter(Boolean);
        return bits.map((bit, i) => {
            const slice = bits.slice(0, i + 1);
            let p;
            if (win) {
                p = slice.length === 1 && slice[0].endsWith(':')
                    ? `${slice[0]}\\`
                    : `${slice[0]}\\${slice.slice(1).join('\\')}`;
            } else {
                p = '/' + slice.join('/');
            }
            return { label: bit, path: p };
        });
    },
    fileType(item) {
        if (item.is_dir) return 'Folder';
        const idx = item.name.lastIndexOf('.');
        if (idx <= 0) return 'File';
        return `${item.name.slice(idx + 1).toUpperCase()} file`;
    },
    formatDate(ts) {
        if (!ts) return '—';
        const d = new Date(ts * 1000);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    },
    render(items) {
        const container = $('file-explorer-list');
        if (!container) return;
        const folders = items.filter(i => i.is_dir).length;
        const files = items.length - folders;
        const countBits = [];
        if (folders) countBits.push(`${folders} folder${folders === 1 ? '' : 's'}`);
        if (files) countBits.push(`${files} file${files === 1 ? '' : 's'}`);
        setText('files-count', countBits.join(' · ') || 'Empty folder');

        if (!items.length) {
            container.innerHTML = '<div class="empty-state compact"><p class="empty-title">This folder is empty</p><p class="muted">Go back or open another path.</p></div>';
            return;
        }
        container.innerHTML = items.map(item => `
            <div class="file-explorer-item" data-path="${esc(item.path)}" data-dir="${item.is_dir}">
                <span class="file-kind ${item.is_dir ? 'dir' : 'file'}">${icon(item.is_dir ? 'files' : 'file')}</span>
                <div class="file-explorer-item-info">
                    <div class="file-explorer-item-name">${esc(item.name)}</div>
                    <div class="file-explorer-item-details">${item.is_dir ? 'Folder' : this.formatSize(item.size)}</div>
                </div>
                <span class="file-meta-type">${esc(this.fileType(item))}</span>
                <span class="file-meta-size">${item.is_dir ? '—' : this.formatSize(item.size)}</span>
                <span class="file-meta-date">${this.formatDate(item.modified)}</span>
                <span class="file-action">${item.is_dir ? 'Open' : 'Download'}</span>
=======
        const crumb = $('breadcrumb-path');
        if (crumb) crumb.textContent = data.path;
        this.render(data.items || []);
    },
    render(items) {
        const container = $('file-explorer-list');
        if (!container) return;
        if (!items.length) {
            container.innerHTML = '<p class="muted center">Empty folder</p>';
            return;
        }
        container.innerHTML = items.map(item => `
            <div class="file-explorer-item" data-path="${item.path.replace(/"/g, '&quot;')}" data-dir="${item.is_dir}">
                ${icon(item.is_dir ? 'files' : 'file')}
                <div class="file-explorer-item-info">
                    <div class="file-explorer-item-name">${item.name}</div>
                    <div class="file-explorer-item-details">${item.is_dir ? 'Folder' : this.formatSize(item.size)}</div>
                </div>
                ${icon(item.is_dir ? 'chevron' : 'download')}
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
            </div>
        `).join('');
        container.querySelectorAll('.file-explorer-item').forEach(el => {
            el.addEventListener('click', () => {
                if (el.dataset.dir === 'true') this.load(el.dataset.path);
                else this.download(el.dataset.path);
            });
        });
    },
    formatSize(bytes) {
<<<<<<< HEAD
        const n = Number(bytes) || 0;
        if (n < 1024) return `${n} B`;
        if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
        if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
        return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
=======
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    },
    download(filePath) {
        window.open(`/files/download?path=${encodeURIComponent(filePath)}`, '_blank');
    },
    goToPath() { this.load($('file-explorer-path').value); },
    goBack() {
        const parts = this.currentPath.split(/[/\\]/).filter(Boolean);
        if (parts.length <= 1) return this.load('~');
        parts.pop();
<<<<<<< HEAD
        const parent = /^[A-Za-z]:$/.test(parts[0]) && parts.length === 1
            ? `${parts[0]}\\`
            : parts.join('\\');
        this.load(parent || '~');
=======
        this.load(parts.join('/') || '~');
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    },
    goHome() { this.load('~'); }
};

const remoteDesktop = {
    isActive: false,
    streamInterval: null,
    cursorUpdateInterval: null,
    screenSize: { width: 1920, height: 1080 },
    canvas: null,
    ctx: null,
    scale: 1,
    currentMousePos: { x: 0, y: 0 },
    touchpadMode: 'move',
    touchpadActive: false,
    touchpadInterval: null,
    touchpadVelocity: { x: 0, y: 0 },
<<<<<<< HEAD
    _loadingFrame: false,
    async start() {
        if (this.isActive) return;
        const sizeData = await api.fetchMetrics('/remote/screen_size');
        if (!sizeData || sizeData.available === false) {
            toast(sizeData?.error || 'Remote desktop unavailable');
            return;
        }
        this.screenSize = { width: sizeData.width, height: sizeData.height };
        this.canvas = $('remote-desktop-canvas');
        if (!this.canvas) return toast('Canvas missing');
        this.ctx = this.canvas.getContext('2d');
        this.currentMousePos = { x: this.screenSize.width / 2, y: this.screenSize.height / 2 };
        if ($('remote-idle')) $('remote-idle').hidden = true;
=======
    async start() {
        if (this.isActive) return;
        const sizeData = await api.fetchMetrics('/remote/screen_size');
        if (sizeData) this.screenSize = { width: sizeData.width, height: sizeData.height };
        this.canvas = $('remote-desktop-canvas');
        if (!this.canvas) return toast('Canvas missing');
        this.ctx = this.canvas.getContext('2d');
        this.updateCanvasSize();
        this.currentMousePos = { x: this.screenSize.width / 2, y: this.screenSize.height / 2 };
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
        $('remote-desktop-container').hidden = false;
        $('start-remote-desktop').hidden = true;
        $('stop-remote-desktop').hidden = false;
        this.isActive = true;
        this.updateStatus('Connected', '#3dd68c');
<<<<<<< HEAD
        this.updateCanvasSize();
        requestAnimationFrame(() => {
            this.updateCanvasSize();
            this.updateFrame();
            this.drawCursorIndicator();
        });
        this.streamInterval = setInterval(() => this.updateFrame(), 200);
        this.cursorUpdateInterval = setInterval(() => this.updateCursorPosition(), 100);
        this.setupEventListeners();
=======
        this.streamInterval = setInterval(() => this.updateFrame(), 100);
        this.cursorUpdateInterval = setInterval(() => this.updateCursorPosition(), 100);
        this.setupEventListeners();
        this.drawCursorIndicator();
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    },
    stop() {
        if (!this.isActive) return;
        this.isActive = false;
        clearInterval(this.streamInterval);
        clearInterval(this.cursorUpdateInterval);
        clearInterval(this.touchpadInterval);
        this.streamInterval = this.cursorUpdateInterval = this.touchpadInterval = null;
        $('remote-desktop-container').hidden = true;
<<<<<<< HEAD
        if ($('remote-idle')) $('remote-idle').hidden = false;
=======
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
        $('start-remote-desktop').hidden = false;
        $('stop-remote-desktop').hidden = true;
        this.updateStatus('Disconnected', '#f07178');
    },
    async updateFrame() {
<<<<<<< HEAD
        if (!this.isActive || this._loadingFrame || !this.canvas?.width) return;
        this._loadingFrame = true;
        const img = new Image();
        img.onload = () => {
            this._loadingFrame = false;
            if (!this.ctx || !this.canvas || !this.isActive) return;
            this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
            this.drawCursorIndicator();
        };
        img.onerror = () => { this._loadingFrame = false; };
        img.src = '/remote/frame?t=' + Date.now();
=======
        if (!this.isActive) return;
        const data = await api.fetchMetrics('/remote/frame');
        if (!data?.image) return;
        const img = new Image();
        img.onload = () => {
            if (!this.ctx || !this.canvas) return;
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
            this.drawCursorIndicator();
        };
        img.src = 'data:image/png;base64,' + data.image;
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    },
    updateCanvasSize() {
        if (!this.canvas) return;
        const container = $('remote-desktop-viewer');
<<<<<<< HEAD
        const maxWidth = Math.max(container?.clientWidth || 0, 1);
        if (maxWidth < 8) return;
=======
        const maxWidth = container ? container.clientWidth : 800;
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
        const maxHeight = Math.min(window.innerHeight * 0.55, 720);
        const aspect = this.screenSize.width / this.screenSize.height;
        let width = maxWidth;
        let height = width / aspect;
        if (height > maxHeight) { height = maxHeight; width = height * aspect; }
<<<<<<< HEAD
        this.canvas.width = Math.round(width);
        this.canvas.height = Math.round(height);
        this.scale = this.canvas.width / this.screenSize.width;
        this.scaleX = this.screenSize.width / this.canvas.width;
        this.scaleY = this.screenSize.height / this.canvas.height;
=======
        this.canvas.width = width;
        this.canvas.height = height;
        this.scale = width / this.screenSize.width;
        this.scaleX = this.screenSize.width / width;
        this.scaleY = this.screenSize.height / height;
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    },
    setupEventListeners() {
        if (!this.canvas || this._bound) return;
        this._bound = true;
        let isMouseDown = false;
        let lastX = 0, lastY = 0;
        this.canvas.addEventListener('mousedown', (e) => {
            isMouseDown = true;
            const coords = this.getCanvasCoordinates(e);
            lastX = coords.x; lastY = coords.y;
            this.currentMousePos = coords;
            this.moveMouse(coords.x, coords.y, false);
        });
        this.canvas.addEventListener('mousemove', (e) => {
            const coords = this.getCanvasCoordinates(e);
            if (isMouseDown) {
                this.moveMouse(coords.x - lastX, coords.y - lastY, true);
                lastX = coords.x; lastY = coords.y;
            } else {
                this.currentMousePos = coords;
                this.drawCursorIndicator();
                this.updateCursorPosition();
            }
        });
        this.canvas.addEventListener('mouseup', (e) => {
            if (!isMouseDown) return;
            isMouseDown = false;
            const coords = this.getCanvasCoordinates(e);
            this.moveMouse(coords.x, coords.y, false).then(() => setTimeout(() => this.clickMouse('left'), 40));
        });
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const coords = this.getCanvasCoordinates(e);
            this.moveMouse(coords.x, coords.y, false).then(() => setTimeout(() => this.clickMouse('right'), 40));
        });
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const coords = this.getTouchCoordinates(e.touches[0]);
            lastX = coords.x; lastY = coords.y;
            this.currentMousePos = coords;
            this.moveMouse(coords.x, coords.y, false);
        });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const coords = this.getTouchCoordinates(e.touches[0]);
            this.moveMouse(coords.x - lastX, coords.y - lastY, true);
            lastX = coords.x; lastY = coords.y;
        });
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!e.changedTouches.length) return;
            const coords = this.getTouchCoordinates(e.changedTouches[0]);
            this.moveMouse(coords.x, coords.y, false).then(() => setTimeout(() => this.clickMouse('left'), 40));
        });
        this.setupTouchpadController();
        window.addEventListener('resize', () => { if (this.isActive) this.updateCanvasSize(); });
    },
    setupTouchpadController() {
        const touchpad = $('touchpad-area');
        if (!touchpad) return;
        const indicator = $('touchpad-indicator');
        let isTouching = false;
        let lastMoveX = 0, lastMoveY = 0;
        const handleStart = (x, y) => {
            isTouching = true;
            const rect = touchpad.getBoundingClientRect();
            lastMoveX = x - rect.left;
            lastMoveY = y - rect.top;
            if (indicator) {
                indicator.style.left = lastMoveX + 'px';
                indicator.style.top = lastMoveY + 'px';
                indicator.classList.add('active');
            }
            this.touchpadActive = true;
            this.touchpadVelocity = { x: 0, y: 0 };
            clearInterval(this.touchpadInterval);
            this.touchpadInterval = setInterval(() => {
                if (!this.touchpadActive) return;
                if (this.touchpadMode === 'move') {
                    const dx = this.touchpadVelocity.x * 0.9;
                    const dy = this.touchpadVelocity.y * 0.9;
                    if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) this.moveMouse(dx, dy, true);
                } else if (Math.abs(this.touchpadVelocity.y) > 0.3) {
                    this.scrollMouse(-this.touchpadVelocity.y * 0.5);
                }
            }, 16);
        };
        const handleMove = (x, y) => {
            if (!isTouching) return;
            const rect = touchpad.getBoundingClientRect();
            const currentX = x - rect.left;
            const currentY = y - rect.top;
            if (indicator) { indicator.style.left = currentX + 'px'; indicator.style.top = currentY + 'px'; }
            const deltaX = currentX - lastMoveX;
            const deltaY = currentY - lastMoveY;
            lastMoveX = currentX; lastMoveY = currentY;
            const centerX = rect.width / 2, centerY = rect.height / 2;
            const dist = Math.sqrt((currentX - centerX) ** 2 + (currentY - centerY) ** 2);
            const maxDistance = Math.min(rect.width, rect.height) / 2;
            const normalized = dist / maxDistance;
            if (normalized < 0.12 && Math.abs(deltaX) < 2 && Math.abs(deltaY) < 2) {
                this.touchpadVelocity = { x: 0, y: 0 };
                return;
            }
            const sensitivity = 0.35 + normalized * 0.45;
            this.touchpadVelocity = { x: deltaX * sensitivity, y: deltaY * sensitivity };
        };
        const handleEnd = () => {
            isTouching = false;
            this.touchpadActive = false;
            this.touchpadVelocity = { x: 0, y: 0 };
            indicator?.classList.remove('active');
            clearInterval(this.touchpadInterval);
        };
        touchpad.addEventListener('mousedown', (e) => { e.preventDefault(); handleStart(e.clientX, e.clientY); });
        touchpad.addEventListener('mousemove', (e) => { if (isTouching) { e.preventDefault(); handleMove(e.clientX, e.clientY); } });
        touchpad.addEventListener('mouseup', (e) => { e.preventDefault(); handleEnd(); });
        touchpad.addEventListener('mouseleave', () => { if (isTouching) handleEnd(); });
        touchpad.addEventListener('touchstart', (e) => { e.preventDefault(); handleStart(e.touches[0].clientX, e.touches[0].clientY); });
        touchpad.addEventListener('touchmove', (e) => { if (isTouching) { e.preventDefault(); handleMove(e.touches[0].clientX, e.touches[0].clientY); } });
        touchpad.addEventListener('touchend', (e) => { e.preventDefault(); handleEnd(); });
        $('touchpad-mode-toggle')?.addEventListener('click', () => {
            this.touchpadMode = this.touchpadMode === 'move' ? 'scroll' : 'move';
            const label = this.touchpadMode === 'move' ? 'Move' : 'Scroll';
            setText('touchpad-mode-indicator', label);
            setText('mode-text', label);
        });
    },
    getCanvasCoordinates(e) {
        const rect = this.canvas.getBoundingClientRect();
<<<<<<< HEAD
        if (!rect.width || !rect.height) return { x: 0, y: 0 };
        const x = Math.round((e.clientX - rect.left) * (this.screenSize.width / rect.width));
        const y = Math.round((e.clientY - rect.top) * (this.screenSize.height / rect.height));
=======
        const x = Math.round((e.clientX - rect.left) * this.scaleX);
        const y = Math.round((e.clientY - rect.top) * this.scaleY);
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
        return {
            x: Math.max(0, Math.min(this.screenSize.width, x)),
            y: Math.max(0, Math.min(this.screenSize.height, y))
        };
    },
    getTouchCoordinates(touch) { return this.getCanvasCoordinates(touch); },
    async moveMouse(x, y, relative) {
        try {
            await fetch('/remote/mouse/move', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ x, y, relative })
            });
            if (relative) {
                this.currentMousePos.x += x;
                this.currentMousePos.y += y;
            } else {
                this.currentMousePos = { x, y };
            }
            this.currentMousePos.x = Math.max(0, Math.min(this.screenSize.width, this.currentMousePos.x));
            this.currentMousePos.y = Math.max(0, Math.min(this.screenSize.height, this.currentMousePos.y));
            this.drawCursorIndicator();
            this.updateCursorPosition();
        } catch (error) { /* ignore */ }
    },
    async clickMouse(button) {
        try {
            await fetch('/remote/mouse/click', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ button })
            });
        } catch (error) { /* ignore */ }
    },
    async scrollMouse(clicks) {
        try {
            const coords = this.currentMousePos;
            await fetch('/remote/mouse/scroll', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...coords, clicks })
            });
        } catch (error) { /* ignore */ }
    },
    async sendKey(key) {
        await fetch('/remote/keyboard/press', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key })
        });
    },
    async typeText(text) {
        await fetch('/remote/keyboard/type', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });
    },
    updateStatus(message, color) {
        const status = $('remote-desktop-status');
        if (status) status.innerHTML = `<span style="color:${color}">●</span> ${message}`;
    },
    drawCursorIndicator() {
        if (!this.ctx || !this.canvas || !this.isActive) return;
        const x = this.currentMousePos.x * this.scale;
        const y = this.currentMousePos.y * this.scale;
        this.ctx.strokeStyle = '#3dd68c';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(x - 12, y); this.ctx.lineTo(x + 12, y);
        this.ctx.moveTo(x, y - 12); this.ctx.lineTo(x, y + 12);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.arc(x, y, 5, 0, Math.PI * 2);
        this.ctx.stroke();
    },
    updateCursorPosition() {
        setText('remote-cursor-position', `${Math.round(this.currentMousePos.x)}, ${Math.round(this.currentMousePos.y)}`);
    }
};

const POWER = {
    lock: { endpoint: '/lock', name: 'Lock', message: 'Lock this PC?' },
    logout: { endpoint: '/logout', name: 'Logout', message: 'Sign out of Windows? Save your work first.' },
    restart: { endpoint: '/restart', name: 'Restart', message: 'Restart this PC? Unsaved work will be lost.' },
    shutdown: { endpoint: '/shutdown', name: 'Shutdown', message: 'Shut down this PC? This cannot be undone.' },
    exit: { endpoint: '/exit', name: 'Close app', message: 'Close Monitor? Remote access will stop.' }
};

function showView(name) {
    if (name === 'more') {
        $('more-sheet').hidden = false;
        return;
    }
    state.view = name;
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
    document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === name);
    });
    $('more-sheet').hidden = true;
    if (name === 'system') systemInfo.load();
    if (name === 'files') fileExplorer.load(fileExplorer.currentPath);
    if (name === 'processes') processes.load();
<<<<<<< HEAD
    if (name === 'overview' || name === 'network') requestAnimationFrame(() => drawSpark());
    if (name === 'network') networkMonitor.loadConnections();
    if (name === 'remote' && remoteDesktop.isActive) {
        requestAnimationFrame(() => remoteDesktop.updateCanvasSize());
    }
=======
    if (name === 'network') networkMonitor.loadConnections();
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
}

function copyLan() {
    const chip = $('lan-chip');
    const url = chip?.dataset.url;
    if (!url) return;
    const done = () => {
        chip.classList.add('copied');
        toast('Address copied');
        setTimeout(() => chip.classList.remove('copied'), 1500);
    };
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopy(url, done));
    } else {
        fallbackCopy(url, done);
    }
}

function fallbackCopy(text, done) {
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
    done();
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', () => showView(btn.dataset.view));
    });
    document.querySelectorAll('[data-close-sheet]').forEach(el => {
        el.addEventListener('click', () => { $('more-sheet').hidden = true; });
    });
    $('open-more')?.addEventListener('click', () => { $('more-sheet').hidden = false; });

    $('lan-chip')?.addEventListener('click', copyLan);

    const powerMenu = $('power-menu');
    $('power-toggle')?.addEventListener('click', (e) => {
        e.stopPropagation();
        powerMenu.hidden = !powerMenu.hidden;
    });
    document.addEventListener('click', () => { if (powerMenu) powerMenu.hidden = true; });
    powerMenu?.addEventListener('click', (e) => e.stopPropagation());
    powerMenu?.querySelectorAll('button[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
            powerMenu.hidden = true;
            const spec = POWER[btn.dataset.action];
            if (!spec) return;
            system.showConfirmation(spec.message, async () => {
                if (btn.dataset.action === 'exit') {
                    try { await fetch('/exit', { method: 'POST' }); } catch (e) { /* server exits */ }
                    toast('Closing…');
                    return;
                }
                system.executeAction(spec.endpoint, spec.name);
            });
        });
    });

    $('update-message')?.addEventListener('click', () => updater.updateApp());
    $('clear-cache')?.addEventListener('click', () => cache.clearCache());
    $('clear-temp-files')?.addEventListener('click', () => cache.clearTempFiles());
    $('start-speed-test')?.addEventListener('click', () => speedTest.run());
    $('proc-sort')?.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.processSort = btn.dataset.sort;
            $('proc-sort').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
            processes.load();
        });
    });

    $('file-explorer-go')?.addEventListener('click', () => fileExplorer.goToPath());
    $('file-explorer-back')?.addEventListener('click', () => fileExplorer.goBack());
    $('file-explorer-home')?.addEventListener('click', () => fileExplorer.goHome());
    $('file-explorer-path')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') fileExplorer.goToPath(); });

    $('start-remote-desktop')?.addEventListener('click', () => remoteDesktop.start());
    $('stop-remote-desktop')?.addEventListener('click', () => remoteDesktop.stop());
    $('touchpad-left-click')?.addEventListener('click', () => remoteDesktop.isActive && remoteDesktop.clickMouse('left'));
    $('touchpad-right-click')?.addEventListener('click', () => remoteDesktop.isActive && remoteDesktop.clickMouse('right'));
    $('touchpad-scroll-up')?.addEventListener('click', () => remoteDesktop.isActive && remoteDesktop.scrollMouse(15));
    $('touchpad-scroll-down')?.addEventListener('click', () => remoteDesktop.isActive && remoteDesktop.scrollMouse(-15));
    $('remote-send-key')?.addEventListener('click', () => {
        const input = $('remote-keyboard-input');
        const value = input?.value.trim();
        if (!value) return;
        const special = ['enter', 'space', 'tab', 'escape', 'backspace', 'delete'];
        if (value.length === 1 || special.includes(value.toLowerCase())) remoteDesktop.sendKey(value.toLowerCase());
        else remoteDesktop.typeText(value);
        input.value = '';
    });
    $('remote-keyboard-input')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') $('remote-send-key').click();
    });

    pollMetrics();
    processes.load();
    audio.updateControls();
    updater.checkForUpdates();
    fileExplorer.load('~');
    networkMonitor.loadConnections();

<<<<<<< HEAD
    window.addEventListener('resize', () => drawSpark());

=======
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    setInterval(pollMetrics, CONFIG.METRICS_UPDATE_INTERVAL);
    setInterval(() => processes.load(), CONFIG.PROCESS_INTERVAL);
    setInterval(() => audio.updateControls(), CONFIG.AUDIO_UPDATE_INTERVAL);
    setInterval(() => networkMonitor.loadConnections(), CONFIG.CONNECTION_INTERVAL);
    setInterval(() => updater.checkForUpdates(), CONFIG.UPDATE_CHECK_INTERVAL);
});

window.sendCommand = sendCommand;
window.audio = audio;
window.fileExplorer = fileExplorer;
window.remoteDesktop = remoteDesktop;
