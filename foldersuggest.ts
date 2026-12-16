import { AbstractInputSuggest, App, TFolder } from "obsidian";

export class FolderSuggest extends AbstractInputSuggest<TFolder> {
    constructor(app: App, private inputEl: HTMLInputElement) {
        super(app, inputEl);
        this.onSelect(folder => {
            this.setValue(folder.path);
            this.inputEl.trigger('input');
            this.close();
        });
    }

    protected getSuggestions(query: string): TFolder[] {
        const lower = query.toLowerCase();
        return this.app.vault.getAllLoadedFiles().filter((file): file is TFolder =>
            file instanceof TFolder && !file.isRoot() && file.path.toLowerCase().includes(lower));
    }

    renderSuggestion(folder: TFolder, el: HTMLElement): void {
        el.setText(folder.path);
    }
}
