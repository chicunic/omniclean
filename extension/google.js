if (!document.getElementById('omniclean-suggestions')) {
  const style = document.createElement('style');
  style.id = 'omniclean-suggestions';
  style.textContent = `
    form:is([role="search"], [action$="/search"]):has(:is(input, textarea)[name="q"])
    :is([role="listbox"], .UUbT9, .aajZCb, .G43f7e, .sbsb_a) {
      display: none !important;
    }
  `;
  document.head.append(style);
}
