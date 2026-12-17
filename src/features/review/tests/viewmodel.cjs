const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createLoader } = require('./load');
const file = (p) => path.resolve(__dirname, p);
const pure = createLoader();
const { newSession } = pure(file('../model/session.js'));
const questions = [0, 1, 2].map((id) => ({ id: String(id), choices: ['a', 'b', 'c', 'd'], answerIndex: id }));
const round = { number: 1, questions };
const tick = () => new Promise((resolve) => setImmediate(resolve));

function harness(repository) {
  const slots = [];
  let cursor = 0;
  let effects = [];
  const equal = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!slots[i]) slots[i] = { value: typeof initial === 'function' ? initial() : initial };
      return [slots[i].value, (v) => { slots[i].value = typeof v === 'function' ? v(slots[i].value) : v; }];
    },
    useRef(initial) {
      const i = cursor++;
      if (!slots[i]) slots[i] = { current: initial };
      return slots[i];
    },
    useCallback(fn, deps) {
      const i = cursor++;
      if (!slots[i] || !equal(slots[i].deps, deps)) slots[i] = { fn, deps };
      return slots[i].fn;
    },
    useEffect(fn, deps) {
      const i = cursor++;
      if (!slots[i] || !equal(slots[i].deps, deps)) {
        slots[i]?.cleanup?.();
        slots[i] = { deps };
        effects.push(() => { slots[i].cleanup = fn(); });
      }
    },
  };
  const load = createLoader({ react, [file('../model/progressRepository.js')]: { progressRepository: repository } });
  const { useReviewSession } = load(file('../viewmodel/useReviewSession.js'));
  return {
    render() {
      cursor = 0;
      const vm = useReviewSession('전쟁', round);
      const pending = effects; effects = []; pending.forEach((effect) => effect());
      return vm;
    },
    unmount() { slots.forEach((s) => s?.cleanup?.()); },
  };
}

test('viewmodel persists an answer, prevents double taps, resumes and completes', async () => {
  let saved = newSession(questions);
  let writes = 0;
  const repository = { load: async () => saved, save: async (_, __, next) => { writes++; saved = next; } };
  const app = harness(repository);
  app.render(); await tick(); let vm = app.render();
  const first = vm.select(0);
  assert.equal(await vm.select(1), false);
  await first; vm = app.render();
  assert.deepEqual(vm.session.answers, [0]);
  await vm.next(); await vm.next(); vm = app.render();
  assert.equal(vm.index, 1, 'rapid next taps do not skip questions');
  app.unmount();
  const reopened = harness(repository);
  reopened.render(); await tick(); vm = reopened.render();
  assert.equal(vm.index, 1);
  await vm.select(1); vm = reopened.render(); await vm.next(); vm = reopened.render();
  await vm.select(2); vm = reopened.render(); await vm.next(); vm = reopened.render();
  assert.equal(vm.session.completed, true);
  assert.equal(vm.session.bestCorrect, 3);
  assert.equal(writes, 4);
});

test('failed answer save is retryable without losing or duplicating the selected answer', async () => {
  let fail = true;
  const app = harness({ load: async () => newSession(questions), save: async () => { if (fail) throw Error('full'); } });
  app.render(); await tick(); let vm = app.render();
  assert.equal(await vm.select(2), false);
  vm = app.render(); assert.ok(vm.error); assert.equal(vm.session.answers.length, 0);
  assert.equal(await vm.select(1), false);
  fail = false;
  await vm.retry(); vm = app.render();
  assert.deepEqual(vm.session.answers, [2]);
  assert.equal(vm.error, null);
});

test('failed restart retried successfully resets the cursor and preserves the best score', async () => {
  let fail = true;
  const completed = { ...newSession(questions), answers: [0,1,2], completed: true, bestCorrect: 3 };
  const app = harness({ load: async () => completed, save: async () => { if (fail) throw Error('full'); } });
  app.render(); await tick(); let vm = app.render();
  assert.equal(vm.index, 2);
  await vm.restart(); vm = app.render(); assert.ok(vm.error);
  fail = false; await vm.retry(); vm = app.render();
  assert.equal(vm.index, 0);
  assert.deepEqual(vm.session.answers, []);
  assert.equal(vm.session.bestCorrect, 3);
  await vm.select(0); vm = app.render(); assert.equal(vm.session.answers.length, 1);
});

test('load failure waits for a successful retry before allowing answers', async () => {
  let fail = true;
  const app = harness({ load: async () => { if (fail) throw Error('read'); return newSession(questions); }, save: async () => {} });
  app.render(); await tick(); let vm = app.render();
  assert.equal(vm.session, null); assert.ok(vm.error);
  assert.equal(await vm.select(0), false);
  fail = false; await vm.retry(); vm = app.render(); assert.ok(vm.session); assert.equal(vm.error, null);
});
