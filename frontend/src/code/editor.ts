import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { javascript } from '@codemirror/lang-javascript'
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language'
import { EditorState, Prec } from '@codemirror/state'
import { drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'

const colors = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword], color: '#7fdcd0' },
  { tag: [t.string, t.regexp], color: '#ffd98a' },
  { tag: [t.number, t.bool, t.null], color: '#ffab91' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#a8d1ff' },
  { tag: [t.comment], color: '#9db8b0', fontStyle: 'italic' },
])
const theme = EditorView.theme(
  {
    '&': { backgroundColor: '#062825', color: '#e9f3ef' },
    '&.cm-focused': { outline: '3px solid var(--coral)', outlineOffset: '-3px', borderRadius: '16px' },
    '.cm-gutters': { backgroundColor: '#062825', color: '#9db8b0', border: 'none', paddingLeft: '6px' },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#ffffff12' },
    '.cm-cursor': { borderLeftColor: '#ffd23f', borderLeftWidth: '2px' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: '#2c6f66' },
    '&.cm-focused .cm-matchingBracket': { backgroundColor: '#ffffff30' },
  },
  { dark: true },
)

export function createEditor(parent: HTMLElement, doc: string, label: string, change: (text: string) => void, run: () => void): EditorView {
  return new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (run(), true) }])),
        lineNumbers(), highlightActiveLine(), highlightActiveLineGutter(), history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        javascript(), syntaxHighlighting(colors), theme,
        EditorView.contentAttributes.of({ 'aria-label': label, autocapitalize: 'off', spellcheck: 'false' }),
        EditorView.updateListener.of((u) => u.docChanged && change(u.state.doc.toString())),
      ],
    }),
  })
}
