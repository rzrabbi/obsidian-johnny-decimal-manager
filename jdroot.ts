// Path rules for the JD root folder. An empty root path means the vault root.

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
