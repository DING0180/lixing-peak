'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {setTimeout: wait} = require('node:timers/promises')

const limit = 4096
const validId = id => typeof id === 'string' && /^[a-fA-F0-9]{16}$/.test(id)
const validVersion = n => Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const exact = (obj, keys) => object(obj) && Object.keys(obj).length === keys.length &&
  keys.every(key => Object.hasOwn(obj, key))

function validEntry(entry) {
  if (!exact(entry, ['status','names','note'])) return false
  const {status,names,note} = entry
  return ['confirmed','skipped','excluded'].includes(status) &&
    typeof note === 'string' && [...note].length <= 80 &&
    Array.isArray(names) && names.length <= 28 &&
    (status === 'confirmed' ? names.length > 0 : names.length === 0) &&
    new Set(names).size === names.length && names.every(n => typeof n === 'string' && n.length > 0)
}

// Both documents are JS assignments for offline use. Parse only the JSON, never evaluate them.
function readDocument(file, variable) {
  if (fs.realpathSync(file) !== file) throw Error('Unexpected document location')
  const text = fs.readFileSync(file, 'utf8')
  const match = /^\s*window\.(ForestReviewData|ForestReviewState)\s*=\s*([\s\S]+?)\s*;?\s*$/.exec(text)
  if (!match || match[1] !== variable) throw Error('Invalid document')
  return JSON.parse(match[2])
}

function snapshot(file) {
  let state
  try { state = readDocument(file, 'ForestReviewState') }
  catch (e) {
    if (e.code === 'ENOENT') return {revision:0, entries:{}}
    throw e
  }
  if (!exact(state, ['revision','entries']) || !validVersion(state.revision) ||
      !object(state.entries) || Object.entries(state.entries).some(([id,e]) => !validId(id) || !validEntry(e)))
    throw Error('Invalid review state')
  return state
}

function allowedChange(file, id, entry) {
  const {students,items} = readDocument(file, 'ForestReviewData')
  if (!Array.isArray(students) || students.length !== 28 || new Set(students).size !== 28 ||
      !students.every(n => typeof n === 'string' && n.trim()) || !Array.isArray(items))
    throw Error('Invalid review data')
  const matches = items.filter(item => item.id === id)
  if (matches.length !== 1) return false
  const blocked = matches[0].blocked ?? []
  return Array.isArray(blocked) && (entry === null ||
    entry.names.every(n => students.includes(n) && !blocked.includes(n)))
}

async function parseBody(req) {
  let length = 0
  const chunks = []
  if (Number(req.headers['content-length']) > limit) return {error:413}
  for await (const chunk of req) {
    length += chunk.length
    if (length > limit) return {error:413}
    chunks.push(chunk)
  }
  try {
    const value = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(Buffer.concat(chunks)))
    if (exact(value, ['revision','id','entry']) && validVersion(value.revision) &&
        validId(value.id) && (value.entry === null || validEntry(value.entry))) return {value}
  } catch {}
  return {error:400}
}

// The exclusive staging file also serializes two preview processes started in this directory.
async function save(folder, file, {revision,id,entry}) {
  const staging = path.join(folder, '.review-state.pending')
  let fd
  for (let i=0; i<25; ++i) {
    try { fd = fs.openSync(staging, 'wx', 0o600); break }
    catch (e) {
      if (e.code !== 'EEXIST') throw e
      await wait(20)
    }
  }
  if (fd === undefined) return [503,{error:'保存正忙，请稍后重试'}]
  let committed = false
  try {
    const state = snapshot(file)
    if (revision !== state.revision) return [409,state]
    if (!allowedChange(path.join(folder,'review-data.js'), id, entry))
      return [400,{error:'请核对影像编号和可选姓名'}]
    if (entry === null) delete state.entries[id]
    else state.entries[id] = entry
    state.revision++
    const json = JSON.stringify(state).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
    fs.writeFileSync(fd, 'window.ForestReviewState = ' + json + ';\n', 'utf8')
    fs.fsyncSync(fd)
    fs.closeSync(fd)
    fd = undefined
    fs.renameSync(staging, file)
    committed = true
    return [200,state]
  } finally {
    if (fd !== undefined) fs.closeSync(fd)
    if (!committed) fs.unlinkSync(staging)
  }
}

module.exports = function createReviewStore(root) {
  const folder = path.join(root,'nature')
  const file = path.join(folder,'review-state.js')
  return async function review(req,res) {
    const reply = (code, data) => {
      res.writeHead(code, {'Content-Type':'application/json; charset=utf-8',
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'})
      res.end(JSON.stringify(data))
    }
    try {
      const {method,headers} = req
      if (method !== 'GET' && method !== 'POST') return reply(405,{error:'仅支持 GET 和 POST'})
      if ((method === 'POST' || headers.origin !== undefined) && headers.origin !== 'http://'+headers.host)
        return reply(403,{error:'请从本机预览页面操作'})
      if (fs.realpathSync(folder) !== folder) throw Error('Unexpected folder')
      if (method === 'GET') return reply(200,snapshot(file))
      if (!/^application\/json(?:\s*;\s*charset\s*=\s*"?utf-8"?)?$/i.test(headers['content-type'] || ''))
        return reply(415,{error:'请发送 JSON'})
      const {value,error} = await parseBody(req)
      if (error) return reply(error,{error:'请检查提交内容和长度'})
      return reply(...await save(folder,file,value))
    } catch {
      return reply(503,{error:'未能读取清单或保存确认，请检查本机文件后重试'})
    }
  }
}
