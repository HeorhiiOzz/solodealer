'use strict';
(() => {
  const localePicker = document.getElementById('locale');
  const dictionary = window.OZZ_LOCALES || {};
  const languages = ['uk','en','pl','de','es'];
  const fallback = {};
  document.querySelectorAll('[data-i18n]').forEach(el=>fallback[el.dataset.i18n]=el.textContent);
  document.querySelectorAll('[data-i18n-aria]').forEach(el=>fallback[el.dataset.i18nAria]=el.getAttribute('aria-label'));
  Object.assign(fallback,{'form.heading':'OZZ Business OS consultation brief','form.notSent':'Brief prepared. Nothing has been sent.','form.copied':'Copied. Share the brief wherever you choose.','form.copyFailed':'Select and copy the brief manually.'});
  let language='en';
  const t = key => dictionary[language]?.[key] ?? dictionary.en?.[key] ?? fallback[key] ?? key;
  const form = document.getElementById('consult-form');
  const output = document.getElementById('form-output');
  const message = document.getElementById('form-message');
  const summary = document.getElementById('summary');
  const fields = ['industry','goal','tools'];
  function buildSummary() {
    return t('form.heading') + '\n\n' + fields.map(id => {const label=t('form.'+id); return label+(label.endsWith('?')?' ':': ')+document.getElementById(id).selectedOptions[0].textContent.trim();}).join('\n');
  }
  function applyLanguage(lang, persist = false) {
    if(!languages.includes(lang) || (lang!=='en' && !dictionary[lang])) return;
    language=lang;
    document.documentElement.lang=lang;
    localePicker.value=lang;
    document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
    document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
    localePicker.setAttribute('aria-label',t('language'));
    document.querySelectorAll('[data-locale]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.locale===lang)));
    if(dictionary[lang]?.['meta.title']) document.title=t('meta.title');
    if(dictionary[lang]?.['meta.description']) document.querySelector('meta[name=description]').content=t('meta.description');
    if(!output.hidden){summary.value=buildSummary();message.textContent=t('form.notSent');}
    if(persist)try{localStorage.setItem('ozz-marketing-locale-v2',lang);}catch{}
  }
  try{const saved=localStorage.getItem('ozz-marketing-locale-v2');applyLanguage(languages.includes(saved)?saved:'en');}catch{applyLanguage('en');}
  localePicker.addEventListener('change',()=>applyLanguage(localePicker.value,true));
  document.querySelectorAll('[data-locale]').forEach(btn=>btn.addEventListener('click',()=>applyLanguage(btn.dataset.locale,true)));
  const toggle = document.querySelector('.mobile-toggle');
  const nav = document.getElementById('site-navigation');
  function closeMenu(){toggle.setAttribute('aria-expanded','false');nav.classList.remove('open');}
  toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open)});
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
  fields.forEach(id=>document.getElementById(id).addEventListener('change',()=>{output.hidden=true;summary.value='';message.textContent=''}));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    summary.value=buildSummary();
    output.hidden=false;
    message.textContent=t('form.notSent');
    summary.focus({preventScroll:true});
  });
  document.getElementById('copy-summary').addEventListener('click',async()=>{
    try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(summary.value);message.textContent=t('form.copied');}catch{summary.focus();summary.select();message.textContent=t('form.copyFailed');}
  });
})();
