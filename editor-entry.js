import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/languages/definitions/html/register.js';
import 'monaco-editor/languages/definitions/css/register.js';
import 'monaco-editor/language/html/monaco.contribution.js';
import 'monaco-editor/language/css/monaco.contribution.js';
import 'monaco-editor/languages/definitions/javascript/register.js';
import { javascriptDefaults, ScriptTarget, ModuleKind } from 'monaco-editor/language/typescript/monaco.contribution.js';
import 'monaco-editor/editor/contrib/find/browser/findController.js';
import 'monaco-editor/editor/contrib/format/browser/formatActions.js';
import 'monaco-editor/editor/contrib/folding/browser/folding.js';
import 'monaco-editor/editor/contrib/hover/browser/hoverContribution.js';
import 'monaco-editor/editor/contrib/suggest/browser/suggestController.js';
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js';
import 'monaco-editor/editor/contrib/comment/browser/comment.js';
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations.js';
import 'monaco-editor/editor/contrib/multicursor/browser/multicursor.js';
import { getLanguageService, getDefaultHTMLDataProvider, TokenType } from 'vscode-html-languageservice';
import { TextDocument } from 'vscode-languageserver-textdocument';

const assetRoot = new URL('./', document.currentScript.src);
self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    const file = label === 'html' ? 'html.worker.js' : label === 'css' ? 'css.worker.js' : ['javascript','typescript'].includes(label) ? 'ts.worker.js' : 'editor.worker.js';
    return new Worker(new URL(file, assetRoot));
  }
};

const editors = new Map();
javascriptDefaults.setCompilerOptions({target:ScriptTarget.ES2020, module:ModuleKind.ESNext, moduleDetection:3, allowNonTsExtensions:true, allowJs:true, checkJs:false, noEmit:true});
javascriptDefaults.setDiagnosticsOptions({noSyntaxValidation:false,noSemanticValidation:true});
const htmlService = getLanguageService();
const htmlTags = getDefaultHTMLDataProvider().provideTags();
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
monaco.languages.registerCompletionItemProvider('html', {
  provideCompletionItems(model, position) {
    const word = model.getWordUntilPosition(position);
    if (!/^[a-z][a-z0-9:-]*$/i.test(word.word)) return { suggestions: [] };
    const beforeWord = model.getLineContent(position.lineNumber).slice(0, word.startColumn - 1);
    if (!/^\s*$/.test(beforeWord)) return { suggestions: [] };
    const offset = model.getOffsetAt(position);
    const scanner = htmlService.createScanner(model.getValue());
    let token;
    do { token = scanner.scan(); }
    while (token !== TokenType.EOS && scanner.getTokenEnd() < offset);
    // Suggest bare tag names only in HTML text, never in attributes, comments or CSS.
    if (token !== TokenType.Content) return { suggestions: [] };
    const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);
    return { suggestions: htmlTags.filter(tag => tag.name.startsWith(word.word.toLowerCase())).map(tag => ({
      label: tag.name,
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: voidTags.has(tag.name) ? `<${tag.name}>` : `<${tag.name}>…</${tag.name}>`,
      insertText: voidTags.has(tag.name) ? `<${tag.name}>$0` : `<${tag.name}>$0</${tag.name}>`,
      insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
      filterText: tag.name, sortText: `${tag.name === word.word.toLowerCase() ? '0' : '1'}${tag.name}`, range
    })) };
  }
});
window.ExamEditor = {
  create(textarea, language, onChange) {
    const host = document.createElement('div');
    host.className = 'monaco-host';
    textarea.closest('.code-editor-box').append(host);
    const model = monaco.editor.createModel(textarea.value, language,
      monaco.Uri.parse(`inmemory://exam/${textarea.id}.${language === 'html' ? 'html' : language === 'javascript' ? 'js' : 'css'}`));
    // Keep token data current before completion listeners inspect a replaced document.
    // This hook is covered by the full-selection replacement regression test.
    model.onDidChangeContent(() => model.tokenization.forceTokenization(model.getLineCount()));
    const editor = monaco.editor.create(host, {
      model, automaticLayout: true, minimap: { enabled: false },
      fontSize: 14, lineHeight: 22, tabSize: 2, insertSpaces: true,
      lineNumbers: 'on', lineNumbersMinChars: 4, lineDecorationsWidth: 12,
      scrollBeyondLastLine: false, fixedOverflowWidgets: true,
      quickSuggestions: { other: true, comments: false, strings: true },
      quickSuggestionsDelay: 100, snippetSuggestions: 'top', tabCompletion: 'on',
      suggestSelection: 'first', wordBasedSuggestions: 'off',
      suggestOnTriggerCharacters: true, autoClosingBrackets: 'always',
      autoClosingQuotes: 'always', autoIndent: 'full',
      bracketPairColorization: { enabled: true }, padding: { top: 12, bottom: 12 },
      ariaLabel: `Редактор ${language.toUpperCase()}`, theme: 'vs',
      accessibilitySupport: 'auto', readOnly: textarea.readOnly
    });
    let syncing = false;
    editor.onDidType((text) => {
      if (language !== 'html' || text !== '>' || editor.getSelections().length !== 1) return;
      const position = editor.getPosition();
      const document = TextDocument.create(model.uri.toString(), 'html', model.getVersionId(), model.getValue());
      const completion = htmlService.doTagComplete(document,
        { line: position.lineNumber - 1, character: position.column - 1 },
        htmlService.parseHTMLDocument(document));
      if (completion?.startsWith('$0')) {
        editor.executeEdits('auto-close-tag', [{
          range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column),
          text: completion.slice(2)
        }], [editor.getSelection()]);
      }
    });
    model.onDidChangeContent(() => {
      if (syncing) return;
      textarea.value = model.getValue();
      // Let Monaco finish updating its tokens before application UI synchronization.
      queueMicrotask(onChange);
    });
    const sync = () => {
      if (textarea.value !== model.getValue()) {
        syncing = true;
        model.setValue(textarea.value);
        syncing = false;
      }
      if (editor.getOption(monaco.editor.EditorOption.readOnly) !== textarea.readOnly) {
        editor.updateOptions({ readOnly: textarea.readOnly });
      }
    };
    editors.set(textarea.id, { editor, model, sync });
    textarea.closest('.code-editor-box').classList.add('monaco-ready');
    return editor;
  },
  sync(id) { editors.get(id)?.sync(); },
  layout() { requestAnimationFrame(() => editors.forEach(({ editor }) => editor.layout())); },
  async format(id) {
    const editor = editors.get(id)?.editor;
    if (editor) { await editor.getAction('editor.action.formatDocument')?.run(); editor.focus(); }
  }
};
