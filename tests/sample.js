// 測試用的假資料：格式和政府開放資料一樣，但只有幾筆，測試時不需要連網（不是機器人的資料來源）
import { normalizeMuseum } from '../src/museumApi.js'

const RAW = [
  {
    name: '哈瑪星台灣鐵道館',
    name_eng: 'Hamasen Museum of Taiwan Railway',
    type: '歷史與人文',
    cityName: '高雄市',
    address: '804高雄市鼓山區蓬萊路99號',
    phone: '(07)521-8900',
    website: 'http://hamasen.khm.gov.tw/home01.aspx?ID=1 ',
    ticketPrice: '單人票 149元',
    latitude: '22.620758',
    longitude: '120.278379',
    hitRate: 3456,
  },
  {
    name: '見城館',
    name_eng: 'THE CENTER OF OLD FONGSHAN CITY HISTORY',
    type: '歷史與人文',
    cityName: '高雄市',
    address: '813高雄市左營區龜山巷157-2號',
    phone: '07-5888398',
    facebook: 'https://www.facebook.com/cofch.khm/ ',
    ticketPrice: '',
    latitude: '22.676944',
    longitude: '120.291415',
    hitRate: 1110,
  },
  {
    name: '國立中正紀念堂管理處',
    name_eng: 'National Chiang Kai-shek Memorial Hall',
    type: '綜合與其他',
    cityName: '',
    address: '100012-臺北市中正區中山南路21號',
    phone: '02-23431100',
    website: '',
    latitude: '25.034',
    longitude: '121.5216',
    hitRate: 15116,
  },
  {
    name: '木育教室',
    name_eng: 'Wood Classroom',
    type: '藝術與工藝',
    cityName: '新竹縣',
    address: '新竹縣竹東鎮',
    phone: '',
    latitude: '',
    longitude: '',
    hitRate: 10,
  },
]

export const sampleMuseums = () => RAW.map(normalizeMuseum)

// 展覽的假資料（已經整理好的格式）；去年開始、明年結束，測試才不會過期
const year = new Date().getFullYear()
export const sampleShows = () => [
  { title: '見城館常設展', start: `${year - 1}/01/01`, end: `${year + 1}/12/31`, place: '見城館' },
  {
    title: '鐵道特展',
    start: `${year - 1}/01/01`,
    end: `${year + 1}/01/31`,
    place: '哈瑪星台灣鐵道館 2 樓',
  },
]
