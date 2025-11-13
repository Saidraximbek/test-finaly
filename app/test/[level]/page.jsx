"use client" // 👈 bu qatorni qo'shish shart

import { useParams } from "next/navigation"
import { useState, useEffect } from "react"
import { useAuth } from "../../../contexts/AuthContext"
import { useRouter } from "next/navigation"
import { db } from "../../../lib/firebase"
import { collection, query, where, getDocs } from "firebase/firestore"
import TestInterface from "../../../components/TestInterface"

export default function TestPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const level = Number(params.level)  // 0 = Maxsus, 1-5 = Oddiy

  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalMessage, setModalMessage] = useState(null)

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        let qList = []
        if (level === 0) {
          // Maxsus savollar
          const snapshot = await getDocs(collection(db, "specialQuestions"))
          qList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        } else {
          // Oddiy daraja
          const q = query(collection(db, "questions"), where("level", "==", level))
          const snapshot = await getDocs(q)
          qList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
          // Tasodifiy 15 ta savol olish
          qList = shuffleArray(qList).slice(0, 15)
        }
        setQuestions(qList)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (!user) router.push("/login")
    else fetchQuestions()
  }, [level, user, router])

  const shuffleArray = (arr) => {
    const newArr = [...arr]
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[newArr[i], newArr[j]] = [newArr[j], newArr[i]]
    }
    return newArr
  }

  const handleComplete = ({ exited } = {}) => {
    if (exited) {
      setModalMessage("Siz testdan chiqdingiz. 2 tanga yechildi.")
    } else {
      setModalMessage("Test yakunlandi!")
    }
  }

  const closeModal = () => {
    setModalMessage(null)
    router.push("/dashboard") // Testdan keyin Bosh sahifaga yo'naltirish
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen text-xl">Loading test...</div>
  if (questions.length === 0) return <div className="flex items-center justify-center min-h-screen text-xl">Savollar topilmadi</div>

  return (
    <>
      <TestInterface questions={questions} level={level} user={user} onComplete={handleComplete} />

      {/* Alert Modal */}
      {modalMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-80 text-center">
            <p className="text-lg">{modalMessage}</p>
            <button
              onClick={closeModal}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Bosh sahifa
            </button>
          </div>
        </div>
      )}
    </>
  )
}