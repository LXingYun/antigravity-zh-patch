/** Standalone isolated-world runtime. Bundled into the original preload at build time. */
export function startTranslator(win, dictionary, expectedOrigin, onReady = () => {}) {
  if (win.top !== win || win.location.origin !== expectedOrigin ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(win.location.hostname)) return null;
  if (win.__AG_ZH_STATE__) return win.__AG_ZH_STATE__;
  const doc = win.document;
  const deny = [
    'script', 'style', 'pre', 'code', 'textarea', 'input', 'iframe', 'webview',
    '[contenteditable]:not([contenteditable="false"])', '.monaco-editor', '.xterm',
    '[data-cascade-id]', '[data-project-name]', '[data-project-label]', '[data-model-base]',
    '[data-testid="settings-nav-item-Account"]', '[data-testid="model-selector-trigger"]',
    '[data-testid="project-selector-trigger"]', '[data-testid="file-title-name"]',
    '[data-testid="turn-cards-container"]', '[data-testid="user-input-step"]',
    '[data-testid="planner-response-text"]', '[data-testid="commentable-content"]',
    '[data-testid="artifact-view"]', '[data-testid="terminal-surface"]',
    '[data-testid="doc-row-modal"]', '[data-testid="sidecar-iframe-slot"]',
    '[data-testid="new-sidecar-model"]', '[data-testid="sidecar-model-option"]',
    '[data-testid="browser-site-data-site"]', '[data-testid="branch-pill-trigger"]',
    '[data-testid="ssh-connect-host-option"]', '[data-testid="ssh-host-project-item"]',
    '[data-testid="ssh-config-file-name"]', '[data-testid="ssh-connect-progress"]',
    '[data-testid="ssh-connect-error"]', '[data-testid="ssh-host-label"]',
    '[data-testid="ssh-machine-switcher-wsl-distro"]', '[data-testid="project-selector-github-repo-item"]',
    '[data-testid="side-question-followup-user"]', '[data-testid="side-question-tab-header-name"]',
    '[data-testid="coordinator-worker-card"]', '[data-testid="coordinator-card-latest-line"]',
    '[data-testid="coordinator-welcome"]', '[data-testid="pending-user-messages"]', '[data-testid="queued-messages-card"]',
    '[data-testid="side-question-answer"]', '[data-testid="side-question-question"]',
    '[data-testid="sidecar-logs-content"]', '[data-testid="setup-script-output"]',
    '[data-testid="builtin-browser-download-dir-value"]',
    '[data-testid="location-selector-trigger"]', '[data-testid="location-local"]',
    '[data-testid="location-cloud"]', '[data-testid="voice-settings-name"]',
    '[data-testid="voice-settings-mic"]',
    '[data-testid="permission-target-editor"]', '[data-testid="declared-permissions-arg"]',
    '[data-testid="entity-pill"]', '[data-testid="input-attachment"]',
    '[data-testid="project-customizations-content"]', '[data-testid="workspace-customizations-view"]', '[data-testid="customization-card"]', '[data-testid="sidecar-row"]',
    '[data-testid="agent-response"]', '[data-testid="user-message"]', '[data-testid="user-message-content"]',
    '[data-testid="transcript-line-text"]', '[data-testid="voice-user-message"]', '[data-testid="voice-agent-message"]',
    '[data-testid="live-transcript"]', '[data-testid="live-user-turn"]', '[data-testid="live-agent-turn"]',
    '[data-testid="side-question-tab-conversation"]',
    '[data-testid="branch-pill-label"]', '[data-testid="branch-repo-label"]',
    '[data-testid="jj-worktree-selector-trigger"]', '[data-testid="jj-worktree-selector-label"]', '[data-testid="jj-previous-worktree-option"]',
    '[data-testid="overview-panel-host-header"]',
    '[data-testid="browser-url-display"]', '[data-testid="browser-omnibox-pill"]', '[data-testid="url-security-host"]',
    '[data-testid="browser-cert-error-code"]', '[data-testid="webview-download-filename"]',
    '[data-testid="webview-prompt-message"]', '[data-testid="webview-prompt-origin"]',
    '[data-testid="external-link-confirm-uri"]', '[data-testid="webview-device-chooser-option"]',
    '[data-testid="automation-name"]', '[data-testid="automation-instructions-markdown"]', '[data-testid="automation-instructions-text"]',
    '[data-testid="background-task-command"]', '[data-testid="coordinator-card-title"]',
    '[data-testid="coordinator-chat-header"]', '[data-testid="attached-context-pill"]', '[data-testid="selected-agent-chip"]',
    '[data-testid="custom-view-pane-title"]', '[data-testid="plugin-view-title-bar-title"]', '[data-testid="mobile-plugin-view-title"]',
    '[data-testid="voice-picker-name"]',
    '[data-testid="lsp-symbol-hover-card"]', '[data-testid="lsp-reference-item"]', '[data-testid="csv-file-viewer"]',
    '[data-testid="plugins-visibility-option"]', '[data-testid="plugins-nav-show-item"]', '[data-testid="plugin-sidebar-drag-overlay"]',
    '[data-testid="coordinator-hover-card-title"]', '[data-testid="coordinator-hover-card-description"]', '[data-testid="coordinators-show-item"]',
    '[data-testid="sidebar-agent-hover-card-title"]', '[data-testid="sidebar-agent-hover-card-description"]',
    '[data-testid="doc-row-title"]', '[data-testid="running-group-title"]',
    '[data-testid="plugin-permission-name"]', '[data-testid="plugin-permission-default-row"]', '[data-testid="plugin-grant-card"]',
    '[data-testid="sidebar-wsl-label"]', '[data-testid="ask-question-entry-readonly"]',
    '[data-testid="permission-title"]', '[data-testid="permission-trigger-command"]',
    '[data-testid="agent-message-bubble"]', '[data-testid="teammate-message-bubble"]', '[data-testid="teammate-message-content"]',
    '[data-testid="session-message-quote-block"]', '[data-testid="session-speaker-label"]',
    '[data-testid="session-live-thinking-body"]', '[data-testid="session-live-step"]',
    '[data-testid="session-ref-title"]', '[data-testid="session-ref-snippet"]',
    '[data-testid="session-ref-hover-messages"]', '[data-testid="session-ref-hover-unavailable"]',
    '[data-testid="session-reaction-reactor-row"]', '[data-testid="agent-remote-session-search-result"]',
    '[data-testid="chat-mention-chip"]', '[data-testid="chat-composer-attachment"]', '[data-testid="media-link-preview-strip"]',
    '[data-testid="sidebar-agents-show-item"]',
    '[data-testid="chat-credential-card"]', '[data-testid="credential-host-chips"]',
    '[data-testid="credential-plugin-pill"]', '[data-testid="credential-scope-select"]',
    '[data-testid="feed-card-body"]', '[data-testid="feed-card-latest-reply"]', '[data-testid="feed-card-now-doing"]',
    '[data-testid="feed-card-blocker"]', '[data-testid="feed-card-plan"]', '[data-testid="feed-card-gdoc"]',
    '[data-testid="feed-card-implemented"]', '[data-testid="feed-details-plan-content"]', '[data-testid="feed-details-step-plan"]',
    '[data-testid="workspace-trust-folder"]', '[data-testid="dynamic-oauth-callback-uri"]', '[data-testid="automation-command-text"]',
    '[data-testid="browser-site-data-chrome-site"]', '[data-testid="url-security-chrome-profile-select"]', '[data-testid="browser-site-data-chrome-profile-trigger"]',
    '[data-testid="live-browser-tab"]', '[data-testid="live-browser-tab-address"]', '[data-testid="remote-plugin-contents"]',
    '[data-testid="session-message-retry-error"]', '[data-testid="computer-confirmation-card"]', '[data-testid="computer-confirmation-agent"]',
    '[data-testid="computer-live-window-tab"]', '[data-testid="conversation-hover-card-machine-name"]',
    '[data-testid="permission-workflow-header"]', '[data-testid="image-gen-delight-pill"]',
    '[data-testid="jetbox-access-blocked-message"]', '[data-testid="sidebar-agent-row-summary"]',
    '[data-testid="computer-subagent-step"]', '[data-testid="session-status-row"]', '[data-testid="session-status-latest"]',
    '[data-testid="session-message-timestamp"]', '[data-testid="session-optimistic-status"]', '[data-testid="session-delivery-chip"]',
    '[data-testid="agent-remote-session-attachment-tile"]', '[data-testid="agent-remote-session-attachment-file"]',
    '[data-testid="agent-remote-session-attachment-error"]', '[data-testid="agent-remote-session-attachment-loading"]',
    '[data-testid="topic-feed-thread-title"]', '[data-testid="topic-feed-thread-summary"]',
    '[data-testid="topic-feed-thread-last-reply"]', '[data-testid="topic-feed-thread-artifact"]', '[data-testid="topic-feed-thread-live"]',
    '[data-testid="topic-route-match-title"]', '[data-testid="topic-route-match-reason"]', '[data-testid="topic-route-thought-summary"]',
    '[data-testid="topic-route-error-message"]', '[data-testid="topic-route-strip-error-details"]',
    '[data-testid="select-plan-row"]', '[data-testid="settings-error-messages-card"]',
    '[data-ag-zh-protect]'
  ].join(',');
  const uiIds = [
    'new-conversation-button', 'history-button', 'automations-button', 'settings-button',
    'app-icon-new-conversation-button', 'sidebar-add-project-button', 'plugins-section-header',
    'agent-input-box', 'input-box-bottom-toolbar', 'permissions-selector-trigger', 'model-selector-panel',
    'model-selector-header', 'model-selector-context-window-option', 'model-selector-effort-option',
    'model-selector-effort-group', 'model-selector-empty', 'project-selector-new-workspace',
    'group-by-submenu-trigger', 'sort-by-submenu-trigger', 'display-submenu-trigger',
    'filter-submenu-trigger', 'app-update-button', 'manual-update-button', 'sidecar-new-button',
    'sidecar-list-empty', 'sidecar-create-with-prompt', 'customizations-empty-state',
    'plugins-tabs', 'plugins-source', 'add-mcp-button', 'permissions-project-options',
    'permissions-use-global-settings', 'idle-status-text', 'send-button', 'voice-start-button',
    'interaction-continue-button', 'interaction-skip-button', 'permission-app-header',
    'permission-details-toggle', 'title-menu-bar', 'settings-disabled-notice',
    'sidebar-toggle', 'sidebar-search-button', 'plugins-create-with-prompt',
    'sort-folders-submenu-trigger', 'new-sidecar-modal', 'new-sidecar-submit',
    'model-selector-context-window-badge', 'model-selector-context-window-tooltip',
    'model-selector-context-window-submenu', 'model-selector-loading',
    'browser-site-data-dialog', 'ssh-connect-dialog', 'project-selector-connect-ssh-host',
    'project-location-toggle', 'new-coordinator-button', 'coordinator-section-header',
    'create-coordinator-submit', 'side-question-tab-header-prefix', 'side-question-tab-empty',
    'empty-file-open-button', 'open-editor-empty', 'terminal-empty',
    'add-mcp-screen', 'bottom-terminal-panel-title', 'bottom-terminal-panel-empty',
    'bottom-terminal-panel-starting', 'webview-download-drawer', 'webview-downloads-empty',
    'webview-downloads-clear-all', 'webview-download-agent-badge', 'browser-cert-interstitial',
    'browser-loopback-loading-state', 'browser-loopback-unavailable-state', 'url-security-popover',
    'running-empty', 'running-selection-bar', 'running-confirm-stop',
    'automation-run-now', 'automation-restart', 'automation-instructions-edit', 'automation-settings-edit',
    'automation-settings-save', 'automation-settings-cancel', 'automation-runs-all',
    'schedule-editor-save', 'schedule-editor-reset', 'sidecar-detail-run-now',
    'project-selector-connect-ssh-host', 'project-selector-create-project-trigger', 'ssh-machine-switcher-this-computer',
    'voice-delete-recordings-modal', 'voice-picker', 'voice-end-button', 'voice-call-end',
    'home-greeting', 'external-link-confirm-modal', 'plugin-source-caution-modal',
    'model-selector-effort-header', 'customize-sidebar-modal', 'customize-sidebar-menu',
    'app-logo-menu', 'app-logo-menu-trigger',
    'custom-window-controls', 'window-control-minimize', 'window-control-maximize', 'window-control-close',
    'voice-settings-dictation-languages', 'dictation-languages-popover', 'dictation-languages-pills',
    'dictation-languages-auto-pill', 'dictation-languages-done', 'dictation-languages-reset', 'dictation-languages-toggle',
    'new-agent-menu', 'new-agent-personal-option', 'new-agent-team-option',
    'plugin-permissions-row', 'plugin-permission-revoke-all-modal', 'confirm-revoke-all',
    'cancel-move-conversation-project', 'confirm-move-conversation-project',
    'load-older-messages-button', 'load-newer-status',
    'inline-card-settled-label', 'inline-card-freeform-submit',
    'plugin-detail-added-badge', 'plugin-theme-apply',
    'project-selector-new-remote-project', 'project-selector-ssh-host-trigger',
    'coordinators-more-button', 'titlebar-cloud-icon', 'conversation-resolve-button', 'agent-status-dot',
    'bottom-sticky-shelves',
    'app-logo-menu-file-trigger', 'app-logo-menu-file-submenu', 'app-logo-menu-zoom-trigger', 'app-logo-menu-zoom-submenu',
    'model-quota-panel', 'model-selector-view-usage', 'model-selector-plan-locked-group',
    'model-selector-plan-locked-header', 'model-selector-upgrade-for-access', 'model-selector-plan-footer', 'model-quota-plan-footer',
    'settings-search-empty', 'settings-search-results',
    'agents-hide-non-admin-btn', 'agents-show-all-btn',
    'composer-connectors-browse', 'composer-connectors-manage',
    'credential-modal', 'credential-modal-cancel', 'credential-modal-save', 'credential-paste-dotenv-toggle',
    'credential-dotenv-apply', 'credential-kind-select', 'credential-kind-option-http_secret', 'credential-kind-option-raw_secret',
    'credential-location-select', 'credential-scope-display', 'raw-secret-warning',
    'delete-credential-modal', 'credential-delete-cancel', 'credential-delete-confirm', 'credentials-error-banner',
    'add-network-secret-button', 'add-env-var-button',
    'aux-pane-floating-composer-comment-badge', 'aux-pane-floating-composer-attachment-badge',
    'aux-pane-floating-composer-status', 'aux-pane-floating-composer-mic',
    'agent-remote-session-search', 'agent-remote-session-search-clear', 'agent-remote-session-search-close',
    'agent-remote-session-search-count', 'agent-remote-session-search-empty', 'agent-remote-session-search-load-more',
    'agent-remote-session-search-load-older', 'agent-remote-session-search-loading', 'agent-remote-session-search-next',
    'agent-remote-session-search-older-banner', 'agent-remote-session-search-page-filtered', 'agent-remote-session-search-prev',
    'agent-remote-session-search-retry', 'chat-composer-attachments-disabled-notice', 'chat-composer-retry',
    'chat-mention-section-header', 'session-card-retry', 'session-copy-thread-link', 'session-message-fyi-badge',
    'session-open-trajectory', 'session-reaction-details-toggle', 'session-ref-copy-link', 'session-ref-hover-copy',
    'session-ref-hover-loading', 'session-ref-hover-open', 'session-ref-open', 'session-ref-toggle-previews',
    'session-reply-in-thread',
    'feeds-button', 'feed-caught-up', 'feed-card-comment-on-plan', 'feed-card-completing-bar',
    'feed-details-comment-on-plan', 'feed-details-expand', 'feed-reply-placeholder', 'feed-reply-send',
    'cloud-trigger-detail-edit-in-chat', 'remote-automation-chat-card', 'remote-automation-chat-setup',
    'remote-plugin-configure', 'plugin-controls-note', 'plugin-detail-blocked', 'plugin-detail-controls-note',
    'overview-panel-overview-toggle',
    'api-keys-section', 'api-keys-status-badge', 'gemini-api-key-clear-button', 'gemini-api-key-visibility-toggle', 'gemini-api-key-error',
    'model-selector-api-key-note', 'model-selector-manage-api-key',
    'models-quota-section', 'banked-resets-section', 'banked-resets-count', 'banked-resets-covered-badge', 'banked-resets-ineligible-note',
    'banked-reset-confirm-modal', 'banked-reset-confirm-description', 'banked-reset-confirm-button', 'banked-reset-cancel-button',
    'banked-reset-error', 'banked-reset-offer-hint', 'banked-reset-quota-to-spare-warning', 'banked-reset-success-banner', 'banked-reset-success-banner-dismiss',
    'context-usage-indicator', 'context-usage-panel',
    'workspace-trust-modal', 'workspace-trust-confirm-btn', 'workspace-trust-stay-restricted-btn', 'workspace-trust-error',
    'workspace-trust-restricted-banner', 'workspace-trust-banner-text', 'workspace-trust-banner-trust-btn', 'workspace-trust-banner-error',
    'folder-trust-control', 'folder-trust-badge', 'folder-trust-btn', 'folder-untrust-btn',
    'browser-site-data-open-chrome-import', 'browser-site-data-chrome-back', 'browser-site-data-chrome-import-selected',
    'browser-site-data-chrome-loading', 'browser-site-data-chrome-error', 'browser-site-data-chrome-retry',
    'browser-site-data-chrome-no-profiles', 'browser-site-data-chrome-empty', 'browser-site-data-chrome-no-match',
    'url-security-chrome-import', 'url-security-chrome-import-excluded', 'url-security-chrome-import-loading', 'url-security-chrome-import-button',
    'url-security-chrome-import-success', 'url-security-chrome-import-remote-debugging', 'url-security-chrome-import-copy-debug-url',
    'url-security-chrome-import-error', 'url-security-chrome-import-no-profiles', 'url-security-chrome-import-empty', 'url-security-chrome-import-outcome-error',
    'computer-app-policies', 'computer-app-policies-revoke-all', 'computer-app-policies-status', 'computer-app-policies-message',
    'computer-app-policy-message', 'computer-app-policy-retry', 'computer-stop-all-notice', 'computer-stop-all-notice-manage',
    'computer-stop-all-notice-dismiss', 'computer-permissions-relaunch-hint',
    'live-browser-status', 'live-browser-take-control', 'live-browser-done', 'live-browser-session-reset',
    'live-browser-message', 'live-browser-starting', 'live-browser-tab-held-elsewhere', 'live-browser-control-error',
    'voice-call-feedback', 'voice-call-feedback-thanks', 'voice-call-feedback-details', 'voice-call-feedback-up',
    'voice-call-feedback-down', 'voice-call-feedback-skip', 'voice-call-feedback-submit',
    'chat-composer-mic', 'chat-composer-dictation-finalizing', 'chat-composer-dictation-error', 'chat-composer-dictation-error-dismiss',
    'archived-chat-banner', 'archived-chat-restore-button',
    'add-skill-button', 'replace-skill-modal', 'confirm-replace-skill', 'cancel-replace-skill',
    'upload-all-local-skills-button', 'upload-local-skill-button', 'uploading-skill-row',
    'skill-location-icons', 'skill-location-local', 'skill-location-remote',
    'dynamic-oauth-ready-modal', 'dynamic-oauth-done', 'dynamic-oauth-open-link', 'dynamic-oauth-callback-uri-hint', 'dynamic-oauth-copy-callback-uri',
    'seasonal-touches-setting-row', 'holiday-frost-dismiss-button',
    'session-message-retry', 'changed-files-show-more', 'remote-new-conversation-hint',
    'plugins-submenu-error', 'plugins-submenu-retry', 'schedule-editor-conversation-mode-hint', 'network-secret-description',
    'input-box-notification-card-badge', 'team-agents-section-header', 'new-team-agent-button', 'team-agents-more-button',
    'mcp-server-fix-with-agent',
    'computer-live-state-idle', 'computer-live-state-starting', 'computer-live-state-locked', 'computer-live-state-no-preview',
    'computer-live-state-redacted', 'computer-live-state-minimized', 'computer-live-state-error',
    'computer-live-reconnect-button', 'computer-live-stop-button', 'computer-subagent-steps-earlier',
    'conversation-hover-card-machine-offline', 'fork-banner-deleted-parent', 'forked-parent-deleted', 'read-only-conversation-notice',
    'automation-last-run-starting', 'gemini-api-key-relaunch-button', 'agent-emotes-setting-row', 'instance-selector-show-all',
    'add-user-mcp-server', 'add-user-mcp-server-form', 'add-user-mcp-server-cancel', 'add-user-mcp-server-submit', 'user-mcp-servers',
    'select-plan-screen', 'select-plan-empty', 'select-plan-next', 'select-plan-other-billing', 'select-plan-other-options',
    'onboarding-unified-sign-in', 'onboarding-enterprise-sso-toggle', 'onboarding-sso-submit',
    'jetbox-access-blocked-screen', 'jetbox-access-blocked-reload-button', 'jetbox-access-blocked-sign-out-button',
    'new-team-agents-pill', 'new-team-agents-popover', 'new-team-agents-show-all', 'new-team-agents-hide-all',
    'sidebar-agent-hover-card-backlog', 'sidebar-agents-manage-action',
    'remote-stream-host-missing', 'remote-stream-take-control-button',
    'session-status-group-toggle', 'agent-remote-session-attachment-tombstone', 'chat-composer-context-files', 'chat-composer-context-mentions',
    'topic-feed-composer-audience', 'topic-feed-thread-need-badge', 'topic-live-match-hints',
    'topic-route-strip-checking', 'topic-route-checking-label', 'topic-route-create-now', 'topic-route-cancel',
    'topic-route-shortlist', 'topic-route-strip-match', 'topic-route-confirm-route', 'topic-route-create-instead',
    'topic-route-strip-ambiguous', 'topic-route-retry', 'topic-route-create-fallback', 'topic-route-strip-error-details-toggle'
  ];
  const attributes = ['title', 'aria-label', 'placeholder', 'data-placeholder'];
  const state = { version: '1.0.0', translated: 0, slices: 0, pending: 0, errors: 0, stop };
  win.__AG_ZH_STATE__ = state;
  let stopped = false, scheduled = false, ready = false;
  const pending = new Set();
  const jobs = [];
  const originals = new WeakMap();
  const selfWrites = new WeakSet();
  function translate(text, el) {
    if (typeof text !== 'string') return text;
    const key = text.trim();
    let value = Object.hasOwn(dictionary, key) ? dictionary[key] : undefined;
    if (el?.matches('[data-testid="home-greeting"] > h1')) {
      if (key === 'What can we get done today?') value = '今天想做点什么？';
      const greeting = key.match(/^Hi (\S+), what can we get done today\?$/);
      const build = key.match(/^Hey (.+), what should we build today\?$/);
      const resume = key.match(/^Welcome back, (.+)\. Where should we pick up\?$/);
      const next = key.match(/^Good to see you, (.+)\. What's next\?$/);
      if (build) value = build[1] === 'there' ? '你好，今天想做点什么？' : `你好，${build[1]}，今天想做点什么？`;
      if (resume) value = `欢迎回来，${resume[1]}。想从哪里继续？`;
      if (next) value = `很高兴见到你，${next[1]}。接下来想做什么？`;
      if (key === 'Welcome back. Where should we pick up?') value = '欢迎回来。想从哪里继续？';
      if (key === "Good to see you. What's next?") value = '很高兴见到你。接下来想做什么？';
      if (greeting) value = `你好，${greeting[1]}，今天想做点什么？`;
    }
    if (el?.matches('[data-testid="browser-site-data-site"] span.text-muted-foreground')) {
      const count = key.match(/^(\d+) cookies?$/);
      if (count) value = `${count[1]} 个 Cookie`;
    }
    if (el?.matches('[data-testid="browser-site-data-no-match"]')) {
      const search = key.match(/^No sites match “(.*)”\.$/);
      if (search) value = `没有与“${search[1]}”匹配的站点。`;
    }
    if (el?.matches('[data-testid="browser-site-data-delete-error"]')) {
      const failed = key.match(/^Couldn't delete cookies for (.+)\. Try again\.$/);
      if (failed) value = `无法删除 ${failed[1]} 的 Cookie，请重试。`;
    }
    if (el?.closest('[data-testid="ssh-connect-hidden-hosts-toggle"]')) {
      const hidden = key.match(/^(\d+) hidden hosts?$/);
      if (hidden) value = `已隐藏 ${hidden[1]} 个主机`;
    }
    if (el?.matches('[data-testid="ssh-connect-dialog"] p')) {
      const empty = key.match(/^No hosts in (.+) yet\. Type one above\.$/);
      if (empty) value = `${empty[1]} 中暂无主机。可在上方输入主机地址。`;
    }
    // Settings tabs can change before (or without) the URL. Use the rendered heading.
    if (key === 'Plan' && el?.closest('.settings-modal-container') &&
        [...el.closest('.settings-modal-container').querySelectorAll('h2')].some(h =>
          ['Models & Usage',dictionary['Models & Usage']].some(t => t && h.textContent.startsWith(t)))) value = '套餐';
    if (key === 'New' && el?.closest('[data-testid="model-selector-panel"]')) value = '新';
    if (key === 'Project' && el?.tagName === 'LABEL' && el.closest('[data-testid="new-sidecar-modal"]')) value = '项目';
    if (key === 'Environment' && el?.closest('.settings-modal-container')) value = '环境';
    if (key === 'Type' && el?.closest('[data-testid="credential-modal"]')) value = '类型';
    if (key === 'Done' && el?.closest('[data-testid="feed"] [role="group"]')) value = '已完成';
    if (key === 'Free' && el?.closest('[data-testid="context-usage-panel"]')) value = '剩余可用';
    if (key === 'Status' && el?.closest('[data-testid="session-status-group"]')) value = '状态';
    if (key === 'Failed' && el?.closest('[data-testid="session-optimistic-status"]')) value = '发送失败';
    if (key === '...' && el?.closest('[data-testid="uploading-skill-row"]')) value = '…';
    if (['7 days','14 days'].includes(key) && el?.closest('[data-testid^="customize-auto-resolve"]')) value = key === '7 days' ? '7 天' : '14 天';
    if (key === '.' && el?.closest('.settings-modal-container')) value = '。';
    if (key === '?' && el?.closest('[data-testid="delete-credential-modal"]')) value = '？';
    if (value === undefined && key.startsWith('?') && el?.closest('[data-testid="delete-credential-modal"]')) {
      const m = key.match(/^\?\s*(Deleted (?:secrets|environment variables) cannot be recovered\.)$/);
      if (m && Object.hasOwn(dictionary, m[1])) value = `？${dictionary[m[1]]}`;
    }
    if (win.location.pathname === '/history' && el?.closest('.rounded-lg.border.bg-card')) {
      if (key === '(') value = '（';
      if (key === '.') value = '。';
    }
    // Explicit templates preserve numbers; no substring replacement.
    if (value === undefined && /^\d+ agents? running$/.test(key)) value = `${key.split(' ')[0]} 个智能体正在运行`;
    if (value === undefined && key.startsWith('No settings match “') && el?.closest('[data-testid="settings-search-empty"]')) {
      const m = key.match(/^No settings match “(.*)”$/);
      if (m) value = `没有匹配“${m[1]}”的设置`;
    }
    if (value === undefined && (key.includes(' › ') || key.endsWith(' (experimental)')) && el?.closest('[data-testid="settings-search-results"]')) {
      const parts = key.split(' › ');
      if (parts.length === 2) {
        const left = parts[0] === 'Environment' ? '环境' : (Object.hasOwn(dictionary, parts[0]) ? dictionary[parts[0]] : null);
        const right = Object.hasOwn(dictionary, parts[1]) ? dictionary[parts[1]] : null;
        if (left && right) value = `${left} › ${right}`;
      } else if (key.endsWith(' (experimental)')) {
        const base = key.slice(0, -15);
        if (Object.hasOwn(dictionary, base)) value = `${dictionary[base]}（实验性）`;
      }
    }
    if (value === undefined && (key.includes('% left') || key.includes(' limit') || key.includes('Resets in ') || key.includes('resets in ')) && el?.closest('[data-testid="model-quota-panel"]')) {
      const units = { s: '秒', m: '分钟', h: '小时', d: '天' };
      const fmtDur = d => d === '<1m' ? '1 分钟内' : d.replace(/(\d+)([dhms])/g, (_, n, u) => `${n} ${units[u]}`);
      const fmtLim = l => Object.hasOwn(dictionary, l) ? dictionary[l] : l.replace(/^(\d+)([smhd]) limit$/, (_, n, u) => `${n} ${units[u]}限额`);
      const pct = key.match(/^(\d+)% left$/);
      const lim = key.match(/^(\d+)([smhd]) limit$/);
      const rst = key.match(/^Resets in (<1m|(?:\d+[dhm])(?: \d+[hm])?)$/);
      const combo = key.match(/^(Daily limit|Weekly limit|\d+[smhd] limit), resets in (<1m|(?:\d+[dhm])(?: \d+[hm])?)$/);
      if (pct) value = `剩余 ${pct[1]}%`;
      else if (lim) value = `${lim[1]} ${units[lim[2]]}限额`;
      else if (rst) value = rst[1] === '<1m' ? '将在 1 分钟内重置' : `将在 ${fmtDur(rst[1])} 后重置`;
      else if (combo) value = `${fmtLim(combo[1])}，${combo[2] === '<1m' ? '将在 1 分钟内重置' : `将在 ${fmtDur(combo[2])} 后重置`}`;
    }
    if (value === undefined && key.startsWith('Hide non-admin (') && el?.closest('[data-testid="agents-hide-non-admin-btn"]')) {
      const m = key.match(/^Hide non-admin \((\d+)\)$/);
      if (m) value = `隐藏非管理员（${m[1]}）`;
    }
    if (value === undefined && key.startsWith('Show all (') && el?.closest('[data-testid="agents-show-all-btn"]')) {
      const m = key.match(/^Show all \((\d+) hidden\)$/);
      if (m) value = `显示全部（已隐藏 ${m[1]} 项）`;
    }
    if (value === undefined && key.startsWith('Show in Sidebar (') && el?.closest('[role="menu"]')) {
      const m = key.match(/^Show in Sidebar \((\d+)\/(\d+)\)$/);
      if (m) value = `在侧栏中显示（${m[1]}/${m[2]}）`;
    }
    if (value === undefined && key.includes('Comment') && el?.closest('[data-testid="aux-pane-floating-composer-comment-badge"]')) {
      const m = key.match(/^(\d+) Comments?$/);
      if (m) value = `${m[1]} 条批注`;
      else if (key === 'Comment' || key === 'Comments') value = '条批注';
    }
    if (value === undefined && key.includes('Attached') && el?.closest('[data-testid="aux-pane-floating-composer-attachment-badge"]')) {
      const m = key.match(/^(\d+) Attached$/);
      if (m) value = `${m[1]} 个附件`;
      else if (key === 'Attached') value = '个附件';
    }
    if (value === undefined && key.includes(' task') && el?.closest('[data-testid="aux-pane-floating-composer-status"]')) {
      const m = key.match(/^(\d+) tasks? running$/);
      if (m) value = `${m[1]} 个任务正在运行`;
    }
    if (value === undefined && key.startsWith('No messages matching “') && el?.closest('[data-testid="agent-remote-session-search-empty"]')) {
      const m = key.match(/^No messages matching “(.*)”( in loaded messages)?\.$/);
      if (m) value = m[2] ? `已加载消息中未找到匹配“${m[1]}”的内容。` : `未找到匹配“${m[1]}”的消息。`;
    }
    if (value === undefined && key.startsWith('Searching ') && el?.closest('[data-testid="agent-remote-session-search-older-banner"]')) {
      const m = key.match(/^Searching (\d+) loaded messages? — older history available$/);
      if (m) value = `正在搜索已加载的 ${m[1]} 条消息 — 可加载更早历史`;
    }
    if (value === undefined && key.includes('match') && el?.closest('[data-testid="agent-remote-session-search-count"]')) {
      const m = key.match(/^(\d+)(\+?) match(?:es)?$/);
      if (m) value = `${m[1]}${m[2]} 条匹配`;
    }
    if (value === undefined && (key.startsWith('Show all (') || key.startsWith('Restore ') || key.includes('working quietly')) && el?.closest('[data-testid="feed-caught-up"]')) {
      const bg = key.match(/^(\d+) agents? (?:is|are) working quietly in the background\. Anything that needs your input will show up here\.$/);
      const all = key.match(/^Show all \((\d+)\)$/);
      const rst = key.match(/^Restore (\d+) cleared$/);
      if (bg) value = `${bg[1]} 个智能体正在后台静默运行。需要你处理的内容会显示在这里。`;
      else if (all) value = `显示全部（${all[1]}）`;
      else if (rst) value = `恢复已清除的 ${rst[1]} 项`;
    }
    if (value === undefined && key.startsWith('Reset (') && el?.closest('[data-testid="feeds-view"] header')) {
      const m = key.match(/^Reset \((\d+) cleared\)$/);
      if (m) value = `重置（已清除 ${m[1]} 项）`;
    }
    if (value === undefined && el?.matches('h1.home-greeting-title') && el.closest('[data-testid="home-greeting"]')) {
      const hey=key.match(/^Hey (.+), what should we build today\?$/);
      const back=key.match(/^Welcome back, (.+)\. Where should we pick up\?$/);
      const next=key.match(/^Good to see you, (.+)\. What's next\?$/);
      if (hey) value=`你好，${hey[1]}，今天想做些什么？`;
      if (back) value=`欢迎回来，${back[1]}。接下来从哪里继续？`;
      if (next) value=`很高兴见到你，${next[1]}。接下来做什么？`;
    }
    if (value === undefined && isSidebarPagination(el)) {
      const count=key.match(/^See all \((\d+)\)$/);
      if (count) value=`查看全部（${count[1]}）`;
    }
    if (value === undefined && el?.matches('[data-testid="voice-picker-use"]')) {
      const voice=key.match(/^Use (.+)$/);
      if (voice && voiceNames.has(voice[1])) value=`使用 ${voice[1]}`;
    }
    if (value === undefined && el?.closest('.settings-modal-container') && key.startsWith('Send feedback as ')) value = '以 ' + key.slice(17) + ' 的身份发送反馈';
    if (value === undefined && el?.closest('.settings-modal-container')) {
      const weekly=key.match(/^You have used some of your weekly limit, it will fully refresh in (\d+ (?:days?|hours?|minutes?)(?:, \d+ (?:days?|hours?|minutes?))*)\.$/);
      if (weekly) {
        const units={day:'天',hour:'小时',minute:'分钟'};
        const duration=weekly[1].split(', ').map(part=>{
          const [,count,unit]=part.match(/^(\d+) (day|hour|minute)s?$/);
          return `${count} ${units[unit]}`;
        }).join(' ');
        value=`本周配额已使用一部分，将在 ${duration}后完全恢复。`;
      }
    }
    if (value === undefined && el?.closest('[data-testid="customizations-empty-state"]')) {
      const empty = key.match(/^No plugins found for "(.*)"\.$/);
      const search = key.match(/^Search for "(.*)" in the Marketplace$/);
      if (empty) value = `未找到与“${empty[1]}”匹配的插件。`;
      if (search) value = `在插件市场中搜索“${search[1]}”`;
    }
    if (value === undefined && el?.closest('[data-testid="add-mcp-screen"]')) {
      const result=key.match(/^No MCP servers found for "(.*)"$/);
      if (result) value=`未找到与“${result[1]}”匹配的 MCP 服务器`;
    }
    if (value === undefined && el?.closest('[data-testid="app-logo-menu"]')) {
      const ver=key.match(/^Version (\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)$/);
      if (ver) value=`版本 ${ver[1]}`;
    }
    if (value === undefined && el?.closest('[data-testid="plugin-permission-revoke-all-modal"]')) {
      const revoke=key.match(/^All (\d+) will be revoked\. The plugin will ask before doing this again\.$/);
      if (revoke) value=`全部 ${revoke[1]} 项权限将被撤销。此后该插件再次执行相关操作前将先征求你的同意。`;
    }
    if (value === undefined && el?.closest('[data-testid="load-older-messages-button"]')) {
      const older=key.match(/^No messages in last (\d+) steps (—|,) load older$/);
      if (older) value=older[2]==='—'?`最近 ${older[1]} 步内无消息 — 加载更早消息`:`最近 ${older[1]} 步内无消息，加载更早消息`;
    }
    if (value === undefined && (key.endsWith('% used') || key.endsWith(' tokens')) && el?.closest('[data-testid="context-usage-panel"]')) {
      const pct = key.match(/^(\d+)% used$/);
      const tok = key.match(/^([0-9.]+[KM]?) of ([0-9.]+[KM]?) tokens$/);
      if (pct) value = `已使用 ${pct[1]}%`;
      else if (tok) value = `${tok[1]} / ${tok[2]} tokens`;
    }
    if (value === undefined && key.startsWith('Saved Gemini API key ending in ') && el?.closest('[data-testid="api-keys-form"]')) {
      value = `已保存的 Gemini API 密钥（尾号 ${key.slice(31)}）`;
    }
    if (value === undefined && (key.includes('available') || key.includes('banked reset') || key.includes('left') || key.includes('Expires') || key.startsWith(', expires '))) {
      if (el?.closest('[data-testid="banked-resets-count"]')) {
        const m = key.match(/^(\d+) available$/);
        if (m) value = `可用 ${m[1]} 次`;
      } else if (el?.closest('[data-testid="input-box-notification-card-badge"]')) {
        const m = key.match(/^(\d+) banked resets? available$/);
        if (m) value = `可用 ${m[1]} 次重置`;
      } else if (el?.closest('[data-testid="banked-reset-confirm-modal"]')) {
        const m = key.match(/^(\d+) banked resets?$/);
        const exp = key.match(/^, expires (.+)$/);
        if (m) value = `${m[1]} 次可用重置`;
        else if (exp) value = `，有效期至 ${exp[1]}`;
      } else if (el?.closest('[data-testid="banked-resets-section"]')) {
        const left = key.match(/^(\d+) left$/);
        const exp = key.match(/^(.+?) · Expires (.+) \((\d+)d left\)$/);
        if (left) value = `剩余 ${left[1]} 次`;
        else if (exp) value = `${exp[1]} · 有效期至 ${exp[2]}（剩余 ${exp[3]} 天）`;
      } else if (key.startsWith('Use banked reset (')) {
        const m = key.match(/^Use banked reset \((\d+) left\)$/);
        if (m) value = `使用可用重置（剩余 ${m[1]} 次）`;
      }
    }
    if (value === undefined && key.startsWith('Trust folders in ') && el?.closest('[role="dialog"]')) {
      const m = key.match(/^Trust folders in (.+)\?$/);
      if (m) value = m[1] === 'this project' ? '信任此项目中的文件夹？' : `信任 ${m[1]} 中的文件夹？`;
    }
    if (value === undefined && (key.startsWith('Import cookies from Chrome (') || key.startsWith('No cookies found for ') || key.startsWith('Could not import cookies for ') || key.startsWith('Imported ')) && el?.closest('[data-testid="url-security-chrome-import"]')) {
      const btn = key.match(/^Import cookies from Chrome \(([^)]+)\)$/);
      const empty = key.match(/^No cookies found for ([^ ]+) in Chrome\.$/);
      const err = key.match(/^Could not import cookies for ([^ ]+)\.$/);
      const ok = key.match(/^Imported (\d+) cookies? from (.+) and reloaded ([^ ]+)\.$/);
      if (btn) value = `从 Chrome 导入 Cookie（${btn[1]}）`;
      else if (empty) value = `在 Chrome 中未找到 ${empty[1]} 的 Cookie。`;
      else if (err) value = `无法导入 ${err[1]} 的 Cookie。`;
      else if (ok) value = `已从 ${ok[2]} 导入 ${ok[1]} 个 Cookie 并重新加载 ${ok[3]}。`;
    }
    if (value === undefined && key.startsWith('No sites match “') && el?.closest('[data-testid="browser-site-data-chrome-no-match"],[data-testid="browser-site-data-no-match"]')) {
      const m = key.match(/^No sites match “(.*)”\.$/);
      if (m) value = `没有匹配“${m[1]}”的站点。`;
    }
    if (value === undefined && key.startsWith('Stopped ') && el?.closest('[data-testid="computer-stop-all-notice"]')) {
      const m = key.match(/^Stopped (\d+) agents? · Always-allowed apps unchanged$/);
      if (m) value = `已停止 ${m[1]} 个智能体 · 始终允许的应用设置未变`;
    }
    if (value === undefined && key.startsWith('Upload all local (') && el?.closest('[data-testid="upload-all-local-skills-button"]')) {
      const m = key.match(/^Upload all local \((\d+)\)$/);
      if (m) value = `上传全部本地技能（${m[1]}）`;
    }
    if (value === undefined && key.startsWith('Show ') && el?.closest('[data-testid="changed-files-show-more"]')) {
      const m = key.match(/^Show ([\d,]+) more(?: \(([\d,]+) remaining\))?$/);
      if (m) value = m[2] ? `再显示 ${m[1]} 项（剩余 ${m[2]} 项）` : `再显示 ${m[1]} 项`;
    }
    if (value === undefined && key.endsWith(' customizations failed to load')) {
      const m = key.match(/^(\d+) customizations failed to load$/);
      if (m) value = `有 ${m[1]} 项自定义内容加载失败`;
    }
    if (value === undefined && key.endsWith(' is minimized') && el?.closest('[data-testid="computer-live-state-minimized"]')) {
      const m = key.match(/^(.+) is minimized$/);
      if (m) value = `${m[1]} 已最小化`;
    }
    if (value === undefined && key.startsWith('Show ') && el?.closest('[data-testid="computer-subagent-steps-earlier"]')) {
      const m = key.match(/^Show (\d+) earlier steps$/);
      if (m) value = `显示较早的 ${m[1]} 个步骤`;
    }
    if (value === undefined && key.endsWith(' new') && el?.closest('[data-testid="new-team-agents-pill"]')) {
      const m = key.match(/^(\d+) new$/);
      if (m) value = `${m[1]} 个新增`;
    }
    if (value === undefined && (key.endsWith(' new team agents available') || key.startsWith('Show all (')) && el?.closest('[data-testid="new-team-agents-popover"],[data-testid="instance-selector-show-all"]')) {
      const avail = key.match(/^(\d+) new team agents available$/);
      const all = key.match(/^Show all \((\d+)\)$/);
      if (avail) value = `有 ${avail[1]} 个新的团队智能体可用`;
      else if (all) value = `显示全部（${all[1]}）`;
    }
    if (value === undefined && key.startsWith('Automation backlog (') && el?.closest('[data-testid="sidebar-agent-hover-card-backlog"]')) {
      const m = key.match(/^Automation backlog \((.+)\)$/);
      if (m) value = `自动化任务积压（${m[1]}）`;
    }
    if (value === undefined && (key.endsWith(' status updates') || key.endsWith(' earlier updates')) && el?.closest('[data-testid="session-status-group-toggle"]')) {
      const st = key.match(/^(\d+) status updates$/);
      const ear = key.match(/^(\d+) earlier updates$/);
      if (st) value = `${st[1]} 条状态更新`;
      else if (ear) value = `${ear[1]} 条较早更新`;
    }
    if (value === undefined && key.endsWith('...') && el?.closest('[data-testid="topic-route-checking-label"]')) {
      let m;
      if ((m = key.match(/^Loading (\d+) open threads? and recent activity\.\.\.$/))) value = `正在加载 ${m[1]} 个进行中的话题和近期动态…`;
      else if ((m = key.match(/^Checking (\d+) open threads?\.\.\.$/))) value = `正在检查 ${m[1]} 个进行中的话题…`;
      else if ((m = key.match(/^Reading recent messages in (\d+) candidate threads?\.\.\.$/))) value = `正在读取 ${m[1]} 个候选话题的近期消息…`;
      else if ((m = key.match(/^Ranking (\d+) candidate threads?\.\.\.$/))) value = `正在排序 ${m[1]} 个候选话题…`;
      else if ((m = key.match(/^Analyzing (\d+) open threads?(?: · (\d+) workstreams?)?\.\.\.$/))) value = m[2] ? `正在分析 ${m[1]} 个进行中的话题 · ${m[2]} 个工作流…` : `正在分析 ${m[1]} 个进行中的话题…`;
      else if ((m = key.match(/^Analyzing (\d+) workstreams?\.\.\.$/))) value = `正在分析 ${m[1]} 个工作流…`;
    }
    if (value === undefined && key.startsWith('Everyone in ') && key.endsWith(' sees this') && el?.closest('[data-testid="topic-feed-composer-audience"]')) {
      const m = key.match(/^Everyone in (.+) sees this$/);
      if (m) value = `${m[1]} 中的所有人可见`;
    }
    if (value === undefined && key.endsWith(' messages') && el?.closest('[data-testid="topic-feed-thread-reply-count"]')) {
      const m = key.match(/^(\d+) messages$/);
      if (m) value = `${m[1]} 条消息`;
    }
    if (value === undefined && (key.endsWith(' · Connected') || key.endsWith(' · Expired') || key.endsWith(' · Not signed in')) && el?.closest('[data-testid^="user-mcp-server-"]')) {
      const m = key.match(/^(.+) (· (?:Connected|Expired|Not signed in))$/);
      if (m && Object.hasOwn(dictionary, m[2])) value = `${m[1]} ${dictionary[m[2]]}`;
    }
    if (value === undefined || value === key) return text;
    return text.slice(0, text.indexOf(key)) + value + text.slice(text.indexOf(key) + key.length);
  }
  const deniedTags = new Set(['SCRIPT','STYLE','PRE','CODE','TEXTAREA','INPUT','IFRAME','WEBVIEW']);
  const deniedIds = new Set([...deny.matchAll(/\[data-testid="([^"]+)"\]/g)].map(m=>m[1]));
  const uiIdSet = new Set(uiIds);
  const roles = new Set(['dialog','alertdialog','menu','menuitem','menuitemradio','option','tooltip','alert']);
  const settingsNav = new Set(['General','App','Application','Appearance','Notifications','Models','Customizations','Browser','Conversations','Shortcuts','Developer','Running','Credentials','Jetski Chat','Provide Feedback','Give Feedback','Projects','Workspaces','Agents','Environments','AgentAccess','Permissions']);
  const userNavSections = new Set(['Projects','Workspaces','项目','工作区']);
  function isSettingsUserItem(el, id) {
    if (!id.startsWith('settings-nav-item-')) return false;
    if (!settingsNav.has(id.slice(18))) return true;
    const sectionHeading = el.parentElement?.parentElement?.previousElementSibling?.querySelector('h2')?.textContent?.trim();
    return Boolean(sectionHeading && userNavSections.has(sectionHeading));
  }
  // These wrappers mix app chrome with user-owned names. They remain blocked by
  // default; only the exact badges, headings and attributes below may be translated.
  const mixedIds = new Set(['model-selector-trigger','project-selector-trigger',
    'project-customizations-content','workspace-customizations-view','customization-card','sidecar-row',
    'voice-settings-name','voice-settings-mic','branch-pill-trigger','location-selector-trigger',
    'browser-site-data-site','location-local','location-cloud',
    'credential-scope-select','browser-site-data-chrome-site','url-security-chrome-profile-select',
    'browser-site-data-chrome-profile-trigger','remote-plugin-contents',
    'computer-confirmation-card','computer-confirmation-agent',
    'session-status-latest','session-optimistic-status','session-delivery-chip',
    'agent-remote-session-attachment-error','topic-route-error-message',
    'select-plan-row','settings-error-messages-card']);
  const voiceNames = new Set(['Fola','Arlo','Cleo','Finn','Gero','Lora','Neno','Olin','Tari']);
  // Audited built-in command labels; custom/unknown command names are left alone.
  const shortcutCommands = new Set(['Accept Step','Reject Step','Toggle Model Selector','Start Voice Recording','Stop Voice Recording',
    'Toggle Voice Recording','Mute Voice Mic','Mute Voice Speaker','Toggle Terminal','Toggle Word Wrap','Toggle Project Selector',
    'Toggle Environment Selector','Toggle Side Panel','Toggle Maximize Side Panel','Toggle Overview Panel','New Conversation','New Window',
    'Close Tab','Open Settings','Split Terminal','Split Conversation Vertically','Split Conversation Horizontally','Equalize Split Panes',
    'New Terminal Tab','New Tab','Reopen Closed Tab','File Picker','Open File Search','Open Command Palette','Open Conversation Picker','Search Conversations',
    'Open Workspace Selector','Open in Cider','Add to Chat','Quote Selection','Side Question Selection','Open in Code Search',
    'Comment on Selection','Focus Input','Zoom In','Zoom Out','Reset Zoom','Find in Pane','Go Back','Go Forward','Code Search',
    'Scheduled Tasks','Automations','Select Next Conversation','Select Previous Conversation','Move Conversation Up','Move Conversation Down',
    'Open Keyboard Shortcuts','Terminal: Add to Chat','Refresh gcert Credentials','Toggle Sidebar','Provide Feedback',
    'Copy Conversation Markdown','Archive This Conversation','Pin This Conversation','Unpin This Conversation','Find in Conversation',
    'Jump to Previous Prompt','Jump to Next Prompt','Mark All as Read','Mark This Conversation as Read','Mark This Conversation as Unread',
    'Rename This Conversation','Move to New Group','Remove from Group','Open Trajectory Debug View','Copy Conversation ID',
    'Copy Trajectory ID','Download Diagnostics','Toggle Between Light/Dark Themes','Connect to SSH Host…','Stop SSH Server…',
    'Switch to This Computer','Previous Side Panel Tab','Next Side Panel Tab','Collapse All Folders','Expand All Folders',
    'Select All','Cancel Generation','Submit Prompt (Alternate to Enter)',
    ...Array.from({length:9},(_,i)=>`Select Sidebar Item ${i+1}`)]);
  const chromeAttributes = new Set(['Display Options','More Actions','Go Back','Go Forward',
    'Toggle Sidebar','Toggle sidebar','Toggle Sidebar, conversations need attention',
    'Search Conversations','Typeahead menu','Sidebar','Notifications','Copy path','Copy Path',
    'Copy Config File Path','Copied','Path copied!','Clear search','Clear Search',
    'Customizations views','Customizations source','Create plugin','Dismiss error',
    'Actions','Add automation','Select model','Context window','Search customizations...',
    'Search MCP servers by name','Open settings menu','Upload Debug Bundle','Close Panel',
    'Close Sidebar','New Terminal','Close downloads','View site information','Search shortcuts...',
    'Search branches','Search sites...','Filter files...','Open Terminal',
    'Toggle Terminal Panel','Toggle Side Panel','Stop execution','Stop subagent',
    'Forward','Show in folder','Cancel download','Remove from list','Project options','New Conversation in Project',
    'New Conversation in Workspace','Archive conversation','Pin conversation','Unpin conversation','More options','More actions',
    'Start Voice mode','End Voice mode','Start Live Chat','End Live chat','Previous voice','Next voice','Voice volume',
    'Background color picker','Foreground color picker','Accent color picker',
    'Sort and filter conversations','Previous card','Next card','Announcements and tips','Record voice memo','Stop recording','Hidden hosts','Choose icon and color','Voice speed',
    'Customize Sidebar','Filter and Sort','Plugins Options','Show or Hide Plugins','Filter plugins','Clear category','Pinned Actions',
    'Application Menu','Cloud conversation','Continue as a new conversation','Coordinators Options','New agent',
    'Return to Inbox','Resolve conversation','Inbox Mode','Working Section','Show Automations','Show Plugins',
    'Orchestrator model selection','Selected dictation languages','Available dictation languages','Dictation language options','Toggle language list',
    'Search languages to add (e.g. English, Spanish, 中文, yue)...','Search Repositories…','Type your own answer',
    'Self-watch target presets','Search identities','Search by name or username',
    'Auto-Resolve','Clone from Remote','Clone from This Computer','Failed to send queued message','GitHub Repositories','Plugin permissions','Subtitle',
    'Locked while grouped by Status',
    'Search settings','Settings search results','Agents Options','Filter agents','Filter agents…','Search by name or identity…',
    'Filter feed','Close details','Collapse panel','Expand panel','Resize details panel','Send reply',
    'Close search','Close search (Esc)','Previous match','Next match','Previous (older) match (Shift+Enter)','Next (newer) match (Enter)',
    'Search messages in this chat','Search messages…','Search results','Hide matching messages list','Show matching messages list',
    'Copy thread link','Thread link copied','Copied thread link','Open conversation','Open linked conversation',
    'Add reaction','Mention suggestions','Conversation input','Paste .env entries',
    'Enter value (hidden after saving; multiline supported)','Paste secret key (hidden after saving)',
    'e.g. App Environment','e.g. Service API Key','Enter value',
    'Record Audio','Maximize Pane','Restore Pane','View Branches','Set up remote automation in chat',
    'Sent as a quiet FYI (delivered on next turn without waking agent)',
    'Reply, or approve with changes…','Steer while it works…','Ask for a follow-up…','Pick this back up…',
    'File','Zoom',
    'Gemini API key','Enter API key','Hide API key','Show API key','Delete key','Untrusted folders',
    'Select Chrome profile','Sites in Chrome','Sites with cookies','Search Chrome sites','Search sites',
    'Copy Chrome remote debugging link','Copied Chrome remote debugging link',
    'Layout','Browser agents','Good voice call','Bad voice call','Additional voice call feedback',
    'What did you like about this call? (optional)','Tell us anything else here (optional)','Dismiss voice dictation error',
    'Add Skill','Available Locally','Available in Remote','Copy OAuth redirect URI',
    'Ask the agent to diagnose and fix this server','Sign-in required','Ready','Pending','Error','Disabled','Connections',
    'Hide Seasonal Touches','Queued for delivery to the agent','Delivered to agent','Message delivery failed',
    'Dismiss conversation open elsewhere warning','Personal Agents Options','Team Agents Options',
    'New personal agent','New team agent','Open Workspaces','Open Projects',
    'Computer windows','Computer steps','Snooze conversation','Wake now','Close new agents popover',
    'Unread mention','Automation backlog','Streamed browser viewport','Copy error messages',
    'Sending message','Sending…','Waiting for agent','Add MCP server','Available plans','Other plan options',
    'Continue with Google','Existing thread match','Choose matching thread','Cancel routing','Cancel routing check',
    'Dismiss matching open threads','Dismiss routing error','Start a new thread','Start a new thread…','Start thread',
    'Bookmark thread','Remove bookmark','Dismiss attachment error','Search settings...',
    'Open side-by-side view','Close split view and go to forked conversation',
    'Show fewer linked artifacts','Fold linked items','Type a message or attach a file to send','Group Actions']);
  const historyText = new Set(['This page is going away soon','Search conversations with',
    'in the top left.','View archived in the sidebar','menu)']);
  const emptyConversations = new Set(['No conversations yet','No conversations found',
    'No pinned conversations','Drop to add to group','All caught up']);
  const customizationText = new Set(['No custom agents yet.','No skills or rules yet.',
    'No skills or rules match this filter.','No MCP servers yet. Use Add to browse the store.',
    'Loading available plugins...','Loading installed plugins...','Loading workspace customizations...',
    'Loading token usage...','No token data available.','There are no customizations enabled.',
    'The breakdown below shows token usage from customizations like rules, skills, and MCP. If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.']);
  function isSidebarPagination(el) {
    return el?.matches('button.select-none.text-muted-foreground') &&
      el.closest('[data-testid="conversation-list-sidebar"]') && !el.closest('[data-sidebar-row-id]');
  }
  function isVoiceMicList(el) {
    return el?.getAttribute('role') === 'listbox' && Boolean(el.id) &&
      doc.querySelector('[data-testid="voice-settings-mic"] [role="combobox"]')?.getAttribute('aria-controls') === el.id;
  }
  function extraTextAllowed(node, el) {
    const old = originals.get(node);
    const key = (old && node.nodeValue === old.translated ? old.source : node.nodeValue).trim();
    if (/^\d+ cookies?$/.test(key) && el.matches('[data-testid="browser-site-data-site"] span.text-muted-foreground')) return true;
    if ((key === 'Installed separately' && el.matches('[data-testid="bundle-installed-separately"]')) ||
        (key === 'No longer available' && el.matches('[data-testid="bundle-unavailable-note"]'))) return true;
    if (isSidebarPagination(el) && (/^See all \(\d+\)$/.test(key) || key === 'See less')) return true;
    if (['Pinned','Pinned Conversations'].includes(key) && el.closest('[data-testid="pinned-section-header"]')) return true;
    // The original validates voice names, and suffixes duplicate microphone labels.
    // These two exact placeholders cannot be actual voice/device display names.
    if (key === 'Not set' && el.matches('[data-testid="voice-settings-name"]')) return true;
    if (key === 'System default' && (el.closest('[data-testid="voice-settings-mic"]') || isVoiceMicList(el.closest('[role="listbox"]')))) return true;
    if (key === 'This Computer' && el.matches('span.truncate') &&
        el.closest('[data-testid="location-local"],[data-testid="location-selector-trigger"]')) return true;
    if (key === 'Remote' && el.closest('[data-testid="location-selector-trigger"]')) return true;
    if (['Remote','Runs in a cloud environment','Clones this repo in a cloud environment'].includes(key) &&
        el.closest('[data-testid="location-cloud"][data-env-id="default"]')) return true;
    if (win.location.pathname === '/history' && historyText.has(key) && el.tagName === 'SPAN') return true;
    if (win.location.pathname === '/history' && ['(','.'].includes(key) && el.closest('.rounded-lg.border.bg-card')) return true;
    if (emptyConversations.has(key) && el.matches('.select-none.text-muted-foreground,span.select-none.opacity-30')) return true;
    if (customizationText.has(key) &&
        (win.location.pathname.startsWith('/customizations') || el.closest('[data-testid="project-customizations-content"]')) &&
        el.matches('p.text-muted-foreground,div.text-muted-foreground,span[role="status"]')) return true;
    if (['Skills','Rules','Plugins','Custom Agents'].includes(key) && el.tagName === 'H3' &&
        el.closest('[data-testid="workspace-customizations-view"]')) return true;
    // 2.25.0 model notices are separate rounded badges, never the model name span.
    if (['Notice','New','Leaving Soon','Leaving soon','Unavailable'].includes(key) &&
        el.closest('[data-testid="model-selector-item"],[data-testid="model-selector-effort-group-row"]') && el.closest('div.bg-secondary.rounded-full')) return true;
    if (['Built In','Global','Workspace'].includes(key) && el.matches('span[aria-label].rounded-full.font-normal')) return true;
    if (key === 'Global' && el.matches('span.rounded.shrink-0.text-blue-400') &&
        el.closest('[data-testid="workspace-customizations-view"]')) return true;
    // Collapsed floating composer displays user draft at opacity-90; only empty placeholder has opacity-60.
    if (key === 'Ask anything' && el.classList.contains('opacity-60') &&
        el.closest('[data-testid="aux-pane-floating-composer-trigger"]')) return true;
    if ((el.getAttribute('data-testid') === 'credential-auth-pill' ||
         (key === 'Global' && el.getAttribute('data-testid') === 'settings-row-badge') ||
         ['Replace','Configure','Delete'].includes(key)) &&
        el.closest('[data-testid^="credential-row-"]')) {
      if (el.getAttribute('data-testid') === 'credential-auth-pill') return true;
      if (key === 'Global' && el.getAttribute('data-testid') === 'settings-row-badge') return true;
      if (['Replace','Configure','Delete'].includes(key) &&
          el.closest('[data-testid^="credential-rotate-"],[data-testid^="credential-delete-"]')) return true;
    }
    if (key === 'Global (all projects)' && el.closest('[data-testid="credential-scope-select"]')) return true;
    if (['All','Needs you','Working','Unread','Done'].includes(key) && el.tagName === 'SPAN' &&
        el.closest('[data-testid="feed"] [role="group"]')) return true;
    if (['Open conversation','Open parent'].includes(key) && el.closest('[data-testid="feed-details"] header button')) return true;
    if (el.tagName === 'BUTTON' && el.firstChild?.nodeType === 3 &&
        el.firstChild.nodeValue?.trimStart().startsWith('Reset (') &&
        el.closest('[data-testid="feeds-view"] header') &&
        Array.from(el.childNodes).every(n => n.nodeType === 3)) {
      const joined = Array.from(el.childNodes).map(n => { const o = originals.get(n); return o && n.nodeValue === o.translated ? o.source : n.nodeValue; }).join('').trim();
      if (/^Reset \(\d+ cleared\)$/.test(joined)) return true;
    }
    if (['Signed in in Chrome','Signed in here · Available in Chrome','Sign in directly on Google.','Import','Update'].includes(key) &&
        el.closest('[data-testid="browser-site-data-chrome-site"]')) return true;
    if (key === 'Select Chrome profile' &&
        el.closest('[data-testid="url-security-chrome-profile-select"],[data-testid="browser-site-data-chrome-profile-trigger"]')) return true;
    if (['Skills','MCP servers'].includes(key) && el.closest('[data-testid="remote-plugin-contents"] button, [data-testid="remote-plugin-contents"] h3')) return true;
    if (el.closest('[data-testid="computer-confirmation-card"]')) {
      if (el.closest('[data-testid="computer-confirmation-approve"],[data-testid="computer-confirmation-take-over"],[data-testid="computer-confirmation-deny"],[data-testid="computer-confirmation-message"]')) return true;
      if (key === "Agent's description (not verified)" && el.classList.contains('font-medium') && el.parentElement?.getAttribute('data-testid') === 'computer-confirmation-agent') return true;
      if (!el.closest('[data-testid="computer-confirmation-agent"]')) {
        if (el.matches('span.shrink-0.text-secondary-foreground') && Array.from(el.childNodes).every(n => n.nodeType === 3)) {
          const joined = Array.from(el.childNodes).map(n => { const o = originals.get(n); return o && n.nodeValue === o.translated ? o.source : n.nodeValue; }).join('').trim();
          if (['Action:','App:','Window:','Element:','Text to type:','Text to send:','To:','Site:'].includes(joined)) return true;
        }
        if (!el.classList.contains('break-words') && ['Confirm before the agent continues','Loading what the agent wants to do…','This request is no longer available.','A sensitive action is waiting.','Approve isn’t available: type this yourself.','Approve isn’t available for this action.','Approve isn’t available: there is no screenshot of the target.','Verified'].includes(key)) return true;
      }
    }
    if (key === 'Latest status' && el.tagName === 'SPAN' && !el.closest('.break-words') && el.closest('[data-testid="session-status-latest"]')) return true;
    if (el.closest('[data-testid="session-optimistic-status"]')) {
      if (key === 'Failed' && el.tagName === 'SPAN') return true;
      if (el.closest('[data-testid="session-optimistic-retry"],[data-testid="session-optimistic-dismiss"]')) return true;
    }
    if (el.closest('[data-testid="session-delivery-chip"]')) {
      if (['Queued','Delivered','Failed','Not delivered'].includes(key) && el.tagName === 'SPAN') return true;
      if (el.closest('[data-testid="session-message-retry"]')) return true;
    }
    if (key === '· Retry' && el.classList.contains('text-muted-foreground') && el.closest('[data-testid="agent-remote-session-attachment-error"]')) return true;
    if (['Could not check open threads','Could not create thread','Could not send to selected thread'].includes(key) && el.closest('[data-testid="topic-route-error-message"]')) return true;
    if (['Limited usage at no cost','Limited usage, billed through Google One','Higher usage limits','Higher usage limits, billed through Google One'].includes(key) && el.closest('[data-testid="select-plan-row"]')) return true;
    if (key === 'Failed to parse settings. Fix and restart.' && el.closest('[data-testid="settings-error-messages-card"]')) return true;
    if (el.closest('[data-testid^="user-mcp-server-"]') && !el.closest('[data-testid="add-user-mcp-server-form"]')) {
      if (['Sign in','Reconnect','Connecting...','Remove'].includes(key) && el.closest('button')) return true;
      if (el.classList.contains('text-muted-foreground') && Array.from(el.childNodes).every(n => n.nodeType === 3)) {
        const joined = Array.from(el.childNodes).map(n => { const o = originals.get(n); return o && n.nodeValue === o.translated ? o.source : n.nodeValue; }).join('').trim();
        if (/ · (?:Connected|Expired|Not signed in)$/.test(joined)) return true;
      }
    }
    if (el.closest('[data-testid^="new-team-agent-row-"]')) {
      if (key === 'Member' && el.matches('span.rounded-full')) return true;
      if (el.closest('[data-testid^="new-team-agent-show-"],[data-testid^="new-team-agent-hide-"]')) return true;
    }
    if (el.closest('[data-testid^="topic-route-row-"]') && el.closest('[data-testid^="topic-route-candidate-"],[data-testid^="topic-route-details-toggle-"]')) return true;
    if (el.closest('[data-testid="topic-feed-thread-reply-count"]') && el.matches('span[data-find-ignore="true"]')) return true;
    return false;
  }
  function chromeAttribute(el, attr, source) {
    if (!['aria-label','title','placeholder'].includes(attr)) return source;
    const id = el.getAttribute('data-testid');
    if (attr === 'aria-label') {
      if (id === 'aux-pane-floating-composer-status' && source.endsWith(' — restore split view')) {
        const base = source.slice(0, -21);
        return `${translate(base, el)} — 恢复分栏视图`;
      }
      if (id === 'customize-group-by' || id === 'customize-idle-limit') {
        const group = id === 'customize-group-by';
        const label = group ? 'Group By' : 'Idle Conversations';
        const options = group ? ['Project','Workspace','Repo','Environment','Status','None'] : ['Show 5','Show 10','Show All'];
        if (source.startsWith(label + ': ')) {
          const option = source.slice(label.length + 2);
          return dictionary[label] + '：' + (options.includes(option) ? dictionary[option] : option);
        }
      }
      if (source === 'Permission approval scope' && el.getAttribute('role') === 'radiogroup') return dictionary[source];
      if (id === 'branch-pill-trigger' && source.startsWith('Branch, current: ')) return '分支，当前：' + source.slice(17);
      if (id?.startsWith('voice-picker-dot-') && el.closest('[data-testid="voice-picker"]')) {
        const voice=source.match(/^(.+), voice (\d+) of (\d+)$/);
        if (voice && voiceNames.has(voice[1])) return `${voice[1]}，音色 ${voice[2]}/${voice[3]}`;
      }
      if (el.closest('[data-testid^="shortcut-row-"]')) {
        const add = source.match(/^Add shortcut for (.+)$/);
        const binding = source.match(/^(Shortcut|Remove shortcut) (.+?) for (.+)$/);
        const reset = source.match(/^Reset (.+) to default$/);
        if (reset && shortcutCommands.has(reset[1])) return `将“${dictionary[reset[1]] || reset[1]}”恢复为默认快捷键`;
        if (add || binding) {
          const command = add ? add[1] : binding[3];
          const label = shortcutCommands.has(command) && Object.hasOwn(dictionary, command) ? dictionary[command] : command;
          if (add) return `为“${label}”添加快捷键`;
          if (binding[1] === 'Shortcut') return `“${label}”的快捷键：${binding[2]}`;
          return `移除“${label}”的快捷键 ${binding[2]}`;
        }
      }
      if (id === 'browser-site-data-delete' && source.startsWith('Delete cookies for ')) {
        return '删除 ' + source.slice('Delete cookies for '.length) + ' 的 Cookie';
      }
      const locationPrefix = 'Where the agent runs, current: ';
      if (id === 'location-selector-trigger' && source.startsWith(locationPrefix)) {
        const location = source.slice(locationPrefix.length);
        const name = ['This Computer','Remote'].includes(location) ? dictionary[location] : location;
        return '智能体运行位置，当前：' + name;
      }
      if (el.tagName === 'BUTTON' && win.location.pathname.startsWith('/customizations') && source.startsWith('More actions for ')) return source.slice(17) + ' 的更多操作';
      if (id === 'model-selector-trigger' && source.startsWith('Select model, current: ')) return '选择模型，当前：' + source.slice(23);
      if (id === 'project-selector-trigger' && source.startsWith('Select project, current: ')) {
        const name=source.slice(25);
        return '选择项目，当前：' + (name === 'No Project' && !el.querySelector('[data-project-icon]') ? '无项目' : name);
      }
      if (id === 'permissions-selector-trigger' && source.startsWith('Agent permissions preset selector, current: ')) {
        const preset=source.slice(44);return '权限预设，当前：' + (dictionary[preset] || preset);
      }
      if (source.startsWith('Switch environment (') && source.endsWith(')')) {
        const env = source.slice(20, -1);
        return '切换环境（' + (dictionary[env] || env) + '）';
      }
      if (id === 'context-usage-indicator' && source.startsWith('Context window ')) {
        const pct = source.match(/^Context window (\d+)% full$/);
        const comp = source.match(/^Context window about (\d+)% full, compacted since the last response$/);
        if (pct) return `上下文窗口已使用 ${pct[1]}%`;
        if (comp) return `上下文窗口约已使用 ${comp[1]}%（自上次回复以来已压缩）`;
      }
      if (source.endsWith('% of the context window used') && el.closest('[data-testid="context-usage-panel"]')) {
        const m = source.match(/^(\d+)% of the context window used$/);
        if (m) return `已使用 ${m[1]}% 的上下文窗口`;
      }
      if (id === 'folder-trust-btn' && source.startsWith('Trust ')) return '信任 ' + source.slice(6);
      if (id === 'folder-untrust-btn' && source.startsWith('Untrust ')) return '取消信任 ' + source.slice(8);
      if (id === 'upload-local-skill-button' && source.startsWith('Upload ') && source.endsWith(' to Remote')) return `将 ${source.slice(7, -10)} 上传到远程`;
      if (id === 'mcp-server-fix-with-agent' && source.startsWith('Fix with Agent: ')) return '让智能体修复：' + source.slice(16);
      if (id === 'new-team-agents-pill' && source.endsWith(' available')) {
        const m = source.match(/^(\d+) new agents? available$/);
        if (m) return `有 ${m[1]} 个新智能体可用`;
      }
      if (id === 'new-team-agents-popover' && source.endsWith(' available')) {
        const m = source.match(/^(\d+) new team agents? available$/);
        if (m) return `有 ${m[1]} 个新的团队智能体可用`;
      }
      if (id === 'session-status-group-toggle' && (source.startsWith('Collapse ') || source.startsWith('Expand '))) {
        const m = source.match(/^(Collapse|Expand) (\d+) (status updates|earlier updates?)$/);
        if (m) return `${m[1] === 'Collapse' ? '折叠' : '展开'} ${m[2]} 条${m[3] === 'status updates' ? '状态更新' : '较早更新'}`;
      }
    }
    if (attr === 'title') {
      if (id === 'new-team-agents-pill' && source.endsWith(' available')) {
        const m = source.match(/^(\d+) new agents? available$/);
        if (m) return `有 ${m[1]} 个新智能体可用`;
      }
      if (id === 'topic-feed-thread-reply-count' && source.endsWith(' messages')) {
        const m = source.match(/^(\d+) messages$/);
        if (m) return `${m[1]} 条消息`;
      }
      if (id === 'topic-feed-thread-reply-count' && source === '1 message') return '1 条消息';
    }
    if (chromeAttributes.has(source) ||
        (el.matches('input,textarea') && (['inline-permission-deny-note','customizations-search','new-sidecar-name','new-sidecar-prompt','fastpick-input','branch-search','file-tree-filter-input',
           'project-selector-this-machine-search','project-selector-cloud-search','project-selector-ssh-host-search','project-selector-github-repos-search',
           'ssh-connect-host-input','coordinator-name-input','coordinator-goal-input','coordinator-settings-name',
           'dictation-languages-search-input','inline-card-freeform-input','settings-search-input','agents-visibility-search',
           'agent-remote-session-search-input','gemini-api-key-input','voice-call-feedback-text','topic-feed-composer-input'].includes(id) || el.closest('[data-testid="sidecars-view"],[data-testid="new-sidecar-modal"],[data-testid="add-mcp-screen"],[data-testid="browser-site-data-dialog"],[data-testid="credential-modal"],[data-testid="feed-reply"]'))) ||
        (el.matches('span[aria-label].rounded-full.font-normal') && ['Built In','Global','Workspace'].includes(source))) return translate(source,el);
    return source;
  }
  let scopeCache = new WeakMap();
  function scope(el) {
    if (!el || el.nodeType !== 1) return {blocked:false,allowed:false,hardBlocked:false};
    if (scopeCache.has(el)) return scopeCache.get(el);
    const parent = scope(el.parentElement);
    const id = el.getAttribute('data-testid') || '';
    const customEnvironment = id.startsWith('location-cloud-') && el.hasAttribute('data-env-id');
    const staticNoProject = id === 'project-selector-trigger' && !el.querySelector('[data-project-icon]') && ['Select project, current: No Project','选择项目，当前：无项目'].includes(el.getAttribute('aria-label'));
    const userNavBlocked = isSettingsUserItem(el, id);
    const isCredentialRow = id.startsWith('credential-row-');
    const isUserMcpRow = id.startsWith('user-mcp-server-') && !['user-mcp-server-name','user-mcp-server-url','user-mcp-server-auth-oauth','user-mcp-server-auth-none'].includes(id);
    const isNewTeamAgentRow = id.startsWith('new-team-agent-row-');
    const isTopicRouteRow = id.startsWith('topic-route-row-');
    const dynamicHardBlocked =
      (id.startsWith('credential-scope-option-') && id !== 'credential-scope-option-__global__') ||
      id.startsWith('chat-mention-option-') ||
      id.startsWith('topic-live-match-hint-') ||
      id.startsWith('topic-route-shortlist-item-') ||
      id.startsWith('instance-selector-item-') ||
      (el.tagName === 'STRONG' && Boolean(el.closest('[data-testid="delete-credential-modal"],[data-testid="replace-skill-modal"],[data-testid="uploading-skill-row"]'))) ||
      (el.tagName === 'H2' && Boolean(el.closest('[data-testid="feed-details"]'))) ||
      (el.classList.contains('truncate') && Boolean(el.closest('[data-testid="computer-app-policies"]')));
    const ownBlock = customEnvironment || isVoiceMicList(el) || deniedTags.has(el.tagName) || (deniedIds.has(id) && !staticNoProject) ||
      ['data-cascade-id','data-project-name','data-project-label','data-model-base','data-model-label','data-ssh-host','data-ag-zh-protect'].some(a=>el.hasAttribute(a)) ||
      (el.hasAttribute('contenteditable') && el.getAttribute('contenteditable') !== 'false') ||
      el.classList.contains('monaco-editor') || el.classList.contains('xterm') ||
      userNavBlocked || isCredentialRow || isUserMcpRow || isNewTeamAgentRow || isTopicRouteRow || dynamicHardBlocked;
    const result = { blocked: parent.blocked || ownBlock,
      hardBlocked: parent.hardBlocked || customEnvironment || deniedTags.has(el.tagName) ||
        (deniedIds.has(id) && !mixedIds.has(id)) ||
        ['data-cascade-id','data-project-name','data-project-label','data-ssh-host','data-ag-zh-protect'].some(a=>el.hasAttribute(a)) ||
        (el.hasAttribute('data-model-base') && id !== 'model-selector-effort-group-row') ||
        (el.hasAttribute('data-model-label') && id !== 'model-selector-item') ||
        (el.hasAttribute('contenteditable') && el.getAttribute('contenteditable') !== 'false') ||
        el.classList.contains('monaco-editor') || el.classList.contains('xterm') ||
        userNavBlocked || dynamicHardBlocked,
      allowed: parent.allowed || staticNoProject || uiIdSet.has(id) || roles.has(el.getAttribute('role')) ||
        el.classList.contains('settings-modal-container') || ['H1','H2','H3'].includes(el.tagName) ||
        (el.tagName === 'A' && (el.getAttribute('href') || '').startsWith('/customizations')) };
    scopeCache.set(el,result);
    return result;
  }
  function handle(node) {
    if (!node.isConnected) return;
    const el = node.nodeType === 3 ? node.parentElement : node;
    if (!el || el.nodeType !== 1) return;
    const classification = scope(el);
    const protectedNode = classification.blocked;
    if (node.nodeType === 3) {
      if ((protectedNode || !classification.allowed) && (classification.hardBlocked || !extraTextAllowed(node,el))) {
        const old = originals.get(node);
        if (old && node.nodeValue === old.translated) node.nodeValue = old.source;
        originals.delete(node);
        return;
      }
      // React can split a fixed sentence into adjacent text nodes. Translate the whole
      // known sentence while retaining every node and its original source for later updates.
      const siblings = Array.from(el.childNodes);
      if (siblings.length > 1 && siblings.every(n => n.nodeType === 3)) {
        const sources = siblings.map(n => {const old=originals.get(n);return old && n.nodeValue===old.translated ? old.source : n.nodeValue;});
        const source = sources.join('');
        const translated = translate(source, el);
        if (translated !== source) {
          siblings.forEach((n,i)=>{const output=i===0?translated:'';if(n.nodeValue!==output){originals.set(n,{source:sources[i],translated:output,compound:true});selfWrites.add(n);n.nodeValue=output;state.translated++;}});
          return;
        }
        // A dynamic slot can make a previously known sentence unknown. Restore the
        // original segments rather than leaving a stale translation around that slot.
        siblings.forEach((n,i)=>{if(originals.get(n)?.compound){n.nodeValue=sources[i];originals.delete(n);}});
        return;
      }
      const old = originals.get(node);
      const source = old && node.nodeValue === old.translated ? old.source : node.nodeValue;
      const translated = translate(source, el);
      if (node.nodeValue !== translated) {
        originals.set(node, { source, translated });
        selfWrites.add(node);
        node.nodeValue = translated;
        state.translated++;
      }
    } else {
      // Translate selected attributes without ever unblocking a model/project label.
      const parentScope = scope(el.parentElement);
      const editable = el.matches('input,textarea,[contenteditable]');
      if (!classification.hardBlocked || (editable && !parentScope.hardBlocked && el.getAttribute('contenteditable') !== 'true')) {
        for (const attr of attributes) {
          const source = el.getAttribute(attr);
          if (source === null) continue;
          const translated = chromeAttribute(el,attr,source);
          if (translated !== source) {el.setAttribute(attr,translated);state.translated++;}
        }
      }
      // Inputs' values are never touched. Only named chrome inputs get translated placeholders.
      const chromeInput = el.matches('input,textarea,[contenteditable]') &&
        !parentScope.hardBlocked &&
        (el.closest('.settings-modal-container, [data-testid="agent-input-box"], [data-testid="credential-modal"], [data-testid="feed-reply"]') ||
         el.matches('[data-testid="history-search-input"], [data-testid="project-selector-search"], [data-testid="project-selector-cloud-search"], [data-testid="project-selector-ssh-host-search"], [data-testid="project-selector-github-repos-search"], [data-testid="dictation-languages-search-input"], [data-testid="inline-card-freeform-input"], [data-testid="branch-search"], [data-testid="file-tree-filter-input"], [data-testid="settings-search-input"], [data-testid="agents-visibility-search"], [data-testid="agent-remote-session-search-input"], [data-testid="gemini-api-key-input"], [data-testid="voice-call-feedback-text"], [data-testid="topic-feed-composer-input"]'));
      if ((!protectedNode && classification.allowed) || chromeInput) {
        for (const attr of attributes) {
          const source = el.getAttribute(attr);
          if (source === null) continue;
          const translated = translate(source, el);
          if (source !== translated) { el.setAttribute(attr, translated); state.translated++; }
        }
      }
    }
  }
  function enqueue(node) {
    if (stopped || !node || !node.isConnected || pending.has(node)) return;
    pending.add(node);
    if (!scheduled) { scheduled = true; win.requestAnimationFrame(flush); }
  }
  function flush() {
    scheduled = false;
    if (stopped) return;
    const start = win.performance.now();
    scopeCache = new WeakMap();
    state.slices++;
    while ((jobs.length || pending.size) && win.performance.now() - start < 4) {
      if (!jobs.length) {
        const node = pending.values().next().value;
        pending.delete(node);
        // Detached nodes can be discarded without traversing their subtree.
        if (!node.isConnected) continue;
        jobs.push({ root: node, first: true, walker: doc.createTreeWalker(node, 1 | 4) });
      }
      const job = jobs[jobs.length - 1];
      const node = job.first ? (job.first = false, job.root) : job.walker.nextNode();
      if (!node) { jobs.pop(); continue; }
      try { handle(node); } catch { state.errors++; }
    }
    state.pending = pending.size + jobs.length;
    if (state.pending) { scheduled = true; win.requestAnimationFrame(flush); }
    else if (!ready && state.translated > 0) { ready = true; onReady({version: state.version, translated: state.translated}); }
  }
  const observer = new win.MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'characterData' && selfWrites.has(r.target)) {
        selfWrites.delete(r.target);
        if (r.target.nodeValue === originals.get(r.target)?.translated) continue;
      }
      if (r.type === 'childList') r.addedNodes.forEach(enqueue);
      else enqueue(r.target);
      if (r.type === 'attributes' && r.attributeName === 'aria-controls' && r.target.closest('[data-testid="voice-settings-mic"]'))
        enqueue(doc.getElementById(r.target.getAttribute('aria-controls')));
    }
  });
  function start() {
    if (stopped) return;
    observer.observe(doc.documentElement, { subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: [...attributes, 'class','role','contenteditable','data-testid','data-cascade-id','data-project-name','data-project-label','data-model-label','data-ssh-host','aria-controls'] });
    enqueue(doc.documentElement);
  }
  function stop() { stopped = true; observer.disconnect(); pending.clear(); jobs.length = 0; state.pending = 0; }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, {once:true}); else start();
  win.addEventListener('pagehide', stop, {once:true});
  return state;
}
