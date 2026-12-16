import { test } from "node:test";
import assert from "node:assert/strict";
import { getNextAvailableJD, isFolderOnly, isSubmitKey, parseJD } from "../utils";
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
    assert.equal(getNextAvailableJD(find(root, '10-19 Finance/11 Tax'), root), '11.05');
});

test('next number in a full area is null', () => {
    const root = makeTree(['10-19 Finance/19 Last/']);
    assert.equal(getNextAvailableJD(find(root, '10-19 Finance'), root), null);
});

test('next area on the root starts at 10-19', () => {
    const root = makeTree([]);
    assert.equal(getNextAvailableJD(root, root), '10-19');
});

test('next area follows the highest area', () => {
    const root = makeTree(['10-19 A/', '20-29 B/']);
    assert.equal(getNextAvailableJD(root, root), '30-39');
});

test('next area is null when 90-99 is taken', () => {
    const root = makeTree(['90-99 Z/']);
    assert.equal(getNextAvailableJD(root, root), null);
});

test('the management category suggests items, not categories', () => {
    const root = makeTree(['10-19 Finance/10 Management/10.01 A.md']);
    assert.equal(getNextAvailableJD(find(root, '10-19 Finance/10 Management'), root), '10.02');
});

test('areas and categories can only be folders', () => {
    for (const id of ['10-19', '10', '11']) assert.equal(isFolderOnly(id), true, id);
    for (const id of ['11.01', '', 'abc']) assert.equal(isFolderOnly(id), false, id);
});

test('only a plain Enter press submits', () => {
    const enter = { key: 'Enter', isComposing: false, repeat: false, keyCode: 13 };
    assert.equal(isSubmitKey(enter), true);
    assert.equal(isSubmitKey({ ...enter, key: 'a', keyCode: 65 }), false);
    assert.equal(isSubmitKey({ ...enter, isComposing: true }), false);
    assert.equal(isSubmitKey({ ...enter, repeat: true }), false);
    // iOS ends composition before the keydown that confirms it; only keyCode 229 marks it.
    assert.equal(isSubmitKey({ ...enter, keyCode: 229 }), false);
});
