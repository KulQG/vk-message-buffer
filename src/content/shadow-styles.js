export const SHADOW_STYLES = `
  *, *::before, *::after { box-sizing: border-box; }

  :host {
    position: fixed;
    inset: 0;
    width: 0;
    height: 0;
    overflow: visible;
    pointer-events: none;
    z-index: 2147483647;
  }

  .vmb-floating-btn,
  .vmb-capture-bar,
  .vmb-selection-toolbar,
  .vmb-panel-host.is-open {
    pointer-events: auto;
  }

  .vmb-floating-btn {
    position: fixed;
    right: 24px;
    bottom: 96px;
    z-index: 2147483647;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border: none;
    border-radius: 999px;
    background: linear-gradient(135deg, #2787f5, #4bb3fd);
    color: #fff;
    font: 600 14px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif;
    box-shadow: 0 10px 30px rgba(39, 135, 245, 0.35);
    cursor: pointer;
    opacity: 0;
    transform: translateY(12px);
    pointer-events: none;
    transition: opacity 0.2s ease, transform 0.2s ease;
  }

  .vmb-floating-btn.is-visible {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
  }

  .vmb-floating-btn:hover {
    box-shadow: 0 14px 34px rgba(39, 135, 245, 0.45);
  }

  .vmb-capture-bar {
    position: fixed;
    left: 50%;
    bottom: 88px;
    transform: translateX(-50%);
    z-index: 2147483646;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px 8px 14px;
    border-radius: 12px;
    background: #1f2937;
    color: #fff;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
    font: 600 13px/1 system-ui, sans-serif;
  }

  .vmb-capture-bar[hidden] { display: none !important; }

  .vmb-capture-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border: none;
    border-radius: 8px;
    background: #2787f5;
    color: #fff;
    font: inherit;
    cursor: pointer;
  }

  .vmb-capture-btn:hover { background: #1d6fd1; }

  .vmb-selection-toolbar {
    position: fixed;
    z-index: 2147483646;
    padding: 4px;
    border-radius: 10px;
    background: #1f2937;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  }

  .vmb-selection-toolbar[hidden] { display: none !important; }

  .vmb-selection-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: #fff;
    font: 600 13px/1 system-ui, sans-serif;
    cursor: pointer;
  }

  .vmb-selection-btn:hover { background: rgba(255, 255, 255, 0.08); }

  .vmb-panel-host {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: none;
    pointer-events: none;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  }

  .vmb-panel-host.is-open {
    display: block;
    pointer-events: auto;
  }

  .vmb-overlay {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(2px);
  }

  .vmb-panel {
    position: absolute;
    top: 50%;
    left: 50%;
    width: min(1040px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 18px;
    background: #fff;
    color: #111827;
    box-shadow: 0 24px 80px rgba(15, 23, 42, 0.28);
  }

  .vmb-panel-header,
  .vmb-sidebar-toolbar,
  .vmb-editor-toolbar,
  .vmb-editor-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .vmb-editor-actions {
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  .vmb-panel-header {
    padding: 18px 20px;
    border-bottom: 1px solid #e5e7eb;
  }

  .vmb-panel-header h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
  }

  .vmb-panel-header p {
    margin: 4px 0 0;
    color: #6b7280;
    font-size: 13px;
  }

  .vmb-panel-body {
    display: grid;
    grid-template-columns: 280px 1fr;
    min-height: 420px;
  }

  .vmb-sidebar {
    border-right: 1px solid #e5e7eb;
    background: #f9fafb;
    display: flex;
    flex-direction: column;
  }

  .vmb-sidebar-toolbar {
    padding: 12px;
    border-bottom: 1px solid #e5e7eb;
    align-items: stretch;
  }

  .vmb-tabs {
    display: flex;
    gap: 4px;
    padding: 10px 12px 0;
    border-bottom: 1px solid #e5e7eb;
    background: #fff;
  }

  .vmb-tab {
    border: none;
    border-bottom: 2px solid transparent;
    padding: 10px 12px;
    background: transparent;
    color: #4b5563;
    font: 700 13px/1 system-ui, sans-serif;
    cursor: pointer;
  }

  .vmb-tab.is-active {
    border-color: #2787f5;
    color: #111827;
  }

  .vmb-sidebar-toolbar .vmb-btn {
    flex: 1;
    padding-inline: 10px;
  }

  .vmb-breadcrumb {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 38px;
    padding: 8px 12px;
    border-bottom: 1px solid #e5e7eb;
    overflow-x: auto;
    white-space: nowrap;
  }

  .vmb-breadcrumb-item {
    border: none;
    background: transparent;
    color: #2563eb;
    font: 600 12px/1.2 system-ui, sans-serif;
    cursor: pointer;
  }

  .vmb-breadcrumb-separator {
    color: #9ca3af;
    font-size: 12px;
  }

  .vmb-message-list {
    padding: 12px;
    overflow: auto;
    flex: 1;
  }

  .vmb-empty {
    margin: 0;
    color: #6b7280;
    font-size: 13px;
    line-height: 1.5;
  }

  .vmb-message-card {
    position: relative;
    width: 100%;
    margin-bottom: 8px;
    padding: 12px;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    background: #fff;
    text-align: left;
    cursor: pointer;
  }

  .vmb-message-card.is-active {
    border-color: #2787f5;
    box-shadow: inset 0 0 0 1px #2787f5;
  }

  .vmb-message-card.vmb-group {
    border-color: #bfdbfe;
    background: #eff6ff;
  }

  .vmb-message-card-preview {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 13px;
    line-height: 1.45;
    white-space: pre-wrap;
  }

  .vmb-message-card-meta {
    margin-top: 8px;
    color: #6b7280;
    font-size: 11px;
  }

  .vmb-open-group {
    display: inline-flex;
    margin-top: 10px;
    color: #2563eb;
    font-size: 12px;
    font-weight: 700;
  }

  .vmb-editor-pane {
    padding: 16px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .vmb-mode {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #374151;
    font-size: 13px;
  }

  .vmb-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    color: #374151;
    font-size: 12px;
    font-weight: 600;
  }

  .vmb-title-input,
  .vmb-parent-field select {
    width: 100%;
    padding: 9px 10px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    background: #fff;
    color: #111827;
    font: 14px/1.3 system-ui, sans-serif;
  }

  .vmb-group-notice {
    margin: 0;
    padding: 12px;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
    background: #eff6ff;
    color: #1e3a8a;
    font-size: 13px;
    line-height: 1.45;
  }

  .vmb-group-notice[hidden],
  .vmb-editor[hidden],
  .vmb-btn[hidden] {
    display: none !important;
  }

  .vmb-mode select,
  .vmb-editor {
    font: inherit;
  }

  .vmb-mode select {
    padding: 8px 10px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    background: #fff;
  }

  .vmb-editor {
    width: 100%;
    min-height: 180px;
    padding: 12px;
    border: 1px solid #d1d5db;
    border-radius: 12px;
    resize: vertical;
    line-height: 1.5;
  }

  .vmb-preview-title {
    font-size: 12px;
    font-weight: 600;
    color: #374151;
  }

  .vmb-preview-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .vmb-preview-item {
    position: relative;
    width: 72px;
    height: 72px;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid #e5e7eb;
  }

  .vmb-preview-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    cursor: zoom-in;
  }

  .vmb-preview-remove {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 20px;
    height: 20px;
    border: none;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.65);
    color: #fff;
    cursor: pointer;
  }

  .vmb-btn {
    border: none;
    border-radius: 10px;
    padding: 10px 14px;
    font: 600 13px/1 system-ui, sans-serif;
    cursor: pointer;
  }

  .vmb-btn-primary { background: #2787f5; color: #fff; }
  .vmb-btn-secondary { background: #eef2ff; color: #1e3a8a; }
  .vmb-btn-danger { background: #fee2e2; color: #991b1b; }

  .vmb-icon-btn {
    width: 36px;
    height: 36px;
    border: none;
    border-radius: 10px;
    background: #f3f4f6;
    cursor: pointer;
  }

  .vmb-status {
    min-height: 18px;
    margin: 0;
    color: #059669;
    font-size: 12px;
  }

  .vmb-image-viewer {
    position: absolute;
    inset: 0;
    z-index: 2147483647;
    display: grid;
    place-items: center;
  }

  .vmb-image-viewer[hidden] {
    display: none !important;
  }

  .vmb-image-viewer-backdrop {
    position: absolute;
    inset: 0;
    border: none;
    background: rgba(15, 23, 42, 0.72);
    cursor: zoom-out;
  }

  .vmb-image-viewer-body {
    position: relative;
    max-width: min(900px, calc(100vw - 64px));
    max-height: calc(100vh - 64px);
    display: grid;
    place-items: center;
  }

  .vmb-image-viewer-body .vmb-icon-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 1;
    background: rgba(255, 255, 255, 0.92);
  }

  .vmb-image-viewer-body img {
    max-width: 100%;
    max-height: calc(100vh - 64px);
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
  }

  @media (max-width: 760px) {
    .vmb-panel-body { grid-template-columns: 1fr; }
    .vmb-sidebar {
      max-height: 180px;
      border-right: none;
      border-bottom: 1px solid #e5e7eb;
    }
  }
`;
