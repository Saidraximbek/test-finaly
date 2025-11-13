"use client"

import { useState, useEffect } from "react"
import { db } from "../lib/firebase"
import { collection, getDocs, doc, updateDoc, addDoc, getDoc, query, where } from "firebase/firestore"
import { useAuth } from "../contexts/AuthContext"

// 🔹 Muvaffaqiyat modali
function SuccessModal({ message, onClose }) {
  if (!message) return null
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-80 text-center shadow-xl">
        <h2 className="text-xl font-semibold text-green-600 mb-3">✅ Muvaffaqiyatli!</h2>
        <p className="mb-4">{message}</p>
        <button
          onClick={onClose}
          className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg"
        >
          Yopish
        </button>
      </div>
    </div>
  )
}

export default function Shop() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [gold, setGold] = useState(0)
  const [loading, setLoading] = useState(true)
  const [modalMessage, setModalMessage] = useState("")
  const [purchasedIds, setPurchasedIds] = useState([])

  // --- SHOP ITEMLARNI O‘QISH ---
  const fetchItems = async () => {
    try {
      const snapshot = await getDocs(collection(db, "shop"))
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setItems(data)
    } catch (err) {
      console.error("Shop fetch error:", err)
    }
  }

  // --- FOYDALANUVCHI TANGASINI O‘QISH ---
  const fetchUserGold = async () => {
    if (!user) return
    try {
      const userRef = doc(db, "users", user.uid)
      const userSnap = await getDoc(userRef)
      setGold(userSnap.data()?.gold || 0)
    } catch (err) {
      console.error("User gold fetch error:", err)
    }
  }

  // --- FOYDALANUVCHI SOTIB OLGAN ITEMLARNI O‘QISH ---
  const fetchPurchasedItems = async () => {
    if (!user) return
    try {
      const q = query(collection(db, "purchases"), where("userId", "==", user.uid))
      const snapshot = await getDocs(q)
      const boughtIds = snapshot.docs.map(doc => doc.data().itemId)
      setPurchasedIds(boughtIds)
    } catch (err) {
      console.error("Purchased items fetch error:", err)
    }
  }

  // --- MA'LUMOTLARNI YUKLASH ---
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await fetchItems()
      await fetchUserGold()
      await fetchPurchasedItems()
      setLoading(false)
    }
    loadData()
  }, [user])

  // --- SOTIB OLISH ---
  const handleBuy = async (item) => {
    if (!user) return setModalMessage("Foydalanuvchi topilmadi!")

    try {
      const userRef = doc(db, "users", user.uid)
      const userSnap = await getDoc(userRef)
      const currentGold = userSnap.data()?.gold || 0

      // ✅ Agar allaqachon sotib olingan bo‘lsa
      if (purchasedIds.includes(item.id)) {
        setModalMessage(`Siz "${item.name}"ni allaqachon sotib olgansiz 😅`)
        return
      }

      if (currentGold < item.price) {
        setModalMessage("Tangalar yetarli emas 😔")
        return
      }

      // 🔸 Tangani kamaytirish
      await updateDoc(userRef, { gold: currentGold - item.price })

      // 🔸 Sotib olish tarixini saqlash
      await addDoc(collection(db, "purchases"), {
        userId: user.uid,
        userName: user.displayName || user.email,
        itemId: item.id,
        itemName: item.name,
        price: item.price,
        imageUrl: item.imageUrl || "",
        timestamp: new Date(),
      })

      setModalMessage(`"${item.name}" muvaffaqiyatli sotib olindi ✅`)

      // 🔸 Local holatda yangilash
      setPurchasedIds(prev => [...prev, item.id])

      // 🔸 To‘liq sahifa yangilanishi (1.5 soniyada)
      setTimeout(() => {
        window.location.reload()
      }, 1500)

    } catch (err) {
      console.error("Purchase error:", err)
      setModalMessage("Xatolik yuz berdi 😢")
    }
  }

  if (loading) return <div className="text-center py-8 text-gray-500">Yuklanmoqda...</div>
  if (items.length === 0) return <div className="text-center py-8 text-gray-600">Do‘kon hozircha bo‘sh 🏪</div>

  return (
    <div className="p-6">
      <h2 className="text-3xl font-bold text-green-600 mb-6">🛒 Do‘kon</h2>
      <div className="text-right mb-4 font-semibold text-yellow-500 text-lg">
        Sizda: ⭐️ {gold} tanga
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map(item => {
          const alreadyBought = purchasedIds.includes(item.id)
          return (
            <div key={item.id} className="border p-4 rounded-xl shadow-lg flex flex-col justify-between">
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-44 object-cover rounded-lg mb-3"
                />
              )}
              <div>
                <h3 className="text-xl font-semibold">{item.name}</h3>
                <p className="text-gray-600 text-sm mt-1 mb-2">{item.description}</p>
              </div>
              <div className="flex justify-between items-center mt-3">
                <span className="font-bold text-yellow-500">⭐️ {item.price}</span>
                <button
                  onClick={() => handleBuy(item)}
                  disabled={alreadyBought}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    alreadyBought
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-green-600 hover:bg-green-700 text-white"
                  }`}
                >
                  {alreadyBought ? "Sotib olingan" : "Sotib olish"}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* ✅ Modal */}
      <SuccessModal
        message={modalMessage}
        onClose={() => setModalMessage("")}
      />
    </div>
  )
}