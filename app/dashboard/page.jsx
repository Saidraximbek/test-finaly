"use client"

import { useAuth } from "../../contexts/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { db } from "../../lib/firebase"
import { doc, getDoc, collection, query, where, getDocs, updateDoc } from "firebase/firestore"
import Shop from "../../components/Shop"

export default function Dashboard() {
  const { user, loading, userRole, logout } = useAuth()
  const router = useRouter()
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [stats, setStats] = useState(null)
  const [leaderboard, setLeaderboard] = useState([])
  const [gold, setGold] = useState(0)
  const [unlockedLevels, setUnlockedLevels] = useState([1])
  const [showUnlockModal, setShowUnlockModal] = useState(false)
  const [currentLevelToUnlock, setCurrentLevelToUnlock] = useState(null)
  const [selectedView, setSelectedView] = useState("levels")

  const levelCosts = { 2: 10, 3: 30, 4: 40, 5: 50 }

  useEffect(() => {
    if (!loading) {
      if (!user) router.push("/login")
      else if (userRole === "admin") router.push("/admin")
    }
  }, [user, loading, userRole, router])

  useEffect(() => {
    const fetchUserGold = async () => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid))
          if (userDoc.exists()) {
            setGold(userDoc.data().gold || 0)
            setUnlockedLevels(userDoc.data().unlockedLevels || [1])
          }
        } catch (error) {
          console.error("Foydalanuvchi tanga olishda xato:", error)
        }
      }
    }
    fetchUserGold()
  }, [user])

  const fetchLevelStats = async (level) => {
    try {
      const q = query(collection(db, "testResults"), where("level", "==", level))
      const snapshot = await getDocs(q)
      let totalScore = 0
      const userScores = new Map()

      snapshot.docs.forEach((doc) => {
        const data = doc.data()
        totalScore += data.scorePercentage || 0
        if (!userScores.has(data.userId) || data.scorePercentage > userScores.get(data.userId).score) {
          userScores.set(data.userId, {
            userId: data.userId,
            displayName: data.displayName,
            score: data.scorePercentage,
            timestamp: data.timestamp,
          })
        }
      })

      const avgScore = snapshot.size > 0 ? Math.round(totalScore / snapshot.size) : 0
      const topUsers = Array.from(userScores.values()).sort((a, b) => b.score - a.score).slice(0, 10)

      setStats({ averageScore: avgScore, participantCount: snapshot.size })
      setLeaderboard(topUsers)
    } catch (error) {
      console.error("Statistika olishda xato:", error)
    }
  }

  const handleLevelClick = (level) => {
    if (unlockedLevels.includes(level)) {
      setSelectedLevel(level)
      fetchLevelStats(level)
    } else {
      setCurrentLevelToUnlock(level)
      setShowUnlockModal(true)
    }
  }

  const handleUnlockLevel = async (level) => {
    const cost = levelCosts[level]
    if (gold >= cost) {
      try {
        const userRef = doc(db, "users", user.uid)
        await updateDoc(userRef, {
          gold: gold - cost,
          unlockedLevels: [...unlockedLevels, level],
        })
        setGold(gold - cost)
        setUnlockedLevels([...unlockedLevels, level])
        setShowUnlockModal(false)
        setSelectedLevel(level)
        fetchLevelStats(level)
      } catch (error) {
        console.error("Darajani ochishda xato:", error)
      }
    } else {
      alert("Sizda yetarli tangalar mavjud emas!")
    }
  }

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-xl text-gray-600">Yuklanmoqda...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50 border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <h1 className="text-2xl font-bold text-blue-600 text-center sm:text-left">SM Math</h1>
          <div className="flex flex-wrap justify-center sm:justify-end items-center gap-2">
            <span className="text-sm sm:text-base text-gray-600 text-center">
              {user.displayName || user.email} | ⭐️ <span className="font-semibold">{gold}</span>
            </span>
            
            <button
              onClick={() => setSelectedView("shop")}
              className={`px-3 py-2 text-sm sm:text-base rounded-lg transition ${
                selectedView === "shop" ? "bg-green-600 text-white" : "bg-green-50 text-green-700 hover:bg-green-100"
              }`}
            >
              Do‘kon
            </button>
            <button
              onClick={logout}
              className="px-3 py-2 text-sm sm:text-base text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition bg-red"
            >
              Chiqish
            </button>
            <button
              onClick={() => setSelectedView("levels")}
              className={`px-3 py-2 text-sm sm:text-base rounded-lg transition ${
                selectedView === "levels" ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700 hover:bg-blue-100"
              }`}
            >
              Darajalar
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 sm:py-10">
        {selectedView === "levels" ? (
          !selectedLevel ? (
            <>
              <h2 className="text-2xl sm:text-3xl font-bold text-blue-600 mb-6 text-center sm:text-left">
                Darajani tanlang
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5].map((level) => (
                  <button
                    key={level}
                    onClick={() => handleLevelClick(level)}
                    className={`w-full p-5 sm:p-6 rounded-xl shadow-md transition text-left ${
                      unlockedLevels.includes(level)
                        ? "bg-white hover:shadow-lg"
                        : "bg-gray-100 opacity-70 cursor-not-allowed"
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-xl sm:text-2xl font-bold text-blue-600">Daraja {level}</p>
                        <p className="text-sm text-gray-600">
                          {["Boshlang‘ich", "Oson", "O‘rta", "Qiyin", "Ekspert"][level - 1]}
                        </p>
                      </div>
                      {!unlockedLevels.includes(level) && level !== 1 && (
                        <div className="text-sm sm:text-base text-gray-700 flex flex-col items-end">
                          <span>🔒</span>
                          <span>{levelCosts[level]}⭐️</span>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <button
                onClick={() => setSelectedLevel(null)}
                className="mb-4 text-blue-600 hover:underline text-sm sm:text-base"
              >
                ← Darajalarga qaytish
              </button>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white rounded-xl shadow">
                  <h3 className="text-lg font-semibold text-blue-600 mb-4">Daraja {selectedLevel} Statistikasi</h3>
                  <div className="space-y-3">
                    <p>O‘rtacha natija: <span className="font-bold text-indigo-600">{stats?.averageScore || 0}%</span></p>
                    <p>Ishtirokchilar: <span className="font-bold text-blue-600">{stats?.participantCount || 0}</span></p>
                  </div>
                  <Link href={`/test/${selectedLevel}`}>
                    <button className="w-full mt-4 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700 transition">
                      Testni boshlash
                    </button>
                  </Link>
                </div>

                <div className="md:col-span-2 bg-white p-6 rounded-xl shadow">
                  <h3 className="text-lg font-semibold text-blue-600 mb-4">Top 10 o‘yinchilar</h3>
                  {leaderboard.length > 0 ? (
                    leaderboard.map((entry, i) => (
                      <div key={entry.userId} className="flex justify-between items-center p-3 bg-blue-50 rounded-lg mb-2">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 bg-blue-600 text-white flex items-center justify-center rounded-full text-xs font-bold">
                            {i + 1}
                          </span>
                          <span>{entry.displayName}</span>
                        </div>
                        <span className="font-bold text-blue-700">{entry.score}%</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-600 text-center">Bu daraja uchun hali natijalar yo‘q</p>
                  )}
                </div>
              </div>
            </>
          )
        ) : (
          <Shop />
        )}
      </main>

      {/* Unlock Modal */}
      {showUnlockModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-lg">
            <h2 className="text-xl font-semibold mb-3">{currentLevelToUnlock}-darajani ochilsinmi?</h2>
            <p className="mb-4 text-gray-600">
              Narxi: {levelCosts[currentLevelToUnlock]}⭐️ | Sizda: {gold}⭐️
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowUnlockModal(false)}
                className="flex-1 py-2 border border-gray-400 rounded-lg hover:bg-gray-100"
              >
                Bekor qilish
              </button>
              <button
                onClick={() => handleUnlockLevel(currentLevelToUnlock)}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Sotib olish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}