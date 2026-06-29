const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const { spawn, exec } = require('child_process')
const path = require('path')
const fs = require('fs')
const http = require('http')

const isDev = process.env.NODE_ENV === 'development'

// ─── Paths ───────────────────────────────────────────────────────────
const PROJECT_ROOT = path.join(__dirname, '..')
const BACKEND_DIR = path.join(PROJECT_ROOT, 'backend')
const FRONTEND_DIST = path.join(PROJECT_ROOT, 'frontend', 'dist')
const PYTHON_BIN = process.platform === 'darwin' ? 'python3' : 'python'
const OLLAMA_CMD = process.platform === 'darwin' ? 'ollama' : 'ollama.exe'

// ─── State ───────────────────────────────────────────────────────────
let mainWindow = null
let backendProcess = null
let ollamaProcess = null

// ─── Helpers ──────────────────────────────────────────────────────────
function log(...args) {
  const ts = new Date().toISOString().split('T')[1].slice(0, 8)
  console.log(`[StoryMirror ${ts}]`, ...args)
}

function waitForUrl(url, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const check = () => {
      http.get(url, (res) => {
        if (res.statusCode === 200) resolve()
        else retry()
      }).on('error', retry)
    }
    const retry = () => {
      if (Date.now() - start > timeoutMs) reject(new Error(`Timeout waiting for ${url}`))
      else setTimeout(check, 1000)
    }
    check()
  })
}

async function checkOllama() {
  return new Promise((resolve) => {
    exec(`${OLLAMA_CMD} list`, (err, stdout) => {
      if (err) {
        log('⚠️  Ollama not found. AI features will use mock mode.')
        resolve(false)
      } else {
        log('✅ Ollama found:', stdout.split('\n')[0])
        resolve(true)
      }
    })
  })
}

async function checkOllamaModel() {
  return new Promise((resolve) => {
    exec(`${OLLAMA_CMD} list`, (err, stdout) => {
      if (err || !stdout.includes('qwen2.5:1.5b')) {
        log('⚠️  qwen2.5:1.5b model not found. AI will use fallback mock.')
        resolve(false)
      } else {
        log('✅ Model qwen2.5:1.5b is available')
        resolve(true)
      }
    })
  })
}

// ─── Startup Sequence ─────────────────────────────────────────────────
async function startBackend() {
  log('🔧 Starting FastAPI backend...')

  backendProcess = spawn(PYTHON_BIN, ['-m', 'uvicorn', 'backend.main:app', '--port', '8000'], {
    cwd: PROJECT_ROOT,
    env: {
      ...process.env,
      OLLAMA_BASE_URL: 'http://127.0.0.1:11434',
      OLLAMA_MODEL: 'qwen2.5:1.5b',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  })

  backendProcess.stdout.on('data', (d) => process.stdout.write(d.toString()))
  backendProcess.stderr.on('data', (d) => process.stderr.write(d.toString()))

  backendProcess.on('error', (e) => log('❌ Backend error:', e.message))
  backendProcess.on('exit', (c) => {
    if (c !== 0) log(`⚠️  Backend exited with code ${c}`)
  })

  try {
    await waitForUrl('http://127.0.0.1:8000/health')
    log('✅ Backend ready at http://127.0.0.1:8000')
  } catch (e) {
    log('❌ Backend failed to start:', e.message)
    dialog.showErrorBox('Backend Error', `Failed to start FastAPI:\n${e.message}`)
  }
}

async function startOllama() {
  const hasOllama = await checkOllama()
  if (!hasOllama) return

  const hasModel = await checkOllamaModel()
  if (!hasModel) return

  log('🔧 Starting Ollama server...')

  ollamaProcess = spawn(OLLAMA_CMD, ['serve'], {
    cwd: PROJECT_ROOT,
    env: { ...process.env, OLLAMA_HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  })

  ollamaProcess.stdout.on('data', (d) => log('[Ollama]', d.toString().trim()))
  ollamaProcess.stderr.on('data', (d) => log('[Ollama]', d.toString().trim()))

  try {
    await waitForUrl('http://127.0.0.1:11434/api/tags', 15000)
    log('✅ Ollama ready at http://127.0.0.1:11434')
  } catch {
    log('⚠️  Ollama server did not respond — AI will use fallback mock mode')
  }
}

// ─── Window ──────────────────────────────────────────────────────────
function createWindow() {
  const FRONTEND_URL = isDev
    ? 'http://localhost:5174'
    : 'http://127.0.0.1:8000'

  log(`🌐 Opening StoryMirror at ${FRONTEND_URL}...`)

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0e1221',
    show: false,
    title: 'StoryMirror',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    log('✅ Window shown')
  })

  if (isDev) {
    mainWindow.loadURL(FRONTEND_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadURL(FRONTEND_URL)
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Open external links in system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

// ─── App Events ──────────────────────────────────────────────────────
app.whenReady().then(async () => {
  log('🚀 StoryMirror starting...')

  // Check if built frontend exists
  if (!isDev && !fs.existsSync(FRONTEND_DIST)) {
    dialog.showErrorBox(
      'Build Required',
      'Run: npm run build:electron\nThen try again.'
    )
    app.quit()
    return
  }

  await startOllama()
  await startBackend()

  if (isDev) {
    // Wait for Vite dev server
    try {
      await waitForUrl('http://localhost:5174', 10000)
    } catch {
      log('⚠️  Vite dev server not found. Starting frontend build...')
      exec('npm run dev', { cwd: PROJECT_ROOT, shell: true }, (err, stdout, stderr) => {
        console.log(stdout, stderr)
      })
      await waitForUrl('http://localhost:5174', 20000)
    }
  }

  createWindow()
})

app.on('window-all-closed', () => {
  log('🧹 Shutting down...')
  if (backendProcess) backendProcess.kill()
  if (ollamaProcess) ollamaProcess.kill()
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

app.on('before-quit', () => {
  if (backendProcess) backendProcess.kill()
  if (ollamaProcess) ollamaProcess.kill()
})

// ─── IPC Handlers ─────────────────────────────────────────────────────
ipcMain.handle('get-app-version', () => app.getVersion())

ipcMain.handle('get-backend-url', () => 'http://127.0.0.1:8000')

ipcMain.handle('open-external', (_, url) => shell.openExternal(url))

ipcMain.handle('show-item-in-folder', (_, filePath) => {
  shell.showItemInFolder(filePath)
})

ipcMain.handle(
  'install-ollama-model',
  (_, model = 'qwen2.5:1.5b') =>
    new Promise((resolve, reject) => {
      log(`📦 Pulling model ${model}...`)
      const proc = spawn(OLLAMA_CMD, ['pull', model], { cwd: PROJECT_ROOT })
      proc.stdout.on('data', (d) => process.stdout.write(d))
      proc.stderr.on('data', (d) => process.stderr.write(d))
      proc.on('exit', (code) => {
        if (code === 0) resolve({ ok: true })
        else reject(new Error(`Model pull failed with code ${code}`))
      })
    })
)

ipcMain.handle('check-ollama', () => checkOllama())
ipcMain.handle('check-ollama-model', () => checkOllamaModel())