export const samples = {
  'json-formatter': { id: 'sample-json', text: '{"team":"Workshop","active":true,"tasks":["Review","Ship"]}', values: { indent: 2 } },
  'json-sort-keys': { id: 'sample-json', text: '{"team":"Workshop","active":true,"tasks":["Review","Ship"]}' },
  'csv-to-json': { id: 'sample-csv', text: 'item,quantity\nNotebook,2\nPencil,5' },
  'word-counter': { id: 'sample-text', text: 'Pick a tool, try an example, and save a copy of the result.' },
  'markdown-to-html': { id: 'sample-markdown', text: '# Workshop notes\n\n- Review the outline\n- Share the updated draft' },
  'url-cleaner': { id: 'sample-url', text: 'https://example.com/guide?view=compact&utm_source=example' },
};

export const recipes = {
  'clean-list': {
    title: 'Deduplicate and sort a list',
    steps: ['remove-duplicate-lines', 'sort-lines'],
    samples: ['Pear\nApple\nPear\nPlum', 'Pear\nApple\nPlum'],
  },
  'inspect-clean-link': {
    title: 'Clean and inspect a link',
    steps: ['url-cleaner', 'url-parser'],
    samples: [samples['url-cleaner'].text, 'https://example.com/guide?view=compact'],
  },
  'tidy-json': {
    title: 'Sort and minify JSON',
    steps: ['json-sort-keys', 'json-minifier'],
    samples: [samples['json-sort-keys'].text, '{"active":true,"tasks":["Review","Ship"],"team":"Workshop"}'],
  },
};
