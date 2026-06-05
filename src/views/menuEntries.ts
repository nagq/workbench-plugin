export type MenuEntry = {
  id: string;
  label: string;
  command: string;
  icon: string;
};

export const TOOLS_VIEW_ID = 'tools';
export const TOOL_ENTRIES: MenuEntry[] = [
  {
    id: 'proxy',
    label: 'HTTP 代理',
    command: 'workbench.openProxy',
    icon: 'globe',
  },
  {
    id: 'wework',
    label: '企微机器人',
    command: 'workbench.openWework',
    icon: 'comment',
  },
];

export const ID_TOOLS_VIEW_ID = 'idTools';
export const ID_MENU_ENTRIES: MenuEntry[] = [
  {
    id: 'memberIds',
    label: '家人身份证号生成',
    command: 'workbench.openMemberIds',
    icon: 'organization',
  },
  {
    id: 'ids',
    label: '身份证号生成',
    command: 'workbench.openIds',
    icon: 'person',
  },
];

export const MENU_VIEWS = [
  { viewId: TOOLS_VIEW_ID, entries: TOOL_ENTRIES },
  { viewId: ID_TOOLS_VIEW_ID, entries: ID_MENU_ENTRIES },
] as const;
