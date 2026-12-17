import './App.css';
import { useCallback, useEffect, useState } from 'react';
import { ConfigProvider } from 'antd';
import Metronome from './components/Metronome';
import Footer from './components/Footer/Footer';
import HotkeyLegend from './components/HotkeyLegend/HotkeyLegend';
import { loadSettings, saveSettings } from './utils/settings';

export default function App() {
  const [legendHidden, setLegendHidden] = useState(
    () => loadSettings().legendHidden
  );

  useEffect(() => {
    saveSettings({ legendHidden });
  }, [legendHidden]);

  const toggleLegend = useCallback(
    () => setLegendHidden((hidden) => !hidden),
    []
  );

  return (
    // colorPrimary is antd's default blue (#1677ff) darkened one shade, to
    // 4.5:1 white-text contrast — the default fails WCAG AA at 4.1:1.
    <ConfigProvider theme={{ token: { colorPrimary: '#0958d9' } }}>
      <main className="app-shell">
        <h1 className="visually-hidden">Metronomos — Online Metronome</h1>
        <div className="app-panel">
          <div className="app-card">
            <Metronome onToggleLegend={toggleLegend} />
          </div>
          {!legendHidden && <HotkeyLegend />}
          <Footer onShowShortcuts={legendHidden ? toggleLegend : undefined} />
        </div>
      </main>
    </ConfigProvider>
  );
}
