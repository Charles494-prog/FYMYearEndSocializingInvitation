const start = new Date('2026-12-28T18:00:00+08:00').getTime();
const dayEnd = new Date('2026-12-29T00:00:00+08:00').getTime();
const box = document.getElementById('countdown');
const lead = document.getElementById('count-lead');
const units = Object.fromEntries([...box.querySelectorAll('[data-u]')].map((el) => [el.dataset.u, el]));

function tick() {
    const now = Date.now();
    const left = Math.max(0, Math.floor((start - now) / 1000));
    if (left === 0) {
        box.classList.add('done');
        lead.textContent = now < dayEnd ? 'Ngayon na po ang ating pagtitipon.' : 'Maraming salamat po sa lahat ng dumalo!';
        return;
    }
    units.d.textContent = Math.floor(left / 86400);
    units.h.textContent = Math.floor(left / 3600) % 24;
    units.m.textContent = Math.floor(left / 60) % 60;
    units.s.textContent = left % 60;
    setTimeout(tick, 1000 - (now % 1000));
}
box.hidden = false;
tick();
