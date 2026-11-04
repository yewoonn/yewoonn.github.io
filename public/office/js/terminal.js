// An interactive terminal, after playground-macos (MIT, Xiaohan Zou): ls / cd / cat / clear / help,
// plus a few of our own (skills, open, whoami, date, echo), history with the arrow keys, tab completion,
// and the `rm -rf` easter egg.
import { TERMINAL_FS, SKILLS, APPS } from './config.js';

const PROMPT_USER = 'yewon@macbook-pro';
const EMOJIS = ['\\(o_o)/', '(˚Δ˚)b', '(^-^*)', '(╯‵□′)╯', '\\(°ˊДˋ°)/', '╰(‵□′)╯'];
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789落霞与孤鹜齐飞秋水共长天一色';

const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const linkify = (t) => esc(t).replace(/https?:\/\/\S+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, '<br>');

function fileText(f) {
    if (f.text === '__SKILLS__') return SKILLS.map((s) => `${s.category.padEnd(18)} ${s.items.join(', ')}`).join('\n');
    return f.text;
}

export function mountTerminal(root, { openApp }) {
    root.classList.add('term');
    root.innerHTML = `<div class="term-hello"><span class="term-green">ヽ(ˋ▽ˊ)ノ</span>: Hey, you found the terminal! Type <b>help</b> to get started.</div><div class="term-log"></div>`;
    const log = root.querySelector('.term-log');
    const history = []; let hIndex = 0;
    let path = [];
    const cwd = () => path.reduce((dir, n) => dir.find((x) => x.name === n && x.children).children, TERMINAL_FS);
    const dirName = () => (path.length ? path[path.length - 1] : '~');
    const resolve = (arg) => {   // walk `a/b/c` from the cwd (or ~) and return the node, or null
        if (!arg) return { node: { children: TERMINAL_FS }, parts: [] };
        let parts = arg === '~' ? [] : [...(arg.startsWith('~/') ? [] : path), ...arg.replace(/^~\//, '').split('/').filter(Boolean)];
        const out = [];
        for (const p of parts) { if (p === '.') continue; if (p === '..') { out.pop(); continue; } out.push(p); }
        let node = { children: TERMINAL_FS };
        for (const p of out) { node = (node.children || []).find((x) => x.name === p); if (!node) return null; }
        return { node, parts: out };
    };
    const print = (html, cls = '') => { const d = document.createElement('div'); d.className = `term-row ${cls}`.trim(); d.innerHTML = html; log.append(d); };

    const commands = {
        help: () => print(`<ul class="term-help">
            <li><b>cat &lt;file&gt;</b> — show a file</li>
            <li><b>cd &lt;dir&gt;</b> — change directory ("cd .." up, "cd" or "cd ~" home)</li>
            <li><b>ls</b> — list files and directories</li>
            <li><b>skills</b> — what I work with</li>
            <li><b>open &lt;app&gt;</b> — open ${APPS.filter((a) => !a.disabled).map((a) => a.id).join(' / ')}</li>
            <li><b>whoami</b>, <b>date</b>, <b>echo</b>, <b>clear</b></li>
            <li><b>rm -rf /</b> — :)</li>
            <li>↑ / ↓ history · Tab completes</li></ul>`),
        ls: (arg) => {
            const r = resolve(arg);
            if (!r) return print(`ls: ${esc(arg)}: No such file or directory`);
            const list = r.node.children || [r.node];
            print(`<div class="term-ls">${list.map((x) => `<span class="${x.children ? 'term-dir' : ''}">${esc(x.name)}</span>`).join('')}</div>`);
        },
        cd: (arg) => {
            const r = resolve(arg);
            if (!r) return print(`cd: no such file or directory: ${esc(arg)}`);
            if (!r.node.children) return print(`cd: not a directory: ${esc(arg)}`);
            path = r.parts;
        },
        cat: (arg) => {
            if (!arg) return print('cat: missing file');
            const r = resolve(arg);
            if (!r || r.node.children) return print(`cat: ${esc(arg)}: No such file or directory`);
            print(linkify(fileText(r.node)), 'term-pre');
        },
        skills: () => print(`<table class="term-table">${SKILLS.map((s) => `<tr><td class="term-green">✓</td><th>${esc(s.category)}</th><td>${esc(s.items.join(', '))}</td></tr>`).join('')}</table><div class="term-green">✓ ${SKILLS.length} of ${SKILLS.length} categories loaded (100%)</div>`),
        open: (arg) => {
            const app = APPS.find((a) => a.id === arg && !a.disabled);
            if (!app) return print(`open: unknown app: ${esc(arg || '')}. Try ${APPS.filter((a) => !a.disabled).map((a) => a.id).join(', ')}.`);
            openApp(app.id);
            print(`opening ${esc(app.label)}…`);
        },
        whoami: () => print('a visitor to Yewon\'s corner'),
        date: () => print(esc(new Date().toString())),
        echo: (arg, rest) => print(esc(rest)),
        clear: () => { log.replaceChildren(); },
        pwd: () => print(esc('~' + (path.length ? '/' + path.join('/') : ''))),
    };

    function complete(text) {
        const [cmd, arg] = text.split(/\s+/);
        if (arg === undefined) { const g = Object.keys(commands).find((c) => c.startsWith(cmd)); return g || text; }
        if (['cd', 'cat', 'ls'].includes(cmd)) {
            const i = arg.lastIndexOf('/');
            const base = i >= 0 ? arg.slice(0, i + 1) : '', frag = arg.slice(i + 1);
            const r = resolve(base || undefined);
            const g = (r?.node.children || []).find((x) => x.name.startsWith(frag) && (cmd !== 'cd' || x.children));
            return g ? `${cmd} ${base}${g.name}` : text;
        }
        if (cmd === 'open') { const g = APPS.find((a) => !a.disabled && a.id.startsWith(arg)); return g ? `open ${g.id}` : text; }
        return text;
    }

    let input;
    function newPrompt() {
        const row = document.createElement('div');
        row.className = 'term-row term-prompt';
        row.innerHTML = `<span class="term-user">${PROMPT_USER} <span class="term-green">${esc(dirName())}</span></span><span class="term-red">&gt;</span><input class="term-input" spellcheck="false" autocomplete="off" aria-label="Terminal command">`;
        log.append(row);
        input = row.querySelector('input');
        input.addEventListener('keydown', onKey);
        input.focus({ preventScroll: true });
        root.scrollTop = root.scrollHeight;
    }
    function onKey(e) {
        if (e.key === 'Enter') {
            const text = input.value.trim();
            input.readOnly = true;
            if (text) history.push(text);
            hIndex = history.length;
            if (/^rm\s+-rf/.test(text)) howDare();
            else if (text) {
                const [cmd, ...rest] = text.split(/\s+/);
                if (commands[cmd]) commands[cmd](rest[0], rest.join(' '));
                else print(`zsh: command not found: ${esc(cmd)}`);
            }
            newPrompt();
        } else if (e.key === 'ArrowUp') { if (history.length) { hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex]; } e.preventDefault(); }
        else if (e.key === 'ArrowDown') { if (history.length) { hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ''; } e.preventDefault(); }
        else if (e.key === 'Tab') { input.value = complete(input.value.trim()); e.preventDefault(); }
    }
    // rain animation adapted from https://codepen.io/P3R0/pen/MwgoKv (via playground-macos)
    function howDare() {
        const box = document.createElement('div');
        box.className = 'term-rain';
        box.innerHTML = `<canvas></canvas><div class="term-rain-text"><div class="term-rain-emoji">${EMOJIS[Math.floor(Math.random() * EMOJIS.length)]}</div><div class="term-rain-big">HOW DARE YOU!</div><div>Click to go back</div></div>`;
        root.append(box);
        const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
        canvas.width = root.clientWidth; canvas.height = root.clientHeight;
        const F = 12, drops = Array(Math.floor(canvas.width / F)).fill(1);
        const timer = setInterval(() => {
            ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#2e9244'; ctx.font = `${F}px arial`;
            drops.forEach((y, x) => { ctx.fillText(CHARS[Math.floor(Math.random() * CHARS.length)], x * F, y * F); drops[x] = y * F > canvas.height && Math.random() > 0.975 ? 1 : y + 1; });
        }, 33);
        box.addEventListener('click', () => { clearInterval(timer); box.remove(); input?.focus(); });
    }
    root.addEventListener('click', (e) => { if (!e.target.closest('a, input, .term-rain')) input?.focus(); });
    newPrompt();
    return { focus: () => input?.focus({ preventScroll: true }) };
}
