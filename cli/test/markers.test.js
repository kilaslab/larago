import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyMarkers, evaluate } from '../src/markers.js';

const flags = { ui: true, api: false, dashboard: true, mongo: false, redis: true };

test('evaluates not, and, or and parentheses', () => {
    assert.equal(evaluate('ui', flags), true);
    assert.equal(evaluate('!ui', flags), false);
    assert.equal(evaluate('api | mongo', flags), false);
    assert.equal(evaluate('ui & redis', flags), true);
    assert.equal(evaluate('!(api | mongo) & dashboard', flags), true);
    assert.throws(() => evaluate('nope', flags), /Unknown flag/);
    assert.throws(() => evaluate('ui &', flags), /Bad marker/);
});

test('keeps or drops inline lines and strips the marker', () => {
    const src = ['a := 1 // @lgs ui', 'b := 2 // @lgs mongo', '# x # @lgs redis', 'plain'].join('\n');
    assert.equal(applyMarkers(src, flags), ['a := 1', '# x', 'plain'].join('\n'));
});

test('handles nested blocks in any comment style', () => {
    const src = [
        'start',
        '// @lgs-if ui',
        'ui line',
        '<!-- @lgs-if mongo -->',
        'mongo line',
        '<!-- @lgs-end -->',
        '# @lgs-end',
        '/* @lgs-if api */',
        'api line',
        '/* @lgs-end */',
        'end',
    ].join('\n');
    assert.equal(applyMarkers(src, flags), ['start', 'ui line', 'end'].join('\n'));
});

test('collapses blank lines left by dropped blocks', () => {
    const src = ['a', '', '// @lgs-if api', 'x', '// @lgs-end', '', 'b'].join('\n');
    assert.equal(applyMarkers(src, flags), ['a', '', 'b'].join('\n'));
    // A dropped first line leaves no blank line at the top.
    assert.equal(applyMarkers(['import x; // @lgs api', '', 'b'].join('\n'), flags), 'b');
});

test('reports unbalanced blocks', () => {
    assert.throws(() => applyMarkers('// @lgs-if ui\nx', flags), /without @lgs-end/);
    assert.throws(() => applyMarkers('x\n// @lgs-end', flags), /without @lgs-if/);
});

test('swaps a line for the text after the colon when the flag is on', () => {
    const src = ['\treturn inertia.Render("dashboard") // @lgs-swap ui: return web.View("dashboard", nil)', '\tx() // @lgs-swap mongo: y()', '<p>a</p> <!-- @lgs-swap ui & redis: <p>b</p> -->'].join('\n');
    assert.equal(applyMarkers(src, flags), ['\treturn web.View("dashboard", nil)', '\tx()', '<p>b</p>'].join('\n'));
});
