(() => {
  'use strict';

  // Configure the real product checkout URL here when it is available.
  // Only HTTPS checkout destinations are accepted.
  const checkoutUrl = '';
  const checkoutDialog = document.querySelector('.checkout-dialog');

  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll('[data-checkout]').forEach((button) => {
    button.addEventListener('click', () => {
      if (checkoutUrl) {
        try {
          const destination = new URL(checkoutUrl);
          if (destination.protocol === 'https:') {
            window.location.assign(destination.href);
            return;
          }
        } catch {
          // Keep the unavailable state for missing or invalid checkout settings.
        }
      }
      checkoutDialog.showModal();
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => checkoutDialog.close());
  });

  checkoutDialog.addEventListener('click', (event) => {
    if (event.target !== checkoutDialog) return;
    const bounds = checkoutDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      checkoutDialog.close();
    }
  });
})();
