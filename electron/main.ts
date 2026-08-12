import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { GymDatabase } from './database'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const isDev = !!process.env.VITE_DEV_SERVER_URL
const DIST_DIR = isDev
  ? path.join(__dirname, '../dist')
  : path.join(__dirname, '../dist')

let mainWindow: BrowserWindow | null = null
let db: GymDatabase | null = null

function logFile() {
  return path.join(app.getPath('userData'), 'main.log')
}

function log(message: string, err?: unknown) {
  const line = `[${new Date().toISOString()}] ${message}${
    err ? ` | ${err instanceof Error ? err.stack ?? err.message : String(err)}` : ''
  }\n`
  try {
    fs.appendFileSync(logFile(), line)
  } catch {
    // ignore
  }
  console.error(line)
}

function getDbPath() {
  const userData = app.getPath('userData')
  if (!fs.existsSync(userData)) fs.mkdirSync(userData, { recursive: true })
  return path.join(userData, 'gym-tracker.sqlite')
}

function resolveWasmPath() {
  const file = 'sql-wasm.wasm'
  const candidates = [
    path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', file),
    path.join(app.getAppPath(), 'node_modules', 'sql.js', 'dist', file),
    path.join(__dirname, '../node_modules/sql.js/dist', file),
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file),
  ]
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c
  }
  return candidates[0]
}

async function loadRenderer(win: BrowserWindow) {
  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    const url = process.env.VITE_DEV_SERVER_URL
    for (let i = 0; i < 30; i++) {
      try {
        await win.loadURL(url)
        win.webContents.openDevTools({ mode: 'detach' })
        return
      } catch {
        await new Promise((r) => setTimeout(r, 300))
      }
    }
    throw new Error(`نمی‌توان به سرور توسعه متصل شد: ${url}`)
  }

  const indexHtml = path.join(DIST_DIR, 'index.html')
  log(`Loading renderer: ${indexHtml} (exists=${fs.existsSync(indexHtml)})`)
  await win.loadFile(indexHtml)
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    show: true,
    backgroundColor: '#0f1218',
    title: 'باشگاه من',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  // Fallback: never stay invisible
  const showTimer = setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show()
    }
  }, 1500)

  mainWindow.once('ready-to-show', () => {
    clearTimeout(showTimer)
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    log(`did-fail-load code=${code} desc=${desc} url=${url}`)
    dialog.showErrorBox('خطای بارگذاری', `${desc}\n${url}\nکد: ${code}`)
  })

  try {
    await loadRenderer(mainWindow)
  } catch (err) {
    log('loadRenderer failed', err)
    dialog.showErrorBox('خطا', `بارگذاری رابط کاربری ناموفق بود.\n${String(err)}`)
    mainWindow.show()
  }

  mainWindow.on('closed', () => {
    clearTimeout(showTimer)
    mainWindow = null
  })
}

function registerIpc() {
  ipcMain.handle('db:getMembers', () => db!.getMembers())
  ipcMain.handle('db:createMember', (_e, payload) => db!.createMember(payload))
  ipcMain.handle('db:updateMember', (_e, payload) => db!.updateMember(payload))
  ipcMain.handle('db:deleteMember', (_e, id: string) => db!.deleteMember(id))

  ipcMain.handle('db:getAttendance', (_e, date: string) => db!.getAttendanceByDate(date))
  ipcMain.handle('db:setAttendance', (_e, payload) => db!.setAttendance(payload))
  ipcMain.handle('db:getAttendanceRange', (_e, from: string, to: string) =>
    db!.getAttendanceRange(from, to),
  )

  ipcMain.handle('db:getWorkouts', (_e, filters) => db!.getWorkouts(filters))
  ipcMain.handle('db:createWorkout', (_e, payload) => db!.createWorkout(payload))
  ipcMain.handle('db:updateWorkout', (_e, payload) => db!.updateWorkout(payload))
  ipcMain.handle('db:deleteWorkout', (_e, id: string) => db!.deleteWorkout(id))

  ipcMain.handle('db:getDashboardStats', (_e, days?: number) => db!.getDashboardStats(days ?? 30))
  ipcMain.handle('db:getSettings', () => db!.getSettings())
  ipcMain.handle('db:setSetting', (_e, key: string, value: string) => db!.setSetting(key, value))

  ipcMain.handle('app:savePdf', async (_e, buffer: ArrayBuffer, defaultName: string) => {
    const result = await dialog.showSaveDialog(mainWindow!, {
      title: 'ذخیره گزارش PDF',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (result.canceled || !result.filePath) return { ok: false }
    fs.writeFileSync(result.filePath, Buffer.from(buffer))
    return { ok: true, path: result.filePath }
  })

  ipcMain.handle('app:exportHtmlPdf', async (_e, html: string, defaultName: string) => {
    const result = await dialog.showSaveDialog(mainWindow!, {
      title: 'ذخیره گزارش PDF',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (result.canceled || !result.filePath) return { ok: false }

    const pdfWin = new BrowserWindow({
      show: false,
      width: 900,
      height: 1200,
      webPreferences: { offscreen: true },
    })

    try {
      await pdfWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
      await new Promise((r) => setTimeout(r, 400))
      const pdf = await pdfWin.webContents.printToPDF({
        printBackground: true,
        landscape: false,
        pageSize: 'A4',
        margins: { marginType: 'default' },
      })
      fs.writeFileSync(result.filePath, pdf)
      return { ok: true, path: result.filePath }
    } finally {
      pdfWin.destroy()
    }
  })

  ipcMain.handle('app:openPath', async (_e, target: string) => {
    await shell.openPath(target)
  })

  ipcMain.handle('app:getUserDataPath', () => app.getPath('userData'))
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })

  app.whenReady().then(async () => {
    log(`App ready. resourcesPath=${process.resourcesPath} appPath=${app.getAppPath()}`)
    try {
      const wasmPath = resolveWasmPath()
      log(`WASM path: ${wasmPath} exists=${fs.existsSync(wasmPath)}`)
      db = await GymDatabase.create(getDbPath(), wasmPath)
      registerIpc()
      await createWindow()
    } catch (err) {
      log('Startup failed', err)
      dialog.showErrorBox(
        'خطای اجرای برنامه',
        `برنامه نتوانست شروع شود.\nجزئیات در:\n${logFile()}\n\n${err instanceof Error ? err.message : String(err)}`,
      )
      app.quit()
    }

    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) await createWindow()
    })
  })
}

app.on('window-all-closed', () => {
  db?.close()
  if (process.platform !== 'darwin') app.quit()
})
