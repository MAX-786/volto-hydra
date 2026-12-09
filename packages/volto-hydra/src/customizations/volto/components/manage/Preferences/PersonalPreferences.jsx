/**
 * Volto's Personal Preferences, with Inka's Selection line under the language
 * (Paper 1.5): the colour of the line drawn round the block the editor picked.
 * That one is kept per browser and applied as it is chosen
 * (SelectionLineWidget); Save keeps the language as before.
 */
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import map from 'lodash/map';
import keys from 'lodash/keys';
import { defineMessages, useIntl } from 'react-intl';
import { toast } from 'react-toastify';
import { compose } from 'redux';
import { withCookies } from 'react-cookie';

import Toast from '@plone/volto/components/manage/Toast/Toast';
import { Form } from '@plone/volto/components/manage/Form';
import languages from '@plone/volto/constants/Languages.cjs';
import { changeLanguage } from '@plone/volto/actions/language/language';
import { toGettextLang } from '@plone/volto/helpers/Utils/Utils';
import config from '@plone/volto/registry';

const messages = defineMessages({
  personalPreferences: {
    id: 'Personal Preferences',
    defaultMessage: 'Personal Preferences',
  },
  default: {
    id: 'Default',
    defaultMessage: 'Default',
  },
  language: {
    id: 'Language',
    defaultMessage: 'Language',
  },
  languageDescription: {
    id: 'Your preferred language',
    defaultMessage: 'Your preferred language',
  },
  saved: {
    id: 'Changes saved',
    defaultMessage: 'Changes saved',
  },
  back: {
    id: 'Back',
    defaultMessage: 'Back',
  },
  success: {
    id: 'Success',
    defaultMessage: 'Success',
  },
  selectionLine: {
    id: 'Selection line',
    defaultMessage: 'Selection line',
  },
  selectionLineDescription: {
    id: "The line Inka draws round the block you picked. Pick one that stands out on your site's colours. Only the line is drawn, the block's own colours stay as they are.",
    defaultMessage:
      "The line Inka draws round the block you picked. Pick one that stands out on your site's colours. Only the line is drawn, the block's own colours stay as they are.",
  },
});

const PersonalPreferences = (props) => {
  const intl = useIntl();
  const dispatch = useDispatch();
  const { closeMenu } = props;
  const onSubmit = (data) => {
    let language = data.language || 'en';
    if (config.settings.supportedLanguages.includes(language)) {
      const langFileName = toGettextLang(language);
      import(/* @vite-ignore */ '@root/../locales/' + langFileName + '.json')
        .then((locale) => {
          dispatch(changeLanguage(language, locale.default));
        })
        .catch(() => {
          // If locale file doesn't exist, still switch language with empty locale
          dispatch(changeLanguage(language, {}));
        });
    }
    toast.success(<Toast success title={intl.formatMessage(messages.saved)} />);
    closeMenu();
  };

  const onCancel = () => {
    closeMenu();
  };
  const { cookies } = props;
  return (
    <Form
      formData={{ language: cookies.get('I18N_LANGUAGE') || '' }}
      schema={{
        fieldsets: [
          {
            id: 'default',
            title: intl.formatMessage(messages.default),
            fields: ['language', 'selection_line'],
          },
        ],
        properties: {
          language: {
            description: intl.formatMessage(messages.languageDescription),
            title: intl.formatMessage(messages.language),
            type: 'string',
            choices: map(keys(languages), (lang) => [lang, languages[lang]]),
          },
          selection_line: {
            title: intl.formatMessage(messages.selectionLine),
            description: intl.formatMessage(messages.selectionLineDescription),
            widget: 'selectionLine',
          },
        },
        required: [],
      }}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
};

PersonalPreferences.propTypes = {
  closeMenu: PropTypes.func.isRequired,
};
export default compose(withCookies)(PersonalPreferences);
