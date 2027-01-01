import { build } from 'vite'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'

/** Package all assets, including dynamic audio fetches, for file:// use. */
const result = await build({
  logLevel: 'warn',
  build: { write: false, assetsInlineLimit: 200000, rolldownOptions: { output: { codeSplitting: false } } },
})
const chunks = result.output.filter((item) => item.type === 'chunk')
if (chunks.length !== 1) throw new Error('Expected one self-contained JavaScript file')
const data = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile('public/' + path)).toString('base64')
const cover = await data('art/approach.webp', 'image/webp')
const skyline = await data('art/limbo.webp', 'image/webp')
const icon = await data('mark.svg', 'image/svg+xml')
const source = (suffix) => String(result.output.find((item) => item.fileName.endsWith(suffix)).source)
const samples = {}
for (const file of await readdir('public/audio')) samples[file] = await data('audio/' + file, 'audio/mpeg')

const js = chunks[0].code.replaceAll('./art/limbo.webp', skyline)
const css = source('.css').replaceAll('../art/approach.webp', cover)
const html = source('index.html')
  .replace(/<link rel="preload" as="image" [^>]+>/, '')
  .replace('./mark.svg', icon)
  .replace(
    /<script type="module" crossorigin .*?<\/script>/,
    () =>
      '<script>window.ninthAudio=' +
      JSON.stringify(samples) +
      '</script>\n<script type="module">' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace(/<link rel="stylesheet" crossorigin [^>]+>/, () => '<style>' + css + '</style>')

const notices = await Promise.all(
  (await readdir('public/licenses')).map(
    async (file) => file + '\n' + (await readFile('public/licenses/' + file, 'utf8')),
  ),
)
await mkdir('offline', { recursive: true })
await writeFile('offline/The-Ninth-Rail.html', html + '\n<!--\n' + notices.join('\n') + '\n-->\n')
console.log('Ready to open directly in a browser: offline/The-Ninth-Rail.html')
