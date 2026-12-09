'use strict';
const dictionary = require('./ag-zh-dictionary.json');
function translate(label) {
  if (typeof label !== 'string') return label;
  if (Object.hasOwn(dictionary, label)) return dictionary[label];
  const agents = label.match(/^(\d+) agents? running$/);
  return agents ? `${agents[1]} 个智能体正在运行` : label;
}
function localizeMenu(menu) {
  for (const item of menu?.items || []) {
    // WSL children are user-owned distribution names, even when they match a UI word.
    const originalLabel=item.__agZhSourceLabel || item.label;
    const translated = translate(item.label);
    if (translated !== item.label) {
      item.__agZhSourceLabel = item.label;
      item.label = translated;
    }
    if (item.submenu && originalLabel !== 'Connect to WSL') localizeMenu(item.submenu);
  }
  return menu;
}
// Fixed id/label pairs observed in the supported frontends. Positional IDs and
// dynamic project/group/distribution names deliberately stay untouched.
const copyMenuLabels = ['Conversation Name', 'Conversation ID', 'Workspace Name', 'Worktree Name', 'Project Name'];
const splitMenuLabels = ['Split Right', 'Split Down', 'Replace with New', 'Remove from Split'];
const forkMenuLabels = ['Fork in Current Workspace', 'Fork in Current Folder', 'Fork in Shared Workspace', 'Fork in New Git Worktree', 'Fork in New Workspace'];
const contextLabels = {
  copy: ['Copy', 'Copy Project Name', 'Copy Workspace Name'], cut: 'Cut', paste: 'Paste', 'select-all': 'Select All',
  'copy-selection': 'Copy', 'copy-link': 'Copy Link', 'add-folder': 'Open Folder',
  'copy-message': 'Copy Message', 'undo-to-here': 'Undo to Here',
  'copy-agent-message': 'Copy', 'reply-agent-message': 'Reply',
  'feedback-good': 'Good Response', 'feedback-bad': 'Bad Response',
  'copy-session-message': ['Copy', 'Copy text'], 'copy-message-link': 'Copy message link',
  'quote-session-message': 'Quote in reply', 'reply-in-thread': ['Reply in Thread', 'Reply in thread'],
  'copy-thread-link': ['Copy Link', 'Copy thread link'], 'open-conversation': 'Open conversation',
  'group-new': 'New Group', 'group-remove': 'Remove from Group', 'move-to-group': 'Move to Group',
  'move-to-project': ['Move to Project', 'Move to Workspace'],
  'project-new': ['New Project...', 'New Workspace...'],
  'project-remove': ['Remove from Project', 'Remove from Workspace'],
  'move-up': 'Move Up', 'move-down': 'Move Down',
  rename: ['Rename', 'Rename Group'], split: 'Split', share: 'Share', stop: 'Stop',
  archive: ['Archive', 'Archive Project', 'Archive Workspace'],
  settings: ['Project Settings', 'Workspace Settings'],
  reveal: ['Reveal in Finder', 'Show in File Explorer', 'Show in File Manager'],
  'sort-label': 'Sort By', 'sort-last_updated': 'Last Updated', 'sort-last_user_prompt': 'Last Prompt',
  'sort-custom': ['Manual Order', 'Custom Order'],
  edit: 'Edit Shortcut', add: 'Add Shortcut', remove: 'Remove Shortcut', reset: 'Reset to Default',
  hide: ['Hide', 'Hide from Sidebar'],
  delete: ['Delete', 'Delete Permanently', 'Delete Group', 'Delete Project', 'Delete Workspace'],
  pin: ['Pin', 'Unpin', 'Pin This Conversation', 'Unpin This Conversation', 'Pin Project', 'Unpin Project', 'Pin Workspace', 'Unpin Workspace'],
  'pin-workspace': ['Pin Entire Project', 'Unpin Project', 'Pin Entire Workspace', 'Unpin Workspace'],
  'inbox-resolve': ['Return to Inbox', 'Resolve'],
  'inbox-snooze': 'Snooze', 'inbox-unsnooze': 'Wake now',
  'snooze-one_hour': 'In 1 hour', 'snooze-three_hours': 'In 3 hours',
  'snooze-tomorrow': 'Tomorrow', 'snooze-next_week': 'Next week',
  'mark-read': ['Mark Read', 'Mark Unread'],
  restore: 'Restore',
  fork: 'Fork',
  'view-debug': 'View Debug',
  telemetry: 'Telemetry',
  'copy-0': copyMenuLabels, 'copy-1': copyMenuLabels, 'copy-2': copyMenuLabels, 'copy-3': copyMenuLabels,
  'split-0': splitMenuLabels, 'split-1': splitMenuLabels, 'split-2': splitMenuLabels, 'split-3': splitMenuLabels,
  'fork-0': forkMenuLabels, 'fork-1': forkMenuLabels, 'fork-2': forkMenuLabels, 'fork-3': forkMenuLabels,
  'link-context-menu-open-in': 'Open In',
  'link-context-menu-open-settings': ['Settings', 'Link Settings'],
  'open-in-builtin-browser': ['Open in Built-in Browser', 'Built-in Browser', 'Built-in Browser (Default)'],
  'open-in-preview': ['Open in Side Panel', 'Side Panel', 'Side Panel (Default)'],
  'open-in-external-browser': 'Open in External Browser',
  'open-in-browser': ['Open in External Browser', 'External Browser', 'External Browser (Default)'],
  'open-in-new-tab': ['Open in New Tab', 'New Tab', 'New Tab (Default)'],
  'open-link-in-new-tab': 'Open Link in New Tab',
  'open-link-in-external-browser': 'Open Link in External Browser',
  'copy-link-address': 'Copy Link Address',
  'open-image-in-new-tab': 'Open Image in New Tab',
  'save-image': 'Save Image', 'save-video': 'Save Video',
  'copy-image': 'Copy Image', 'copy-image-address': 'Copy Image Address',
  'open-in-tab': 'Open in Tab',
  comment: 'Comment', quote: 'Quote',
  back: 'Back', forward: 'Forward', reload: 'Reload'
};
function translateContextItem(item) {
  const label = item.label ?? '';
  if (!Object.hasOwn(contextLabels, item.id)) return label;
  const expected = contextLabels[item.id];
  const matched = Array.isArray(expected) ? expected.includes(label) : expected === label;
  return matched ? translate(label) : label;
}
module.exports = {translate, localizeMenu,translateContextItem};
