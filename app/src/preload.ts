import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('sitelead', {
  read: () => ipcRenderer.invoke('sitelead:read'),
  exportMockup: () => ipcRenderer.invoke('sitelead:exportMockup'),
  discover: (input: unknown) => ipcRenderer.invoke('sitelead:discover', input),
  registerGoogleLeads: (ids: string[]) => ipcRenderer.invoke('sitelead:registerGoogleLeads', ids),
  openGoogleAttribution: (uri: string) => ipcRenderer.invoke('sitelead:openGoogleAttribution', uri),
  googleLeadDetails: (id: string) => ipcRenderer.invoke('sitelead:googleLeadDetails', id),
  googlePhoto: (id: string) => ipcRenderer.invoke('sitelead:googlePhoto', id),
  googleStatus: () => ipcRenderer.invoke('sitelead:googleStatus'),
  googleSave: (key: string) => ipcRenderer.invoke('sitelead:googleSave', key),
  createLead: (input: unknown) => ipcRenderer.invoke('sitelead:createLead', input),
  updateLead: (id: string, input: unknown) => ipcRenderer.invoke('sitelead:updateLead', id, input),
  preview: (id: string) => ipcRenderer.invoke('sitelead:preview', id),
  proposal: (id: string, plan: string) => ipcRenderer.invoke('sitelead:proposal', id, plan),
});
