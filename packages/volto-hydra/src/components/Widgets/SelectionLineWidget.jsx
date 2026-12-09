/**
 * SelectionLineWidget — Preferences › Selection line (Paper 1.5): the colour
 * of the line Inka draws round the block the editor picked, and of the rest
 * of what it draws over the site. Six swatches and a hex field.
 *
 * The choice is the editor's, per browser: it is kept and applied at once
 * (utils/selectionColour.js), not with the form's Save, so the editor sees
 * the line change while choosing. The form's value only mirrors it.
 */
import React, { useEffect, useState } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import FormFieldWrapper from '@plone/volto/components/manage/Widgets/FormFieldWrapper';
import {
  DEFAULT_SELECTION,
  normalizeHex,
  readSelectionColour,
  SELECTION_SWATCHES,
  setSelectionColour,
} from '../../utils/selectionColour';

const messages = defineMessages({
  Teal: { id: 'Teal', defaultMessage: 'Teal' },
  Blue: { id: 'Blue', defaultMessage: 'Blue' },
  Orange: { id: 'Orange', defaultMessage: 'Orange' },
  Magenta: { id: 'Magenta', defaultMessage: 'Magenta' },
  Black: { id: 'Black', defaultMessage: 'Black' },
  White: { id: 'White', defaultMessage: 'White' },
  hex: { id: 'Selection line colour', defaultMessage: 'Selection line colour' },
  invalid: {
    id: 'A colour like #2F7F73',
    defaultMessage: 'A colour like #2F7F73',
  },
});

const SelectionLineWidget = (props) => {
  const { id, onChange } = props;
  const intl = useIntl();
  const [colour, setColour] = useState(DEFAULT_SELECTION);
  const [typed, setTyped] = useState(DEFAULT_SELECTION);
  const [invalid, setInvalid] = useState(false);

  // The stored colour is the browser's: read it once mounted (not on the server).
  useEffect(() => {
    const stored = readSelectionColour() || DEFAULT_SELECTION;
    setColour(stored);
    setTyped(stored);
  }, []);

  const choose = (value) => {
    const kept = setSelectionColour(value);
    if (!kept) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setColour(kept);
    setTyped(kept);
    onChange?.(id, kept);
  };

  const onTyped = (event) => {
    const value = event.target.value;
    setTyped(value);
    // A whole colour applies as it is typed; anything else waits for Enter.
    if (/^#?[0-9a-f]{6}$/i.test(value.trim())) choose(value);
    else setInvalid(false);
  };

  const onKeyDown = (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    choose(typed);
  };

  const onBlur = () => {
    if (normalizeHex(typed) === colour) return;
    if (normalizeHex(typed)) choose(typed);
    else setInvalid(true);
  };

  return (
    <FormFieldWrapper {...props} columns={1} className="mineral-selection-line">
      <div className="mineral-swatches" role="radiogroup" aria-label={props.title}>
        {SELECTION_SWATCHES.map(({ name, hex }) => (
          <button
            key={hex}
            type="button"
            role="radio"
            aria-checked={colour === hex}
            aria-label={intl.formatMessage(messages[name])}
            title={intl.formatMessage(messages[name])}
            className={`mineral-swatch${colour === hex ? ' is-on' : ''}`}
            data-colour={hex}
            style={{ '--swatch': hex }}
            onClick={() => choose(hex)}
          />
        ))}
        <label className={`mineral-hex${invalid ? ' is-invalid' : ''}`}>
          <span className="mineral-hex-chip" style={{ '--swatch': colour }} />
          <input
            id={`${id}-hex`}
            type="text"
            inputMode="text"
            spellCheck={false}
            maxLength={7}
            value={typed}
            aria-label={intl.formatMessage(messages.hex)}
            aria-invalid={invalid}
            onChange={onTyped}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
          />
        </label>
      </div>
      {invalid && (
        <p className="mineral-hex-error" role="alert">
          {intl.formatMessage(messages.invalid)}
        </p>
      )}
    </FormFieldWrapper>
  );
};

export default SelectionLineWidget;
