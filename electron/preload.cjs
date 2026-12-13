const { contextBridge } = require('electron');

// Minimal, secure preload bridge keeping contextIsolation: true and nodeIntegration: false.
contextBridge.exposeInMainWorld('strudelMentorDesktop', {
  isDesktop: true,
  platform: process.platform,
});
