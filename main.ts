import { App, Plugin, PluginSettingTab, Setting, TFolder, Notice, setIcon } from "obsidian";
import { CleanView } from "./cleanview";
import { FolderSuggest } from "./foldersuggest";
import { getJDLevel, normalizeRootPath, updateRootOnRename } from "./jdroot";
import { JDItemModal } from "./modals";
import { getNextAvailableJD } from "./utils";

export interface JDSettings {
    cleanViewEnabled: boolean;
    areaNamingStyle: 'range' | 'single';
    showRibbonIcons: boolean;
    replaceNativeNewFolder: boolean;
    jdRootPath: string;
}

const DEFAULT_SETTINGS: JDSettings = {
    cleanViewEnabled: true,
    areaNamingStyle: 'range',
    showRibbonIcons: true,
    replaceNativeNewFolder: false,
    jdRootPath: ''
};

export default class JohnnyDecimalPlugin extends Plugin {
    settings: JDSettings;
    private cleanView: CleanView;
    private ribbonCreateEl: HTMLElement | null = null;
    private ribbonToggleEl: HTMLElement | null = null;

    async onload() {
        await this.loadSettings();
        this.cleanView = new CleanView(() => this.settings);

        // 1. Commands
        this.addCommand({
            id: 'create-jd-item',
            name: 'Create new item',
            callback: () => {
                new JDItemModal(this.app, this).open();
            }
        });

        this.addCommand({
            id: 'toggle-clean-view',
            name: 'Toggle clean view',
            callback: async () => {
                this.settings.cleanViewEnabled = !this.settings.cleanViewEnabled;
                await this.saveSettings();
                new Notice(this.settings.cleanViewEnabled ? "JD clean view: on" : "JD clean view: off");
            }
        });

        // 2. Ribbon icons
        this.ribbonCreateEl = this.addRibbonIcon('folder-plus', 'Create jd item', () => {
            new JDItemModal(this.app, this).open();
        });
        
        this.ribbonToggleEl = this.addRibbonIcon('eye', 'Toggle jd clean view', async () => {
            this.settings.cleanViewEnabled = !this.settings.cleanViewEnabled;
            await this.saveSettings();
            new Notice(this.settings.cleanViewEnabled ? "JD clean view: on" : "JD clean view: off");
        });
        
        this.updateRibbonIcons();

        // 3. Settings tab
        this.addSettingTab(new JDSettingsTab(this.app, this));

        // 4. File context menu (right click)
        this.registerEvent(
            this.app.workspace.on("file-menu", (menu, file) => {
                if (!(file instanceof TFolder)) return;
                const jdRoot = this.getJDRoot();
                if (!jdRoot || !getJDLevel(file, jdRoot)) return;

                menu.addItem((item) => {
                    item
                        .setTitle("Create jd item inside")
                        .setIcon("folder-plus")
                        .onClick(() => {
                            const nextJd = getNextAvailableJD(file, jdRoot);
                            if (!nextJd) {
                                new Notice("No free numbers left in this folder.");
                                return;
                            }
                            new JDItemModal(this.app, this, nextJd).open();
                        });
                });
            })
        );

        // Keep the JD root setting pointing at the same folder when it moves.
        this.registerEvent(
            this.app.vault.on("rename", async (file, oldPath) => {
                if (!(file instanceof TFolder)) return;
                const rootPath = updateRootOnRename(this.settings.jdRootPath, oldPath, file.path);
                if (rootPath !== this.settings.jdRootPath) {
                    this.settings.jdRootPath = rootPath;
                    await this.saveSettings();
                }
            })
        );

        // 5. Native "New folder" hijack
        this.registerDomEvent(activeDocument, 'click', (evt: MouseEvent) => {
            if (this.settings.replaceNativeNewFolder) {
                const target = evt.target as HTMLElement;
                // Match the icon, not the label: the label is translated. The Bookmarks
                // view uses the same icon, so stay inside the file explorer.
                const btn = target.closest('.workspace-leaf-content[data-type="file-explorer"] .nav-action-button');
                if (btn?.querySelector('.lucide-folder-plus')) {
                    evt.preventDefault();
                    evt.stopPropagation();
                    new JDItemModal(this.app, this).open();
                }
            }
        }, { capture: true });

        this.updateCleanViewClass();

        this.app.workspace.onLayoutReady(() => {
            this.cleanView.start();
        });
    }

    onunload() {
        this.cleanView.stop();
        activeDocument.body.classList.remove("jd-clean-view-active");
    }

