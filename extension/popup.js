const $ = (id) => document.getElementById(id);
const DEFAULTS = { demo: true, apiKey: '', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1' };

function paint(stored) {
  $('demo').checked = stored.demo !== false;
  $('apiKey').value = stored.apiKey || '';
  $('model').value = stored.model || DEFAULTS.model;
  $('baseUrl').value = stored.baseUrl || DEFAULTS.baseUrl;
  $('live').hidden = $('demo').checked;
  $('status').textContent = $('demo').checked ? 'Demo mode · works everywhere' : 'Live mode · your own key';
}

chrome.storage.local.get(DEFAULTS).then(paint);
$('demo').addEventListener('change', () => {
  chrome.storage.local.set({ demo: $('demo').checked }).then(() => chrome.storage.local.get(DEFAULTS).then(paint));
});
$('save').addEventListener('click', () => {
  chrome.storage.local.set({
    demo: $('demo').checked,
    apiKey: $('apiKey').value.trim(),
    model: $('model').value.trim() || DEFAULTS.model,
    baseUrl: $('baseUrl').value.trim() || DEFAULTS.baseUrl
  }).then(() => {
    $('saved').hidden = false;
    setTimeout(() => { $('saved').hidden = true; }, 2600);
  });
});