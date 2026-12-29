import { describe, expect, it } from 'vitest';
import { createPace } from '../scene';

const run = (...times: number[]) => {
    const pace = createPace();
    return times.map(pace).filter((step) => step !== 'keep');
};
const frames = (count: number, ms: number) => Array<number>(count).fill(ms);

describe('the slow-frame rule', () => {
    it('keeps the resolution at 30 ms a frame or less', () => {
        expect(run(...frames(200, 16.7))).toEqual([]);
        expect(run(...frames(200, 30))).toEqual([]);
    });

    it('lowers the resolution above 30 ms a frame', () => {
        expect(run(...frames(20, 31))).toEqual(['lower']);
        expect(run(...frames(40, 90))).toEqual(['lower', 'lower']);
    });

    it('brings the stills back above 90 ms a frame', () => {
        expect(run(...frames(20, 91))).toEqual(['still']);
    });

    it('brings them back on the slowest device within four frames, however long each takes', () => {
        expect(run(...frames(4, 1000))).toEqual(['still']);
        expect(run(...frames(4, 5000))).toEqual(['still']);
    });

    it('does not give up for one long frame among quick ones', () => {
        expect(run(1000, ...frames(19, 16))).toEqual(['lower']);
        expect(run(400, ...frames(39, 16))).toEqual(['lower']);
    });
});
