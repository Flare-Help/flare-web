// The SOS button on the page behaves like the one in the app, but never sends anything.
// One tap counts down for everyone. A second tap right after picks category contacts only.
// A tap during the countdown cancels.
{
  const button = document.querySelector('.sos');
  const [big, small] = button.children;
  const status = document.getElementById('sos-status');
  const READY = status.textContent;
  let timer;

  function show(state, main, sub, message, level = '') {
    button.dataset.state = state;
    button.dataset.level = level;
    big.textContent = main;
    small.textContent = sub;
    if (status.textContent !== message) status.textContent = message;
  }
  const after = (ms, next) => { clearTimeout(timer); timer = setTimeout(next, ms); };
  const idle = (message = READY) => { clearTimeout(timer); show('idle', 'SOS', '', message); };

  function count(level, n = 3) {
    if (!n) {
      show('done', 'Time’s up', 'Tap to reset', 'In the app, your SOS would go out now. This page sent nothing.', level);
      return;
    }
    const who = level === '1' ? 'only the contacts you chose for this' : 'all your contacts and nearby users';
    show('count', n, 'Tap to cancel', `In the app, this alerts ${who}.`, level);
    after(1000, () => count(level, n - 1));
  }

  button.addEventListener('click', () => {
    const state = button.dataset.state;
    if (state === 'idle') {
      show('again', 'Tap again', 'for Level 1', 'A second tap alerts fewer people.');
      after(900, () => count('2'));
    } else if (state === 'again') count('1');
    else if (state === 'count') idle('Cancelled. Nothing goes out.');
    else idle();
  });
}
