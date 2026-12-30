// 聊天室下方的六格選單。按下後，會替使用者送出和按鈕名稱一樣的文字
export const MENU = ['附近的博物館', '縣市查詢', '主題探索', '半日順遊', '銅板看館', '現正展出']

export const MENU_NAME = '館你去哪六格選單'

// 選單圖片 images/menu.png 的大小，和三欄兩列的格線位置
const WIDTH = 2500
const HEIGHT = 1686
const COLUMNS = [0, 833, 1667, WIDTH]
const ROWS = [0, HEIGHT / 2, HEIGHT]

// 送給 LINE 的選單設定
export const richMenu = {
  size: { width: WIDTH, height: HEIGHT },
  selected: true, // 打開聊天室時選單預設展開
  name: MENU_NAME,
  chatBarText: '選單',
  areas: MENU.map((label, i) => {
    const column = i % 3
    const row = Math.floor(i / 3)
    return {
      bounds: {
        x: COLUMNS[column],
        y: ROWS[row],
        width: COLUMNS[column + 1] - COLUMNS[column],
        height: ROWS[row + 1] - ROWS[row],
      },
      action: { type: 'message', label, text: label },
    }
  }),
}
