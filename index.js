// 館你去哪：查詢全台博物館的 LINE 機器人
import 'dotenv/config'
import linebot from 'linebot'
import { getMuseums } from './src/museumApi.js'
import { getShows } from './src/exhibitions.js'
import { replyToLocation, replyToText } from './src/reply.js'
import { recall, remember } from './src/memory.js'
import { errorMessage, helpMessage } from './src/messages.js'

const bot = linebot({
  channelId: process.env.CHANNEL_ID,
  channelSecret: process.env.CHANNEL_SECRET,
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
})

// 送出回覆；LINE 拒絕時（例如卡片格式錯誤）把原因印在終端機
const send = async (event, messages) => {
  const result = await event.reply(messages)
  if (result && result.message) {
    console.error('LINE 回覆失敗：', JSON.stringify(result))
  }
}

// 收到訊息
bot.on('message', async (event) => {
  try {
    const { type } = event.message
    const { userId } = event.source

    if (type !== 'text' && type !== 'location') {
      await send(event, helpMessage('目前只看得懂文字和位置訊息喔！\n'))
      return
    }

    const museums = await getMuseums()
    const messages =
      type === 'text'
        ? await replyToText(event.message.text, museums, {
            getShows,
            remember: (topic) => remember(userId, topic),
          })
        : await replyToLocation(event.message.latitude, event.message.longitude, museums, {
            getShows,
            topic: recall(userId),
          })
    await send(event, messages)
  } catch (error) {
    // 連不上資料來源時只印出原因，其他錯誤印出完整內容方便除錯
    console.error('處理訊息時發生錯誤：', error.isAxiosError ? error.message : error)
    try {
      await send(event, errorMessage())
    } catch (replyError) {
      console.error(replyError)
    }
  }
})

// 有人加入好友
bot.on('follow', async (event) => {
  try {
    await send(event, helpMessage('歡迎加入館你去哪！\n'))
  } catch (error) {
    console.error(error)
  }
})

// Render 會用環境變數 PORT 指定埠號；在自己電腦上沒有 PORT 就用 3000
const port = process.env.PORT || 3000
bot.listen('/', port, () => {
  console.log(`館你去哪啟動，埠號 ${port}`)
  // 先把資料抓好，第一個人查詢時就不用等
  Promise.all([getMuseums(), getShows()]).catch((error) => {
    console.error('預先抓資料失敗，收到查詢時會再試：', error.message)
  })
})
