export interface KeyBindings {
  up: string;
  left: string;
  down: string;
  right: string;
  a: string;
  b: string;
  start: string;
  select: string;
  menu: string;
  back: string;
  lBumper?: string;
  rBumper?: string;
}

export interface BuildArtifact {
  filename: string;
  path: string;
  size: string;
  sha256: string;
  content: string | Uint8Array;
}

export interface FileItem {
  path: string;
  name: string;
  type: 'file' | 'directory';
  children?: FileItem[];
  language?: string;
}

export interface RomInfo {
  name: string;
  filename: string;
  size: number;
  data: Uint8Array;
  type: 'homebrew' | 'user';
  description?: string;
}
