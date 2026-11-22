/**
 * spacing-tips.js — tiny utility that logs helpful reminders to the console.
 *
 * This keeps style rules out of JS files and reminds the team of conventions.
 * In a real project you'd remove this file; it's here for learning purposes.
 */

(function () {
  const tips = [
    '💡 Use CSS variables (--color-primary, etc.) instead of hardcoding colours.',
    '💡 Add spacing with the utility classes: .mt-1 .mt-2 .mt-3 .gap-1 .gap-2',
    '💡 Use .card for white panels and .badge for status pills.',
    '💡 All API calls go through api.get / api.post — never use raw fetch.',
    '💡 Show errors to the user with showToast(message, true) from api.js.',
  ];

  // Pick a random tip and show it in the browser console
  const tip = tips[Math.floor(Math.random() * tips.length)];
  console.info('%c' + tip, 'color: #2563eb; font-size: 13px;');
})();
