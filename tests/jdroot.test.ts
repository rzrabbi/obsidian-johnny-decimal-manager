import { test } from "node:test";
import assert from "node:assert/strict";
import { getJDLevel, isDirectChild, isInsideRoot, normalizeRootPath, updateRootOnRename } from "../jdroot";
import { findAreaFolder } from "../utils";
import { find, makeTree } from "./obsidian-stub";

test('normalizeRootPath treats a bare slash as the vault root', () => {
    assert.equal(normalizeRootPath(' /Work/JD/ '), 'Work/JD');
    assert.equal(normalizeRootPath('/'), '');
});

test('isInsideRoot does not match a sibling with a longer name', () => {
    assert.equal(isInsideRoot('Work/10-19 A', 'Work'), true);
    assert.equal(isInsideRoot('Work2/10-19 A', 'Work'), false);
    assert.equal(isInsideRoot('Work', 'Work'), false);
    assert.equal(isInsideRoot('anything', ''), true);
});

test('isDirectChild is true one level below the root only', () => {
    assert.equal(isDirectChild('Work/10-19 A', 'Work'), true);
    assert.equal(isDirectChild('Work/10-19 A/11 B', 'Work'), false);
    assert.equal(isDirectChild('10-19 A', ''), true);
});

test('updateRootOnRename follows the root folder and its parents', () => {
    assert.equal(updateRootOnRename('A/JD', 'A', 'B'), 'B/JD');
    assert.equal(updateRootOnRename('A/JD', 'A/JD', 'A/New'), 'A/New');
    assert.equal(updateRootOnRename('Work2', 'Work', 'X'), 'Work2');
    assert.equal(updateRootOnRename('', 'A', 'B'), '');
});

test('findAreaFolder only searches the folder it is given', () => {
    const vault = makeTree(['10-19 Home/', 'Work/10-19 Finance/']);
    assert.equal(findAreaFolder(find(vault, 'Work'), '10-19')?.path, 'Work/10-19 Finance');
});

test('getJDLevel only accepts folders in their JD place', () => {
    const vault = makeTree([
        '10-19 Finance/11 Tax/11.01 Item/', '10-19 Finance/10 Management/',
        '20-29 Home/11 Misplaced/', 'Archive/11 Tax/',
    ]);
    const level = (path: string) => getJDLevel(find(vault, path), vault);
    assert.equal(getJDLevel(vault, vault), 'root');
    assert.equal(level('10-19 Finance'), 'area');
    assert.equal(level('10-19 Finance/11 Tax'), 'category');
    assert.equal(level('10-19 Finance/10 Management'), 'category');
    assert.equal(level('20-29 Home/11 Misplaced'), null);
    assert.equal(level('10-19 Finance/11 Tax/11.01 Item'), null);
    assert.equal(level('Archive'), null);
    assert.equal(level('Archive/11 Tax'), null);
});
