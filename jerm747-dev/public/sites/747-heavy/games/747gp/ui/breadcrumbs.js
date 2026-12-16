// Reuse the setup state as players step backward; Title is the standalone resting page.
for(const link of document.querySelectorAll('.gp-breadcrumb a[data-page]')){
  if(window.GPLaunch)link.href=GPLaunch.link(link.dataset.page);
}
