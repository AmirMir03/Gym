import { spawn } from 'node:child_process'
import process from 'node:process'

process.env.CSC_IDENTITY_AUTO_DISCOVERY = 'false'
process.env.ELECTRON_BUILDER_BINARIES_MIRROR ??=
  'https://npmmirror.com/mirrors/electron-builder-binaries/'
process.env.ELECTRON_MIRROR ??= 'https://npmmirror.com/mirrors/electron/'

const args = process.argv.slice(2)
const child = spawn('npx', ['electron-builder', ...args], {
  stdio: 'inherit',
  shell: true,
  env: process.env,
})

child.on('exit', (code) => process.exit(code ?? 1))
