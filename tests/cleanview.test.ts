import { test } from "node:test";
import assert from "node:assert/strict";
import { splitPrefix } from "../cleanview";

test('single style shortens an area range', () => {
    assert.deepEqual(splitPrefix('10-19 Finance', true, 'single'), { original: '10-19 ', shown: '10 ', rest: 'Finance' });
});

test('range style widens a single area at the root level', () => {
    assert.deepEqual(splitPrefix('10 Finance', true, 'range'), { original: '10 ', shown: '10-19 ', rest: 'Finance' });
});

test('area 00 keeps two digits', () => {
    assert.equal(splitPrefix('00 System', true, 'range')?.shown, '00-09 ');
    assert.equal(splitPrefix('00-09 System', true, 'single')?.shown, '00 ');
});

test('categories and items are shown as written', () => {
    assert.equal(splitPrefix('10 Management', false, 'range')?.shown, '10 ');
    assert.equal(splitPrefix('11.01 Tax', false, 'range')?.shown, '11.01 ');
});

test('a year is not a JD prefix', () => {
    assert.equal(splitPrefix('2024 Notes', true, 'range'), null);
});
