import { loadSettings } from '@/lib/aidos/settings';
import { loadAidosConfig } from '@/lib/aidos/aidos-config';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';
import { SettingsForm, type SettingsFormLabels } from '@/components/aidos/settings-form';

export const dynamic = 'force-dynamic';

export default function SettingsPage() {
  const settings = loadSettings();
  const config = loadAidosConfig();
  const locale = getLocale();
  const t = getTranslator(locale);

  // Pre-resolve every client-visible string so the client component doesn't
  // need a Translator closure (which can't cross the Server/Client boundary).
  const labels: SettingsFormLabels = {
    checkCatalog: {
      subtitle: t('checkCatalog.subtitle'),
      searchPlaceholder: t('checkCatalog.searchPlaceholder'),
      severity: t('checkCatalog.severity'),
      category: t('checkCatalog.category'),
      countTemplate: t('checkCatalog.count', { shown: '{shown}', total: '{total}' }),
      noResults: t('checkCatalog.noResults'),
      muteAll: t('checkCatalog.muteAll'),
      unmuteAll: t('checkCatalog.unmuteAll'),
    },
    checkCatalogStatusActive: t('settingsForm.checkCatalogActive'),
    checkCatalogStatusMutedTemplate: t('settingsForm.checkCatalogMutedTemplate', { n: '{n}' }),
    resetTitle: t('reset.title'),
    resetDescription: t('reset.description'),
    resetButton: t('reset.button'),
    resetConfirm: t('reset.confirm'),
    resetSuccess: t('reset.success'),
    exportButton: t('export.button'),
    importButton: t('export.import'),
    importSuccess: t('export.importSuccess'),
    importInvalid: t('export.importInvalid'),
    fileSizeLimits: {
      subtitle: t('fileSizeLimits.subtitle'),
      emptyState: t('fileSizeLimits.empty'),
      saveButton: t('fileSizeLimits.save'),
      saving: t('fileSizeLimits.saving'),
      savedAt: t('fileSizeLimits.savedAt'),
      resetChanges: t('fileSizeLimits.reset'),
      saveError: t('fileSizeLimits.error'),
    },

    auto: t('settingsForm.auto'),
    manual: t('settingsForm.manual'),
    unsaved: t('settingsForm.unsaved'),
    savedAt: t('settingsForm.savedAt'),
    saveButton: t('settingsForm.save'),
    savingLabel: t('settingsForm.saving'),
    discardButton: t('settingsForm.discard'),
    statusUnsaved: t('settingsForm.statusUnsaved'),
    statusSavedTemplate: t('settingsForm.statusSaved', { time: '{time}' }),
    statusIdle: t('settingsForm.statusIdle'),
    errorTemplate: t('settingsForm.error', { msg: '{msg}' }),

    frameGit: t('settingsForm.frame.git'),
    frameHooks: t('settingsForm.frame.hooks'),
    frameGate: t('settingsForm.frame.gate'),
    frameRouter: t('settingsForm.frame.router'),
    frameMemory: t('settingsForm.frame.memory'),
    frameCheckCatalog: t('settingsForm.frame.checkCatalog'),
    frameFileSizeLimits: t('settingsForm.frame.fileSizeLimits'),
    frameReset: t('settingsForm.frame.reset'),

    toggles: {
      git: {
        autoCommitOnPass: {
          comment: t('settingsForm.git.autoCommitOnPass.comment'),
          manual: t('settingsForm.git.autoCommitOnPass.manual'),
        },
        autoPush: {
          comment: t('settingsForm.git.autoPush.comment'),
          manual: t('settingsForm.git.autoPush.manual'),
        },
        conventionalCommitsStrict: {
          comment: t('settingsForm.git.conventionalCommitsStrict.comment'),
          manual: t('settingsForm.git.conventionalCommitsStrict.manual'),
        },
        requireHooks: {
          comment: t('settingsForm.git.requireHooks.comment'),
          manual: t('settingsForm.git.requireHooks.manual'),
        },
      },
      hooks: {
        sessionStart: {
          comment: t('settingsForm.hooks.sessionStart.comment'),
          manual: t('settingsForm.hooks.sessionStart.manual'),
        },
        userPromptSubmit: {
          comment: t('settingsForm.hooks.userPromptSubmit.comment'),
          manual: t('settingsForm.hooks.userPromptSubmit.manual'),
        },
        postToolUse: {
          comment: t('settingsForm.hooks.postToolUse.comment'),
          manual: t('settingsForm.hooks.postToolUse.manual'),
        },
      },
      gate: {
        mode: { comment: t('settingsForm.gate.mode.comment') },
        severityThreshold: { comment: t('settingsForm.gate.severityThreshold.comment') },
      },
      router: {
        silentMode: {
          comment: t('settingsForm.router.silentMode.comment'),
          manual: t('settingsForm.router.silentMode.manual'),
        },
      },
      memory: {
        autoSaveDecisions: {
          comment: t('settingsForm.memory.autoSaveDecisions.comment'),
          manual: t('settingsForm.memory.autoSaveDecisions.manual'),
        },
      },
    },
  };

  return (
    <SettingsForm
      initial={settings}
      initialFileSizeLimits={config.fileSizeLimits}
      labels={labels}
    />
  );
}
