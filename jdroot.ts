// Path rules for the JD root folder. An empty root path means the vault root.
import type { TFolder } from "obsidian";
import { extractJDPrefix, parseJD, ParsedJD } from "./utils";

export type JDLevel = 'root' | 'area' | 'category';

export function normalizeRootPath(input: string): string {
    return input.trim().replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
}

export function isInsideRoot(path: string, rootPath: string): boolean {
    return rootPath === '' || path.startsWith(`${rootPath}/`);
}

export function isDirectChild(path: string, rootPath: string): boolean {
    if (!isInsideRoot(path, rootPath)) return false;
    const relative = rootPath === '' ? path : path.substring(rootPath.length + 1);
    return relative !== '' && !relative.includes('/');
}

export function updateRootOnRename(rootPath: string, oldPath: string, newPath: string): string {
    if (rootPath === oldPath) return newPath;
    if (rootPath.startsWith(`${oldPath}/`)) return newPath + rootPath.substring(oldPath.length);
    return rootPath;
}

function parseFolderName(folder: TFolder): ParsedJD | null {
    const prefix = extractJDPrefix(folder.name);
    return prefix ? parseJD(prefix) : null;
}

/** Where a folder sits in the JD tree, or null if it is not a place JD items can go. */
export function getJDLevel(folder: TFolder, root: TFolder): JDLevel | null {
    if (folder.path === root.path) return 'root';

    const parent = folder.parent;
    const parsed = parseFolderName(folder);
    if (!parent || !parsed) return null;

    if (parent.path === root.path) return parsed.type === 'area' ? 'area' : null;

    if (getJDLevel(parent, root) !== 'area') return null;
    const area = parseFolderName(parent);
    if (!area || area.logicalAreaBase !== parsed.logicalAreaBase) return null;

    // "10" parses as an area, but inside an area it is the management category.
    const isManagement = parsed.type === 'area' && extractJDPrefix(folder.name)?.length === 2;
    return parsed.type === 'category' || isManagement ? 'category' : null;
}
