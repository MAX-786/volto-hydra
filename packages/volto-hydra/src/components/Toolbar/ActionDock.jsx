/**
 * The edit tools of the rail (Paper 3.8, "One toolbar"): while a page is
 * edited the rail holds, top to bottom, Save, Cancel, Undo, Redo and the
 * page's workflow state, and nothing floats over the bottom of the page.
 *
 * It holds nothing new. Save and Cancel are Volto's own (Edit.jsx passes them
 * to the Toolbar as `inner`, in .toolbar-actions); shell.css stacks them in
 * the rail. This component stands in for Volto's UndoToolbar, doing exactly
 * what it does (the same undo manager, the same buttons, classes and labels,
 * the same hotkeys), and plugs beside them the page's workflow state and how
 * many changes are not saved yet: the number on Save's corner is the number
 * of steps Undo can take back to the page as it was loaded.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { Plug } from '@plone/volto/components/manage/Pluggable';
import Icon from '@plone/volto/components/theme/Icon/Icon';
import { Button } from 'semantic-ui-react';
import useUndoManager from '@plone/volto/helpers/UndoManager/useUndoManager';
import config from '@plone/volto/registry';

import undoSVG from '@plone/volto/icons/undo.svg';
import redoSVG from '@plone/volto/icons/redo.svg';

const messages = defineMessages({
  undo: { id: 'Undo', defaultMessage: 'Undo' },
  redo: { id: 'Redo', defaultMessage: 'Redo' },
  unsavedCount: {
    id: '{count, plural, one {# unsaved change} other {# unsaved changes}}',
    defaultMessage:
      '{count, plural, one {# unsaved change} other {# unsaved changes}}',
  },
  noChanges: { id: 'No changes yet', defaultMessage: 'No changes yet' },
  newPage: { id: 'New page', defaultMessage: 'New page' },
});

/** "pending_review" → "Pending review": the state's id, said in words. */
export const stateLabel = (reviewState) =>
  reviewState
    ? reviewState.charAt(0).toUpperCase() +
      reviewState.slice(1).replace(/[_-]+/g, ' ')
    : '';

/**
 * Whether `next` only sets what `prev` had not set yet: every value of
 * `prev` is still there, unchanged, and anything else is new.
 */
const onlyFills = (prev, next) => {
  if (prev === undefined || prev === null) return true;
  if (
    typeof prev === 'object' &&
    typeof next === 'object' &&
    next !== null &&
    !Array.isArray(prev) &&
    !Array.isArray(next)
  ) {
    return Object.keys(prev).every(
      (key) => key in next && onlyFills(prev[key], next[key]),
    );
  }
  return JSON.stringify(prev) === JSON.stringify(next);
};

const ActionDock = ({ state, onUndoRedo, maxUndoLevels }) => {
  const intl = useIntl();
  const undoLevels = maxUndoLevels ?? config.settings.maxUndoLevels;

  // How many changes are not saved: one more for each change of the page's
  // content, one fewer for each undo, one more for each redo. The undo
  // manager keeps the same history; it only does not say how long it is.
  const step = useRef(0);
  const countUndoRedo = useCallback(
    (change) => {
      step.current = change?.type === 'undo' ? -1 : 1;
      onUndoRedo(change);
    },
    [onUndoRedo],
  );
  const { doUndo, doRedo, canUndo, canRedo } = useUndoManager(
    state,
    countUndoRedo,
    { maxUndoLevels: undoLevels },
  );
  const formData = state?.formData;
  const seen = useRef();
  const [changes, setChanges] = useState(0);

  // A page that opens fills in its blocks' defaults (an image's size and
  // alignment, say) by itself, which the undo manager keeps as a step too.
  // Those are not the editor's changes: until the editor first clicks or
  // types here, a change that only fills in what was not set yet moves
  // the starting point instead of counting. (Edits in the page's frame
  // change what is there, so they count from the first.)
  const touched = useRef(false);
  useEffect(() => {
    const touch = () => {
      touched.current = true;
    };
    document.addEventListener('pointerdown', touch, true);
    document.addEventListener('keydown', touch, true);
    return () => {
      document.removeEventListener('pointerdown', touch, true);
      document.removeEventListener('keydown', touch, true);
    };
  }, []);

  useEffect(() => {
    // The manager saves a snapshot only when the content differs from the
    // last one; the count follows the same rule.
    const now = JSON.stringify(formData ?? null);
    const delta = step.current;
    step.current = 0;
    const before = seen.current;
    seen.current = now;
    if (before === undefined || now === before) return;
    if (!delta && !touched.current && onlyFills(JSON.parse(before), formData))
      return;
    setChanges((n) => Math.max(0, n + (delta || 1)));
  }, [formData]);
  const unsaved = canUndo ? changes : 0;
  const reviewState = useSelector((s) => s.content?.data?.review_state);
  const label = stateLabel(reviewState) || intl.formatMessage(messages.newPage);

  return (
    <>
      <Plug
        pluggable="main.toolbar.top"
        id="mineral-dock-status"
        dependencies={[reviewState, unsaved, label]}
      >
        <div
          className="mineral-dock-status"
          role="status"
          aria-live="polite"
          title={label}
        >
          <span
            className="mineral-dock-dot"
            data-state={reviewState || 'none'}
            aria-hidden="true"
          />
          <span className="mineral-dock-state">{label}</span>
          <span className="mineral-dock-changes">
            {unsaved
              ? intl.formatMessage(messages.unsavedCount, { count: unsaved })
              : intl.formatMessage(messages.noChanges)}
          </span>
          {unsaved > 0 && (
            <span className="mineral-dock-count" aria-hidden="true">
              {unsaved > 99 ? '99+' : unsaved}
            </span>
          )}
        </div>
      </Plug>
      <Plug
        pluggable="main.toolbar.top"
        id="undo-btn"
        dependencies={[canUndo, canRedo]}
      >
        <Button
          type="button"
          className="undo"
          onClick={() => doUndo()}
          aria-label={intl.formatMessage(messages.undo)}
          disabled={!canUndo}
        >
          <Icon
            name={undoSVG}
            className="circled"
            size="30px"
            title={intl.formatMessage(messages.undo)}
          />
        </Button>
      </Plug>
      <Plug
        pluggable="main.toolbar.top"
        id="redo-btn"
        dependencies={[canUndo, canRedo]}
      >
        <Button
          type="button"
          className="redo"
          onClick={() => doRedo()}
          aria-label={intl.formatMessage(messages.redo)}
          disabled={!canRedo}
        >
          <Icon
            name={redoSVG}
            className="circled"
            size="30px"
            title={intl.formatMessage(messages.redo)}
          />
        </Button>
      </Plug>
    </>
  );
};

export default ActionDock;
