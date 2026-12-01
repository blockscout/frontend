// SPDX-License-Identifier: LicenseRef-Blockscout

import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import React from 'react';

import type { SourcePosition } from './outline-symbols';

interface EditorCursorPosition {
  readonly modelKey: string;
  readonly position: SourcePosition;
}

export function useEditorCursorPosition(editor: monaco.editor.IStandaloneCodeEditor | undefined): EditorCursorPosition | undefined {
  const [ cursorPosition, setCursorPosition ] = React.useState<EditorCursorPosition>();

  React.useEffect(() => {
    if (!editor) {
      return;
    }

    const handleChange = () => {
      const model = editor.getModel();
      const position = editor.getPosition();
      setCursorPosition(model && position ? { modelKey: model.uri.path, position } : undefined);
    };

    handleChange();
    const subscriptions = [ editor.onDidChangeCursorPosition(handleChange), editor.onDidChangeModel(handleChange) ];

    return () => {
      subscriptions.forEach((subscription) => subscription.dispose());
    };
  }, [ editor ]);

  return cursorPosition;
}
