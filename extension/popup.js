const $ = (id) => document.getElementById(id);
const DEFAULTS = { demo: true, apiKey: '', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1', pass: '' };

function paint(stored) {
  $('demo').checked = stored.demo !== false;
  $('pass').value = stored.pass || '';
  $('apiKey').value = stored.apiKey || '';
  $('model').value = stored.model || DEFAULTS.model;
  $('baseUrl').value = stored.baseUrl || DEFAULTS.baseUrl;
  $('live').hidden = $('demo').checked;
  $('status').textContent = $('demo').checked ? 'Demo mode · works everywhere' : stored.apiKey ? 'Live mode · your own key' : stored.pass ? 'Live mode · judge pass' : 'Live mode · add a pass or key';
}

chrome.storage.local.get(DEFAULTS).then(paint);
$('demo').addEventListener('change', () => {
  chrome.storage.local.set({ demo: $('demo').checked }).then(() => chrome.storage.local.get(DEFAULTS).then(paint));
});
$('save').addEventListener('click', () => {
  chrome.storage.local.set({
    demo: $('demo').checked,
    pass: $('pass').value.trim(),
    apiKey: $('apiKey').value.trim(),
    model: $('model').value.trim() || DEFAULTS.model,
    baseUrl: $('baseUrl').value.trim() || DEFAULTS.baseUrl
  }).then(() => chrome.storage.local.get(DEFAULTS).then(paint)).then(() => {
    $('saved').hidden = false;
    setTimeout(() => { $('saved').hidden = true; }, 2600);
  });
});