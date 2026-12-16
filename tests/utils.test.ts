import { test } from "node:test";
import assert from "node:assert/strict";
import { getNextAvailableJD, parseJD } from "../utils";
import { find, makeTree } from "./obsidian-stub";

test('parseJD reads areas, categories and items', () => {
    assert.equal(parseJD('10-19')?.type, 'area');
    assert.equal(parseJD('10-29'), null);
    assert.equal(parseJD('11')?.type, 'category');
    assert.equal(parseJD('11.1')?.itemId, '11.01');
    assert.equal(parseJD('abc'), null);
});

test('next number in a category follows the highest item', () => {
    const root = makeTree(['10-19 Finance/11 Tax/11.01 A.md', '10-19 Finance/11 Tax/11.04 B/']);
    assert.equal(getNextAvailableJD(find(root, '10-19 Finance/11 Tax')), '11.05');
});

test('next number in a full area is null', () => {
    const root = makeTree(['10-19 Finance/19 Last/']);
    assert.equal(getNextAvailableJD(find(root, '10-19 Finance')), null);
});
