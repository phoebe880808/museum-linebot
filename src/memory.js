// 記住每個人剛才在看哪個功能，例如「銅板」。
// 使用者按「附近」時，LINE 只會傳來位置，要靠這裡才知道他想找附近的什麼。
// 只記功能名稱，不記位置；30 分鐘後忘記，機器人重新啟動也會清空。
const KEEP_MS = 30 * 60 * 1000
const saved = new Map() // 使用者 ID → { topic, time }

export const remember = (userId, topic, now = Date.now()) => {
  for (const [id, { time }] of saved) if (now - time > KEEP_MS) saved.delete(id)
  if (topic && userId) saved.set(userId, { topic, time: now })
  else saved.delete(userId)
}

export const recall = (userId, now = Date.now()) => {
  const last = saved.get(userId)
  return last && now - last.time <= KEEP_MS ? last.topic : ''
}
