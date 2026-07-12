import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'
import { loadPrinterSettings } from './lib/printer'
import { startSyncLoop, refreshUnsyncedCount } from './lib/sync'

void loadPrinterSettings()
void refreshUnsyncedCount()
startSyncLoop()

createApp(App).use(router).mount('#app')
