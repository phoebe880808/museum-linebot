// 把六格選單裝到 LINE 官方帳號：npm run menu
// 只要執行一次；選單圖片或按鈕改了，再執行一次就會換成新的
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import axios from 'axios'
import { MENU_NAME, richMenu } from '../src/menu.js'

const API = 'https://api.line.me/v2/bot'
const token = process.env.CHANNEL_ACCESS_TOKEN

if (!token) {
  console.error('❌ 找不到 CHANNEL_ACCESS_TOKEN，請先在 .env 填好 LINE 的金鑰')
  process.exit(1)
}

const headers = { Authorization: `Bearer ${token}` }

try {
  // 1. 先請 LINE 檢查設定有沒有寫錯，再記下之前裝過的舊選單
  await axios.post(`${API}/richmenu/validate`, richMenu, { headers })
  const { data: before } = await axios.get(`${API}/richmenu/list`, { headers })
  const oldMenus = before.richmenus.filter(({ name }) => name === MENU_NAME)

  // 2. 建立選單，上傳圖片，設成所有人的預設選單
  const { data } = await axios.post(`${API}/richmenu`, richMenu, { headers })
  const image = await readFile(new URL('../images/menu.png', import.meta.url))
  await axios.post(`https://api-data.line.me/v2/bot/richmenu/${data.richMenuId}/content`, image, {
    headers: { ...headers, 'Content-Type': 'image/png' },
  })
  await axios.post(`${API}/user/all/richmenu/${data.richMenuId}`, null, { headers })

  // 3. 新選單成功後，才刪掉這支程式以前建立的舊選單
  for (const { richMenuId } of oldMenus) {
    await axios.delete(`${API}/richmenu/${richMenuId}`, { headers })
  }
  console.log('✅ 選單裝好了！請重新打開 LINE 聊天室查看（有時要等一下才會出現）')
} catch (error) {
  // 只印出 LINE 說的原因，不印出整個錯誤，避免金鑰出現在畫面上
  const reason = error.response?.data
  console.error('❌ 選單設定失敗：', reason ? JSON.stringify(reason) : error.message)
  process.exitCode = 1
}
