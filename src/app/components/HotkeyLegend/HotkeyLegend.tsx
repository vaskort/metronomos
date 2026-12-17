import { Fragment } from 'react';
import { HOTKEY_LEGEND } from '@utils/hotkeys';

/**
 * Hidden by CSS on touch devices (see .hotkey-legend), where there is no
 * keyboard to use it with.
 */
const HotkeyLegend = () => (
  <ul className="hotkey-legend" aria-label="Keyboard shortcuts">
    {HOTKEY_LEGEND.map(({ keys, label }) => (
      <li key={label}>
        {keys.map((key) => (
          <Fragment key={key}>
            <kbd>{key}</kbd>{' '}
          </Fragment>
        ))}
        <span>{label}</span>
      </li>
    ))}
  </ul>
);

export default HotkeyLegend;
