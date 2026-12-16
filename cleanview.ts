// Hides JD prefixes in the file explorer without ever changing names on disk.
import { isDirectChild, isInsideRoot } from "./jdroot";
import type { JDSettings } from "./main";

export interface SplitName {
    original: string;
    shown: string;
    rest: string;
}

const TITLE = '.nav-folder-title-content, .nav-file-title-content';
const MASK = 'jd-prefix-mask';
const ORIGINAL = 'data-jd-original-text';

export function splitPrefix(text: string, isRootLevel: boolean, style: 'range' | 'single'): SplitName | null {
    const range = text.match(/^(\d0)-(\d9)([\s_-])/);
    if (range && parseInt(range[1], 10) + 9 === parseInt(range[2], 10)) {
        const [original, start, , separator] = range;
        const shown = style === 'single' ? `${start}${separator}` : original;
        return { original, shown, rest: text.substring(original.length) };
    }

    const single = text.match(/^(\d{2}(?:\.\d{1,2})?)([\s_-])/);
    if (!single) return null;

    const [original, number, separator] = single;
    let shown = original;
    // A multiple of ten directly under the JD root is an area.
    if (style === 'range' && isRootLevel && /^\d0$/.test(number)) {
        const end = (parseInt(number, 10) + 9).toString().padStart(2, '0');
        shown = `${number}-${end}${separator}`;
    }
    return { original, shown, rest: text.substring(original.length) };
}

export class CleanView {
    private observer: MutationObserver | null = null;
    private readonly doc = activeDocument;

    constructor(private getSettings: () => JDSettings) {}

    start(): void {
        if (!this.observer) {
            this.observer = new MutationObserver(mutations => this.handle(mutations));
            this.observer.observe(this.doc.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['contenteditable']
            });
        }
        this.doc.querySelectorAll<HTMLElement>(TITLE).forEach(el => this.refresh(el));
    }

    stop(): void {
        this.observer?.disconnect();
        this.observer = null;
        this.doc.querySelectorAll<HTMLElement>(TITLE).forEach(el => this.unmask(el));
    }

    private handle(mutations: MutationRecord[]): void {
        for (const mutation of mutations) {
            const target = mutation.target;
            if (target.instanceOf(HTMLElement) && target.matches(TITLE)) this.refresh(target);

            mutation.addedNodes.forEach(node => {
                if (!node.instanceOf(HTMLElement)) return;
                if (node.matches(TITLE)) this.refresh(node);
                node.querySelectorAll<HTMLElement>(TITLE).forEach(el => this.refresh(el));
            });
        }
    }

    private refresh(el: HTMLElement): void {
        const masked = el.querySelector(`.${MASK}`) !== null;

        // Obsidian saves the title's text as the new name, so it must show the
        // real name for as long as it is being renamed.
        if (el.getAttribute('contenteditable') === 'true') {
            if (masked) this.selectAfterPrefix(el, this.unmask(el));
            return;
        }

        if (!masked) this.mask(el);
    }

    private mask(el: HTMLElement): void {
        const text = el.textContent;
        if (!text) return;

        const { areaNamingStyle, jdRootPath } = this.getSettings();
        const path = el.closest('.nav-folder-title, .nav-file-title')?.getAttribute('data-path') ?? '';
        if (!isInsideRoot(path, jdRootPath)) return;

        const parts = splitPrefix(text, isDirectChild(path, jdRootPath), areaNamingStyle);
        if (!parts) return;

        const span = createSpan({ cls: MASK, text: parts.shown });
        el.setAttribute(ORIGINAL, text);
        el.textContent = '';
        el.append(span, parts.rest);
    }

    /** Puts the real name back and returns the length of its hidden prefix. */
    private unmask(el: HTMLElement): number {
        const span = el.querySelector(`.${MASK}`);
        const original = el.getAttribute(ORIGINAL);
        if (!span || original === null) return 0;

        const rest = el.textContent?.substring(span.textContent?.length ?? 0) ?? '';
        el.textContent = original;
        el.removeAttribute(ORIGINAL);
        return original.length - rest.length;
    }

    private selectAfterPrefix(el: HTMLElement, prefixLength: number): void {
        const text = el.firstChild;
        const selection = this.doc.getSelection();
        if (!text || !selection) return;

        const range = this.doc.createRange();
        range.setStart(text, prefixLength);
        range.setEnd(text, text.textContent?.length ?? prefixLength);
        selection.removeAllRanges();
        selection.addRange(range);
    }
}
