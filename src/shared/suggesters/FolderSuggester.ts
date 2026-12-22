import { AbstractInputSuggest, TextComponent, TFolder } from "obsidian";
import { plugin } from "@shared/utils/plugin-service-locator";


export class FolderSuggest extends AbstractInputSuggest<TFolder> {
  /**
   * TextComponent.setValue()로 변경한 데이터는 onChange 이벤트가 발생하지 않음.
   * FolderSuggest.selectSuggestion()가 호출되고 나서 onChange를 발생시켜줘야함
   */
  #onSelectCbs: ((path: string) => void)[];


  constructor(private textComponent: TextComponent) {
    super(plugin().app, textComponent.inputEl);
    this.#onSelectCbs = [];
    textComponent.inputEl.blur();
  }

  getSuggestions(inputStr: string): TFolder[] {
    const lowerCaseInputStr = inputStr.toLowerCase();
    return plugin().app.vault.getAllFolders(true)
    .filter(folder => folder.path.toLowerCase().includes(lowerCaseInputStr))
    .slice(0, 1000);
  }

  override selectSuggestion(value: TFolder, __: MouseEvent | KeyboardEvent): void {
    this.setValue(value.path);
    this.#onSelectCbs.forEach(cb => cb(value.path));
    this.close();
  }

  onChange(callback: (value: string) => void): FolderSuggest {
    this.textComponent.onChange(callback);
    this.#onSelectCbs.push(callback);
    return this;
  }
  
  override renderSuggestion(folder: TFolder, el: HTMLElement): void {
    el.setText(folder.path);
  }

  setPlaceholder(placeholder: string): FolderSuggest {
    this.textComponent.setPlaceholder(placeholder);
    return this;
  }

  setDefaultValue(value: string): FolderSuggest {
    this.textComponent.setValue(value);
    return this;
  }
}
