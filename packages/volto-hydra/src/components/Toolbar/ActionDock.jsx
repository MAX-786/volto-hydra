/**
 * The action dock: the dark pill at the bottom of the editing screen
 * (Paper, "03 · Shell › Action dock").
 *
 *   ● Draft · Unsaved changes  |  ↶ ↷  |  Cancel  Save
 *
 * It holds nothing new. Save and Cancel are Volto's own (Edit.jsx passes them
 * to the Toolbar as `inner`, in .toolbar-actions); the dock is that same
 * .toolbar-actions, drawn at the bottom by shell.css. This component stands in
 * for Volto's UndoToolbar, doing exactly what it does (the same undo manager,
 * the same buttons, classes and labels, the same hotkeys), but plugs its
 * buttons into the dock rather than the rail, and says beside them the page's
 * workflow state and whether there is anything to save.
 */
import React from 'react';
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
  unsaved: { id: 'Unsaved changes', defaultMessage: 'Unsaved changes' },
  noChanges: { id: 'No changes yet', defaultMessage: 'No changes yet' },
  newPage: { id: 'New page', defaultMessage: 'New page' },
});

/** "pending_review" → "Pending review": the state's id, said in words. */
export const stateLabel = (reviewState) =>
  reviewState
    ? reviewState.charAt(0).toUpperCase() +
      reviewState.slice(1).replace(/[_-]+/g, ' ')
    : '';

const ActionDock = ({ state, onUndoRedo, maxUndoLevels }) => {
  const intl = useIntl();
  const undoLevels = maxUndoLevels ?? config.settings.maxUndoLevels;
  const { doUndo, doRedo, canUndo, canRedo } = useUndoManager(
    state,
    onUndoRedo,
    { maxUndoLevels: undoLevels },
  );
  const reviewState = useSelector((s) => s.content?.data?.review_state);
  const label = stateLabel(reviewState) || intl.formatMessage(messages.newPage);

  return (
    <>
      <Plug
        pluggable="main.toolbar.top"
        id="mineral-dock-status"
        dependencies={[reviewState, canUndo, label]}
      >
        <div className="mineral-dock-status" role="status" aria-live="polite">
          <span
            className="mineral-dock-dot"
            data-state={reviewState || 'none'}
            aria-hidden="true"
          />
          <span className="mineral-dock-state">{label}</span>
          <span className="mineral-dock-changes">
            {intl.formatMessage(
              canUndo ? messages.unsaved : messages.noChanges,
            )}
          </span>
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
