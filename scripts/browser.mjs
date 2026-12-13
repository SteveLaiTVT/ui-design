import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { serve } from './preview.mjs'

const suites = {
  ui: ['browser', 'offline', 'artwork', 'content', 'gestures', 'inspectors', 'a11y'],
  layouts: ['actions', 'components', 'variants', 'devices', 'overlays', 'sizing', 'width', 'access'],
  todo: [
    'capture',
    'actions',
    'flows',
    'folds',
    'preview',
    'bounds',
    'synchrony',
    'stretch',
    'a11y',
    'offline',
  ],
}
const smoke = { ui: ['offline'], layouts: ['actions'], todo: ['capture', 'flows', 'offline'] }
const [selection, ...files] = process.argv.slice(2)
if (selection && !Object.hasOwn(suites, selection) && selection !== '--full')
  throw new Error('Use ui, layouts, todo or --full')
if (files.length && (!suites[selection] || files.some((file) => !suites[selection].includes(file))))
  throw new Error('Unknown browser test')
const tasks =
  selection === '--full'
    ? suites
    : selection
      ? { [selection]: files.length ? files : suites[selection] }
      : smoke
const app = await serve()
try {
  const env = {
    ...process.env,
    LUMA_URL: app.url + 'ui/',
    MY_LUMA_URL: app.url + 'downloads/Luma-Layouts.html',
    LUMA_TODO_URL: app.url + 'downloads/Luma-Todo.html',
  }
  if (!selection || selection === '--full') {
    const { checkGallery } = await import('./gallery-test.mjs')
    await checkGallery(app.url)
    await import('./archive-test.mjs')
  }
  for (const [name, tests] of Object.entries(tasks)) {
    const cwd = 'luma-' + name
    await mkdir(cwd + '/' + { ui: '.work', layouts: '.checks', todo: '.check' }[name] + '/screens', {
      recursive: true,
    })
    for (const test of tests) {
      console.log('[browser]', name, test)
      await new Promise((resolve, reject) => {
        const runner = spawn(process.execPath, ['tests/' + test + '.mjs'], { cwd, env, stdio: 'inherit' })
        runner.once('error', reject)
        runner.once('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(name + '/' + test + ' failed with code ' + code)),
        )
      })
    }
  }
} finally {
  await app.close()
}
