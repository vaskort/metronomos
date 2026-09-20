import './App.css';
import { ConfigProvider } from 'antd';
import Metronome from './components/Metronome';
import Footer from './components/Footer/Footer';

export default function App() {
  return (
    // colorPrimary is antd's default blue (#1677ff) darkened one shade, to
    // 4.5:1 white-text contrast — the default fails WCAG AA at 4.1:1.
    <ConfigProvider theme={{ token: { colorPrimary: '#0958d9' } }}>
      <main className="app-shell">
        <h1 className="visually-hidden">Metronomos — Online Metronome</h1>
        <div className="app-panel">
          <Metronome />
          <Footer />
        </div>
      </main>
    </ConfigProvider>
  );
}
