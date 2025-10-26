// Bundle CodeMirror for browser use
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { xml } from '@codemirror/lang-xml';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { linter, lintGutter } from '@codemirror/lint';

// Export everything to window object
window.CodeMirror = {
    EditorView,
    EditorState,
    basicSetup,
    xml,
    oneDark,
    keymap,
    indentWithTab,
    linter,
    lintGutter
};

console.log('✓ CodeMirror bundle loaded successfully!');
