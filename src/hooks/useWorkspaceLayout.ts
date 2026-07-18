import { useCallback, useEffect, useState } from "react";

type WorkspaceSidePanel = "browser" | "channelRack" | "patternList";
export type WorkspacePanel = WorkspaceSidePanel | "pianoRoll" | "mixer";

interface WorkspaceLayout {
  widths: Record<WorkspaceSidePanel, number>;
  visibility: Record<WorkspacePanel, boolean>;
}

const STORAGE_KEY = "groupmix.workspace-layout.v1";

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayout = {
  widths: {
    browser: 176,
    channelRack: 238,
    patternList: 154
  },
  visibility: {
    browser: true,
    channelRack: true,
    patternList: true,
    pianoRoll: true,
    mixer: false
  }
};

export const WORKSPACE_PANEL_MIN_WIDTHS: Record<WorkspaceSidePanel, number> = {
  browser: 132,
  channelRack: 188,
  patternList: 124
};

export const WORKSPACE_PANEL_MAX_WIDTHS: Record<WorkspaceSidePanel, number> = {
  browser: 320,
  channelRack: 380,
  patternList: 280
};

export function clampWorkspacePanelWidth(panel: WorkspaceSidePanel, width: number): number {
  return Math.min(WORKSPACE_PANEL_MAX_WIDTHS[panel], Math.max(WORKSPACE_PANEL_MIN_WIDTHS[panel], Math.round(width)));
}

function loadWorkspaceLayout(): WorkspaceLayout {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return DEFAULT_WORKSPACE_LAYOUT;
    }

    const parsed = JSON.parse(stored) as Partial<WorkspaceLayout>;

    return {
      widths: {
        browser: clampWorkspacePanelWidth("browser", parsed.widths?.browser ?? DEFAULT_WORKSPACE_LAYOUT.widths.browser),
        channelRack: clampWorkspacePanelWidth("channelRack", parsed.widths?.channelRack ?? DEFAULT_WORKSPACE_LAYOUT.widths.channelRack),
        patternList: clampWorkspacePanelWidth("patternList", parsed.widths?.patternList ?? DEFAULT_WORKSPACE_LAYOUT.widths.patternList)
      },
      visibility: {
        browser: parsed.visibility?.browser ?? DEFAULT_WORKSPACE_LAYOUT.visibility.browser,
        channelRack: parsed.visibility?.channelRack ?? DEFAULT_WORKSPACE_LAYOUT.visibility.channelRack,
        patternList: parsed.visibility?.patternList ?? DEFAULT_WORKSPACE_LAYOUT.visibility.patternList,
        pianoRoll: parsed.visibility?.pianoRoll ?? DEFAULT_WORKSPACE_LAYOUT.visibility.pianoRoll,
        mixer: parsed.visibility?.mixer ?? DEFAULT_WORKSPACE_LAYOUT.visibility.mixer
      }
    };
  } catch {
    return DEFAULT_WORKSPACE_LAYOUT;
  }
}

export function useWorkspaceLayout() {
  const [layout, setLayout] = useState<WorkspaceLayout>(loadWorkspaceLayout);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  }, [layout]);

  const setPanelWidth = useCallback((panel: WorkspaceSidePanel, width: number) => {
    setLayout((currentLayout) => ({
      ...currentLayout,
      widths: {
        ...currentLayout.widths,
        [panel]: clampWorkspacePanelWidth(panel, width)
      }
    }));
  }, []);

  const setPanelVisible = useCallback((panel: WorkspacePanel, visible: boolean) => {
    setLayout((currentLayout) => ({
      ...currentLayout,
      visibility: {
        ...currentLayout.visibility,
        [panel]: visible
      }
    }));
  }, []);

  const togglePanel = useCallback((panel: WorkspacePanel) => {
    setLayout((currentLayout) => ({
      ...currentLayout,
      visibility: {
        ...currentLayout.visibility,
        [panel]: !currentLayout.visibility[panel]
      }
    }));
  }, []);

  return {
    layout,
    setPanelVisible,
    setPanelWidth,
    togglePanel
  };
}
