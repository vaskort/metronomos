import { createRoot } from 'react-dom/client';
import App from './App';
import { initAnalytics, trackEvent } from './analytics';
import { hasSavedSettings } from './utils/settings';

initAnalytics();
// Checked before the first render, which writes the settings back: a visitor
// who already has some has been here before, in this browser.
if (hasSavedSettings()) trackEvent('settings_restored');

const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);
root.render(<App />);
