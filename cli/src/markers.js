// Template markers. A source file stays a working app; the installer reads
// these comments to keep or drop lines for the options someone picked.
//
//   // @lgs-if dashboard | api      block start (any comment style)
//   // @lgs-end                     block end (blocks nest)
//   code();  // @lgs mongo          keep this one line only when true
//   a();  // @lgs-swap views: b();  use the text after the colon when true
//
// Expressions use flag names with ! (not), & (and), | (or) and parentheses.

const BLOCK = /^\s*(?:\/\/|#|<!--|\/\*|\{\/\*)\s*@lgs-(if\s+(.+?)|end)\s*(?:-->|\*\/\}|\*\/)?\s*$/;
const SWAP = /^(\s*)(.*?)\s*(?:\/\/|#|<!--)\s*@lgs-swap\s+([\w\s!&|()-]+?):\s?(.*?)\s*(?:-->)?$/;
const INLINE = /^(.*?)\s*(?:\/\/|#|<!--|\/\*)\s*@lgs\s+([\w\s!&|()-]+?)\s*(?:-->|\*\/)?\s*$/;

export function evaluate(expr, flags) {
    const tokens = expr.match(/[\w-]+|[!&|()]/g) ?? [];
    let pos = 0;
    const peek = () => tokens[pos];
    const take = () => tokens[pos++];

    function or() {
        let value = and();
        while (peek() === '|') {
            take();
            value = and() || value;
        }
        return value;
    }
    function and() {
        let value = not();
        while (peek() === '&') {
            take();
            value = not() && value;
        }
        return value;
    }
    function not() {
        if (peek() === '!') {
            take();
            return !not();
        }
        return atom();
    }
    function atom() {
        const token = take();
        if (token === '(') {
            const value = or();
            if (take() !== ')') throw new Error(`Missing ) in "${expr}"`);
            return value;
        }
        if (!token || !/^[\w-]+$/.test(token)) throw new Error(`Bad marker expression "${expr}"`);
        if (!(token in flags)) throw new Error(`Unknown flag "${token}" in "${expr}"`);
        return Boolean(flags[token]);
    }

    const value = or();
    if (pos !== tokens.length) throw new Error(`Bad marker expression "${expr}"`);
    return value;
}

export function hasMarkers(text) {
    return text.includes('@lgs');
}

export function applyMarkers(text, flags, name = 'file') {
    const lines = text.split('\n');
    const out = [];
    const stack = [];
    let keep = true;

    lines.forEach((line, index) => {
        const block = line.match(BLOCK);
        if (block) {
            if (block[1] === 'end') {
                if (!stack.length) throw new Error(`${name}:${index + 1}: @lgs-end without @lgs-if`);
                keep = stack.pop();
            } else {
                stack.push(keep);
                keep = keep && evaluate(block[2], flags);
            }
            return;
        }
        if (!keep) return;

        const swap = line.match(SWAP);
        if (swap) {
            out.push(swap[1] + (evaluate(swap[3], flags) ? swap[4] : swap[2]).trimEnd());
            return;
        }

        const inline = line.match(INLINE);
        if (inline && !line.includes('@lgs-')) {
            if (evaluate(inline[2], flags)) out.push(inline[1].trimEnd());
            return;
        }
        out.push(line);
    });

    if (stack.length) throw new Error(`${name}: @lgs-if without @lgs-end`);

    const kept = collapseBlankLines(out);
    // A dropped first line, like an import, must not leave the file starting blank.
    while (lines[0].trim() !== '' && kept.length > 1 && kept[0].trim() === '') kept.shift();
    return kept.join('\n');
}

// Dropped blocks can leave two blank lines in a row; keep at most one.
function collapseBlankLines(lines) {
    return lines.filter((line, i) => !(line.trim() === '' && i > 0 && lines[i - 1].trim() === ''));
}
