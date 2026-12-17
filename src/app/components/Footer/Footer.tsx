import { trackEvent } from '@app/analytics';

const TIP_URL = 'https://ko-fi.com/vaskort';
const REPO_URL = 'https://github.com/vaskort/metronomos';

/**
 * Plain anchors rather than antd's Typography.Link: that renders in the brand
 * blue, which is the opposite of recessive and would only have to be overridden.
 *
 * target="_blank" is not just convention here — it keeps the app alive when a
 * link is followed, which gives the analytics beacon time to send.
 */
interface FooterProps {
  /** Present only while the hotkey legend is hidden: the way back to it. */
  onShowShortcuts?: () => void;
}

export default function Footer({ onShowShortcuts }: FooterProps) {
  return (
    <footer className="app-footer">
      {onShowShortcuts && (
        <span className="app-footer__shortcuts">
          <button type="button" onClick={onShowShortcuts}>
            Shortcuts
          </button>
          <span aria-hidden="true">·</span>
        </span>
      )}
      <a
        href={TIP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('donate_click', { destination: 'ko_fi' })}
      >
        Buy me a coffee
      </a>
      <span aria-hidden="true">·</span>
      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('source_click')}
      >
        GitHub
      </a>
    </footer>
  );
}
