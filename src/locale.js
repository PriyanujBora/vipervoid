const keys = ['workspace','allTools','favorites','recent','settings','categories','find','menu','closeMenu','agents','drop','choose','paste','quick','suggested','browse','offline','private','language','input','copy','back'];
const strings = {
  en: ['Workspace','All tools','Favorites','Recent','Settings','Categories','Find a tool','Open menu','Close menu','Agents & CLI','Drop your files here','Choose files','Paste text','Quick tools','Suggested tools','Browse all tools','Offline','On-device processing','Language','Input','Copy','Back']
};

export const languages = {en:'English',es:'Español',fr:'Français',de:'Deutsch',ja:'日本語',zh:'简体中文',hi:'हिन्दी',ar:'العربية'};
const actionKeys = ['run','working','result','download','shareFile','copyToolLink','copyExampleLink','loadExample','reuse','related','settingsTheme','light','dark','system','searchEmpty','filesRequired','textRequired','invalidOutput','readError','noMatch','remove','inputType','anyInput','files','pastedText','fieldsOnly','sort','defaultSort','az','za','recentFiles','offline','clearFiles','reopen','fileError','recipes','favorite','awaitFiles','movedEarlier','movedLater'];
const actionLabels = {
  en: 'Run tool|Working…|Result|Download|Share result file|Copy tool link|Copy example link|Load example|Use in another tool|Related tools|Theme|Light|Dark|Match device|No tools found. Try a different name or format.|Choose a file in a supported format first.|Enter some text first.|The tool did not produce an output.|Could not read the selected files. Choose the files again.|No tools match this input.|Remove|Input type|Any input|Files|Pasted text|Fields only|Sort tools|Default order|Name A–Z|Name Z–A|Recent files|Offline|Clear recent files|Reopen|This input could not be processed.|Recipes|Favorite tool|No readable files or text found|Move earlier|Move later'.split('|')
};
const feedbackKeys = ['filesAdded','toolLinkCopied','exampleLinkCopied','recipeLinkCopied','resultCopied','workspaceCleared','recentCleared'];
const feedback = {
  en: ['Files added','Tool link copied','Example link copied','Recipe link copied','Result copied','Workspace cleared','Recent tools cleared']
};
export const navigationText = (locale, key) => strings[locale]?.[keys.indexOf(key)] ?? actionLabels[locale]?.[actionKeys.indexOf(key)] ?? feedback[locale]?.[feedbackKeys.indexOf(key)] ?? strings.en[keys.indexOf(key)] ?? actionLabels.en[actionKeys.indexOf(key)] ?? feedback.en[feedbackKeys.indexOf(key)] ?? key;
export const toolTitle = (locale, tool) => catalogTitles[locale]?.[tool.id] ?? tool.title;

const categoryNames = ['PDF','Images','Media','Text','Data','Developer','Files','Utilities','Business','Social','Design','Security'];
const labels = {};
export const categoryText = (locale, category) => labels[locale]?.[categoryNames.indexOf(category)] ?? category;
let catalogTitles = {};
let labelsLoading;

export function loadToolTitles(locale) {
  if (locale === 'en' || catalogTitles[locale]) return Promise.resolve();
  labelsLoading ??= Promise.all([
    import('../docs/catalog-translations.json'),
    import('./locale-translations.js')
  ]).then(([{ default: titles }, mod]) => {
    catalogTitles = titles;
    Object.assign(strings, mod.translatedStrings);
    for (const [loc, str] of Object.entries(mod.translatedActions)) {
      actionLabels[loc] = str.split('|');
    }
    Object.assign(feedback, mod.translatedFeedback);
    Object.assign(labels, mod.translatedCategories);
    Object.assign(fieldLabels, mod.translatedFields);
  }).finally(() => { labelsLoading = undefined; });
  return labelsLoading;
}

const fields = ['Width','Height','Format','Output format','Quality','Mode','Method','Page number','Password','Text','Name','Color','Size','Indent spaces'];
const fieldLabels = {};
export const fieldText = (locale, label) => fieldLabels[locale]?.[fields.indexOf(label)] ?? label;
