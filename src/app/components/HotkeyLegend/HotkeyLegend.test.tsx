import { render, screen, within } from '@testing-library/react';
import HotkeyLegend from './HotkeyLegend';
import { HOTKEY_LEGEND } from '@utils/hotkeys';

describe('HotkeyLegend', () => {
  it('lists every shortcut with its keys', () => {
    render(<HotkeyLegend />);
    const items = within(
      screen.getByRole('list', { name: 'Keyboard shortcuts' })
    ).getAllByRole('listitem');

    expect(items).toHaveLength(HOTKEY_LEGEND.length);
    HOTKEY_LEGEND.forEach(({ keys, label }, index) => {
      expect(items[index]).toHaveTextContent(label);
      expect(
        Array.from(
          items[index].querySelectorAll('kbd'),
          (kbd) => kbd.textContent
        )
      ).toEqual(keys);
    });
  });
});