    /** The folder that holds the areas, or null if the configured folder is missing. */
    getJDRoot(): TFolder | null {
        if (!this.settings.jdRootPath) return this.app.vault.getRoot();
        const folder = this.app.vault.getAbstractFileByPath(this.settings.jdRootPath);
        return folder instanceof TFolder ? folder : null;
    }

    missingRootMessage(): string {
        return `JD root folder not found: ${this.settings.jdRootPath}. Check the plugin settings.`;
    }

    async loadSettings() {
        const loadedData = (await this.loadData()) as Partial<JDSettings> | null;
        this.settings = { ...DEFAULT_SETTINGS, ...loadedData };
    }

    async saveSettings() {
        await this.saveData(this.settings);
        
        this.updateCleanViewClass();
        this.updateRibbonIcons();
        
        // Re-process all nodes when settings change.
        this.cleanView.stop();
        this.cleanView.start();
    }

    updateRibbonIcons() {
        if (this.ribbonCreateEl && this.ribbonToggleEl) {
            this.ribbonCreateEl.toggleClass('jd-hidden', !this.settings.showRibbonIcons);
            this.ribbonToggleEl.toggleClass('jd-hidden', !this.settings.showRibbonIcons);
        }
    }

    updateCleanViewClass() {
        if (this.settings.cleanViewEnabled) {
            activeDocument.body.classList.add("jd-clean-view-active");
            if (this.ribbonToggleEl) setIcon(this.ribbonToggleEl, 'eye-off');
        } else {
            activeDocument.body.classList.remove("jd-clean-view-active");
            if (this.ribbonToggleEl) setIcon(this.ribbonToggleEl, 'eye');
        }
    }
}

class JDSettingsTab extends PluginSettingTab {
    plugin: JohnnyDecimalPlugin;

    constructor(app: App, plugin: JohnnyDecimalPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;

        containerEl.empty();
        const infoEl = containerEl.createDiv({ cls: "jd-settings-info setting-item-description" });
        infoEl.createEl("p", { text: "Johnny.decimal gives everything a permanent address by breaking your structure into 10 areas, and each area into 10 categories." });

        const listEl = infoEl.createEl("ul");
        listEl.createEl("li", { text: "Area 10-19: finance" });
        listEl.createEl("li", { text: "Category 11: tax" });
        listEl.createEl("li", { text: "ID 11.01: tax returns 2024" });

        const rootDesc = 'Folder that contains your areas. Leave empty to use the vault root.';
        const rootSetting = new Setting(containerEl)
            .setName('Root folder')
            .setDesc(rootDesc)
            .addSearch(search => {
                new FolderSuggest(this.app, search.inputEl);
                search
                    .setValue(this.plugin.settings.jdRootPath)
                    .onChange(async (value) => {
                        const rootPath = normalizeRootPath(value);
                        if (rootPath && !(this.app.vault.getAbstractFileByPath(rootPath) instanceof TFolder)) {
                            const current = this.plugin.settings.jdRootPath || 'vault root';
                            rootSetting.setDesc(`Folder not found. Still using: ${current}`);
                            return;
                        }
                        rootSetting.setDesc(rootDesc);
                        this.plugin.settings.jdRootPath = rootPath;
                        await this.plugin.saveSettings();
                    });
            });

        new Setting(containerEl)
            .setName('Clean view')
            .setDesc('Visually hide the jd prefix in the file explorer.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.cleanViewEnabled)
                .onChange(async (value) => {
                    this.plugin.settings.cleanViewEnabled = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Area naming style')
            .setDesc('Choose how area folders should be formatted and displayed.')
            .addDropdown(drop => drop
                .addOption('range', 'Range')
                .addOption('single', 'Single')
                .setValue(this.plugin.settings.areaNamingStyle)
                .onChange(async (value) => {
                    this.plugin.settings.areaNamingStyle = value as 'range' | 'single';
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Show ribbon icons')
            .setDesc('Display the quick-action icons in the left sidebar.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.showRibbonIcons)
                .onChange(async (value) => {
                    this.plugin.settings.showRibbonIcons = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Replace native "new folder" button')
            .setDesc('Diverts the default Obsidian file explorer "new folder" button to open the johnny.decimal creation modal instead.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.replaceNativeNewFolder)
                .onChange(async (value) => {
                    this.plugin.settings.replaceNativeNewFolder = value;
                    await this.plugin.saveSettings();
                }));
    }
}
