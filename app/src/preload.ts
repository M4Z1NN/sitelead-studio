import { contextBridge, ipcRenderer } from 'electron';
import type { DeletableItem } from './domain';
contextBridge.exposeInMainWorld('sitelead', {
  read: () => ipcRenderer.invoke('sitelead:read'),
  exportMockup: () => ipcRenderer.invoke('sitelead:exportMockup'),
  discover: (input: unknown) => ipcRenderer.invoke('sitelead:discover', input),
  lastSearch: () => ipcRenderer.invoke('sitelead:lastSearch'),
  registerGoogleLeads: (ids: string[]) => ipcRenderer.invoke('sitelead:registerGoogleLeads', ids),
  openGoogleAttribution: (uri: string) => ipcRenderer.invoke('sitelead:openGoogleAttribution', uri),
  googleLeadDetails: (id: string) => ipcRenderer.invoke('sitelead:googleLeadDetails', id),
  googlePhoto: (id: string) => ipcRenderer.invoke('sitelead:googlePhoto', id),
  scraperStatus: () => ipcRenderer.invoke('sitelead:scraperStatus'),
  createLead: (input: unknown) => ipcRenderer.invoke('sitelead:createLead', input),
  updateLead: (id: string, input: unknown) => ipcRenderer.invoke('sitelead:updateLead', id, input),
  deleteItem: (table: DeletableItem, id: string) => ipcRenderer.invoke('sitelead:deleteItem', table, id),
  preview: (id: string) => ipcRenderer.invoke('sitelead:preview', id),
  proposal: (id: string, plan: string) => ipcRenderer.invoke('sitelead:proposal', id, plan),
});
