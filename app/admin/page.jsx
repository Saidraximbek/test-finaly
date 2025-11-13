"use client"

import { useAuth } from "../../contexts/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { db } from "../../lib/firebase"
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  addDoc,
  updateDoc
} from "firebase/firestore"

export default function AdminPanel() {
  const { user, userRole, logout } = useAuth()
  const router = useRouter()

  const [sections, setSections] = useState({
    shop: true,
    users: false,
    purchases: false,
    questions: false,
  })

  // --- STATES ---
  const [shopItems, setShopItems] = useState([])
  const [showShopForm, setShowShopForm] = useState(false)
  const [shopFormData, setShopFormData] = useState({ name: "", description: "", price: 0, imageUrl: "" })

  const [questions, setQuestions] = useState([])
  const [loadingQuestions, setLoadingQuestions] = useState(true)
  const [showQuestionForm, setShowQuestionForm] = useState(false)
  const [questionFormData, setQuestionFormData] = useState({
    question: "",
    correctAnswer: "",
    options: ["", "", "", ""],
    level: 1,
    special: false
  })
  const [questionSearch, setQuestionSearch] = useState("")
  const [questionSort, setQuestionSort] = useState("level")

  const [users, setUsers] = useState([])
  const [purchases, setPurchases] = useState([])
  const [loadingPurchases, setLoadingPurchases] = useState(true)

  // --- CHECK AUTH ---
  useEffect(() => {
    if (!user) router.push("/login")
    else if (userRole !== "admin") router.push("/dashboard")
  }, [user, userRole, router])

  // --- TOGGLE SECTIONS ---
  const toggleSection = (key) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }))
  }

  // --- FETCH SHOP ITEMS ---
  const fetchShopItems = async () => {
    const snapshot = await getDocs(collection(db, "shop"))
    setShopItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
  }

  // --- ADD SHOP ITEM ---
  const handleAddShopItem = async (e) => {
    e.preventDefault()
    const docRef = await addDoc(collection(db, "shop"), shopFormData)
    setShopItems([...shopItems, { id: docRef.id, ...shopFormData }])
    setShopFormData({ name: "", description: "", price: 0, imageUrl: "" })
    setShowShopForm(false)
  }

  const handleDeleteShopItem = async (item) => {
    await deleteDoc(doc(db, "shop", item.id))
    setShopItems(shopItems.filter(i => i.id !== item.id))
  }

  // --- FETCH USERS ---
  const fetchUsers = async () => {
    const snapshot = await getDocs(collection(db, "users"))
    setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
  }

  // --- FETCH PURCHASES ---
  const fetchPurchases = async () => {
    setLoadingPurchases(true)
    const snapshot = await getDocs(collection(db, "purchases"))
    setPurchases(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
    setLoadingPurchases(false)
  }

  const handleGift = async (purchase) => {
    const ref = doc(db, "purchases", purchase.id)
    await updateDoc(ref, { gifted: true })
    setPurchases(purchases.map(p => p.id === purchase.id ? { ...p, gifted: true } : p))
  }

  // --- FETCH QUESTIONS ---
  const fetchQuestions = async () => {
    setLoadingQuestions(true)
    const qSnapshot = await getDocs(collection(db, "questions"))
    const qList = qSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), special: false }))
    const spSnapshot = await getDocs(collection(db, "specialQuestions"))
    const spList = spSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), special: true }))
    let all = [...qList, ...spList]
    if (questionSearch) all = all.filter(q => q.question.toLowerCase().includes(questionSearch.toLowerCase()))
    if (questionSort === "level") all.sort((a, b) => a.level - b.level)
    else all.sort((a, b) => a.question.localeCompare(b.question))
    setQuestions(all)
    setLoadingQuestions(false)
  }

  const handleAddQuestion = async (e) => {
    e.preventDefault()
    const col = questionFormData.special ? "specialQuestions" : "questions"
    const docRef = await addDoc(collection(db, col), questionFormData)
    setQuestions([...questions, { id: docRef.id, ...questionFormData }])
    setShowQuestionForm(false)
    setQuestionFormData({ question: "", correctAnswer: "", options: ["", "", "", ""], level: 1, special: false })
  }

  const handleDeleteQuestion = async (q) => {
    const col = q.special ? "specialQuestions" : "questions"
    await deleteDoc(doc(db, col, q.id))
    setQuestions(questions.filter(x => x.id !== q.id))
  }

  useEffect(() => {
    if (userRole === "admin") {
      fetchShopItems()
      fetchUsers()
      fetchPurchases()
      fetchQuestions()
    }
  }, [userRole])

  if (userRole !== "admin") return null

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-600">Admin Panel</h1>
          <div className="flex items-center gap-3 text-sm">
            <span>{user?.displayName || user?.email}</span>
            <button
              onClick={() => logout().then(() => router.push("/login"))}
              className="px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* --- SECTION TEMPLATE --- */}
        {[
          {
            key: "shop",
            title: "🛍️ Shop Items",
            content: (
              <>
                {showShopForm && (
                  <form onSubmit={handleAddShopItem} className="bg-white rounded-xl p-4 shadow-md space-y-3">
                    <input placeholder="Name" className="input-field w-full" value={shopFormData.name} onChange={e => setShopFormData({ ...shopFormData, name: e.target.value })} required />
                    <textarea placeholder="Description" className="input-field w-full" value={shopFormData.description} onChange={e => setShopFormData({ ...shopFormData, description: e.target.value })} required />
                    <input type="number" placeholder="Price" className="input-field w-full" value={shopFormData.price} onChange={e => setShopFormData({ ...shopFormData, price: +e.target.value })} required />
                    <input placeholder="Image URL" className="input-field w-full" value={shopFormData.imageUrl} onChange={e => setShopFormData({ ...shopFormData, imageUrl: e.target.value })} required />
                    <button className="btn-primary w-full bg-blue-600 text-white rounded-lg py-2">Add Item</button>
                  </form>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {shopItems.map(i => (
                    <div key={i.id} className="bg-white p-4 rounded-xl shadow flex flex-col justify-between">
                      {i.imageUrl && <img src={i.imageUrl} alt={i.name} className="rounded-md mb-2 h-36 object-cover" />}
                      <h3 className="font-semibold">{i.name}</h3>
                      <p className="text-sm text-gray-600">{i.description}</p>
                      <p className="text-yellow-500 font-bold mt-1">⭐️ {i.price}</p>
                      <button onClick={() => handleDeleteShopItem(i)} className="text-red-600 hover:underline mt-2">Delete</button>
                    </div>
                  ))}
                </div>
              </>
            )
          },
          {
            key: "users",
            title: "👤 Users & Gold",
            content: (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {users.map(u => (
                  <div key={u.id} className="bg-white rounded-xl shadow p-4 flex justify-between items-center">
                    <span>{u.name || u.email}</span>
                    <span className="text-yellow-500 font-bold">💰 {u.gold || 0}</span>
                  </div>
                ))}
              </div>
            )
          },
          {
            key: "purchases",
            title: "🎁 Purchases",
            content: loadingPurchases ? (
              <p>Loading purchases...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {purchases.map(p => (
                  <div key={p.id} className="bg-white rounded-xl shadow p-4 flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{p.userName}</p>
                      <p className="text-sm text-gray-500">{p.itemName} ⭐️ {p.price}</p>
                      <p className="text-xs text-gray-400">{new Date(p.timestamp?.seconds * 1000).toLocaleString()}</p>
                    </div>
                    <button
                      onClick={() => handleGift(p)}
                      disabled={p.gifted}
                      className={`px-4 py-2 rounded-lg text-white ${p.gifted ? "bg-gray-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"}`}
                    >
                      {p.gifted ? "Berildi" : "Berish"}
                    </button>
                  </div>
                ))}
              </div>
            )
          },
          {
            key: "questions",
            title: "❓ Manage Questions",
            content: (
              <>
                {showQuestionForm && (
                  <form onSubmit={handleAddQuestion} className="bg-white rounded-xl shadow p-4 mb-4 space-y-2">
                    <input placeholder="Question" className="input-field w-full" value={questionFormData.question} onChange={e => setQuestionFormData({ ...questionFormData, question: e.target.value })} required />
                    <input placeholder="Correct Answer" className="input-field w-full" value={questionFormData.correctAnswer} onChange={e => setQuestionFormData({ ...questionFormData, correctAnswer: e.target.value })} required />
                    <div className="grid grid-cols-2 gap-2">
                      {questionFormData.options.map((opt, i) => (
                        <input key={i} placeholder={`Option ${i + 1}`} className="input-field" value={opt} onChange={e => {
                          const newOpts = [...questionFormData.options]; newOpts[i] = e.target.value
                          setQuestionFormData({ ...questionFormData, options: newOpts })
                        }} required />
                      ))}
                    </div>
                    <select className="input-field w-full" value={questionFormData.level} onChange={e => setQuestionFormData({ ...questionFormData, level: +e.target.value })}>
                      {[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>Level {l}</option>)}
                    </select>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={questionFormData.special} onChange={e => setQuestionFormData({ ...questionFormData, special: e.target.checked })} />
                      Maxsus savol
                    </label>
                    <button className="bg-blue-600 text-white rounded-lg w-full py-2">Add Question</button>
                  </form>
                )}
                {loadingQuestions ? <p>Loading...</p> : (
                  <div className="grid gap-3">
                    {questions.map(q => (
                      <div key={q.id} className="bg-white rounded-xl shadow p-3 flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{q.question}</p>
                          <p className="text-sm text-gray-500">{q.special ? "Maxsus" : `Level ${q.level}`} | Javob: {q.correctAnswer}</p>
                        </div>
                        <button onClick={() => handleDeleteQuestion(q)} className="text-red-600 hover:underline">Delete</button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )
          },
        ].map(sec => (
          <section key={sec.key} className="bg-white rounded-xl shadow p-4">
            <button
              onClick={() => toggleSection(sec.key)}
              className="flex justify-between items-center w-full text-lg font-semibold text-blue-600"
            >
              {sec.title}
              <span>{sections[sec.key] ? "▲" : "▼"}</span>
            </button>
            {sections[sec.key] && <div className="mt-4">{sec.content}</div>}
          </section>
        ))}
      </main>
    </div>
  )
}