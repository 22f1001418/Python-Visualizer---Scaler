import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { CompactWorkspace } from './CompactWorkspace';
import { EditorPane } from '@/components/panes/EditorPane';
import { VisualizerPane } from '@/components/panes/VisualizerPane';
import { useIsNarrow } from '@/hooks/useIsNarrow';

/**
 * Editor on the left, visualizer on the right. Output is a tab of the visualizer,
 * with a one-line peek underneath, so the explanation is never covered by it.
 *
 * The split favours the right-hand side more than a normal IDE would: in a
 * lecture the picture is the point and the code is the caption. Sizes are
 * persisted per browser via autoSaveId, so your teaching layout survives a
 * reload mid-class.
 *
 * Too narrow for that — a phone, or a window shrunk beside something else — and
 * the editor is dropped for the read-only stack in CompactWorkspace.
 */
export function Workspace() {
  const narrow = useIsNarrow();
  if (narrow) return <CompactWorkspace />;

  return (
    <PanelGroup
      direction="horizontal"
      autoSaveId="pylens.layout.main.v2"
      className="min-h-0 flex-1"
    >
      <Panel id="editor" order={1} defaultSize={44} minSize={22}>
        <EditorPane />
      </Panel>

      <PanelResizeHandle className="pl-handle" />

      <Panel id="visualizer" order={2} defaultSize={56} minSize={25}>
        <VisualizerPane />
      </Panel>
    </PanelGroup>
  );
}
