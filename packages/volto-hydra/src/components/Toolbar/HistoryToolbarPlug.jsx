import React from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { defineMessages, useIntl } from 'react-intl';
import { Plug } from '@plone/volto/components/manage/Pluggable';
import Icon from '@plone/volto/components/theme/Icon/Icon';
import { flattenToAppURL } from '@plone/volto/helpers/Url/Url';
import historySVG from '../../theme/mineral/icons/history.svg';

const messages = defineMessages({
  history: { id: 'History', defaultMessage: 'History' },
});

/**
 * History on the rail (Paper "03 · Shell › Rail": Edit, Contents, Add,
 * History, More). Volto already has the page, /history, and offers it in the
 * More menu; this is a second way to the same page, shown where Volto shows
 * the page's other tools: in view mode, and only to someone the content's
 * own actions give "history" (the same test the More menu makes).
 */
const HistoryToolbarPlug = () => {
  const intl = useIntl();
  const { pathname } = useLocation();
  const objectActions = useSelector((state) => state.actions?.actions?.object);
  const contentId = useSelector((state) => state.content?.data?.['@id']);
  const canSeeHistory = (objectActions || []).some((a) => a.id === 'history');
  const editing = /\/(edit|add)(\/|$)/.test(pathname);

  if (!canSeeHistory || !contentId || editing) return null;
  const base = flattenToAppURL(contentId).replace(/\/$/, '');

  return (
    <Plug
      pluggable="main.toolbar.top"
      id="mineral-history"
      dependencies={[base]}
    >
      <Link
        to={`${base}/history`}
        className="mineral-history"
        aria-label={intl.formatMessage(messages.history)}
        title={intl.formatMessage(messages.history)}
      >
        <Icon name={historySVG} size="30px" />
      </Link>
    </Plug>
  );
};

export default HistoryToolbarPlug;
