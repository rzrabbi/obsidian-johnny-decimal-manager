// Minimal stand-in for the parts of the Obsidian API the logic under test uses.
export class TAbstractFile {
    constructor(public name: string, public path: string, public parent: TFolder | null) {}
}

export class TFile extends TAbstractFile {}

export class TFolder extends TAbstractFile {
    children: TAbstractFile[] = [];

    isRoot(): boolean {
        return this.parent === null;
    }
}

export function normalizePath(path: string): string {
    return path.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
}

/** Paths ending in "/" are folders. Returns the vault root. */
export function makeTree(paths: string[]): TFolder {
    const root = new TFolder('', '/', null);
    for (const path of paths) {
        const isFolder = path.endsWith('/');
        const parts = path.split('/').filter(Boolean);
        let current = root;
        parts.forEach((part, index) => {
            const childPath = parts.slice(0, index + 1).join('/');
            const existing = current.children.find(c => c.name === part);
            if (index === parts.length - 1 && !isFolder) {
                if (!existing) current.children.push(new TFile(part, childPath, current));
            } else if (existing instanceof TFolder) {
                current = existing;
            } else {
                const folder = new TFolder(part, childPath, current);
                current.children.push(folder);
                current = folder;
            }
        });
    }
    return root;
}

export function find(root: TFolder, path: string): TFolder {
    let current = root;
    for (const part of path.split('/')) {
        const child = current.children.find(c => c.name === part);
        if (!(child instanceof TFolder)) throw new Error(`No folder: ${path}`);
        current = child;
    }
    return current;
}
