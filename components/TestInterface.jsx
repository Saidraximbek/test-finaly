"use client"
import { useState, useEffect } from "react"
import { db } from "../lib/firebase"
import { addDoc, collection, doc, getDoc, updateDoc } from "firebase/firestore"
import { BlockMath } from "react-katex"
import "katex/dist/katex.min.css"

export default function TestInterface({ questions, level, user, onComplete }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeLeft, setTimeLeft] = useState(2400) // 40 daqiqa
  const [submitted, setSubmitted] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [modalMessage, setModalMessage] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const showAlertModal = (message) => {
    setModalMessage({ type: "alert", message })
  }

  const closeAlertModal = () => {
    setModalMessage(null)
  }

  const handleSubmit = async (noGold=false) => {
    // Javoblar to'liq bo'lmasa test yakunlanmasin
    if (!noGold && Object.keys(answers).length < questions.length) {
      showAlertModal("Iltimos, barcha savollarga javob bering!")
      return
    }

    if (submitted) return
    setSubmitted(true)

    const correctCount = questions.filter(q => answers[q.id] === q.correctAnswer).length
    const totalCount = questions.length
    const scorePercentage = Math.round((correctCount / totalCount) * 100)

    let goldEarned = 0

    if (!noGold) {
      const goldPerCorrect = { 1:0.1,2:0.2,3:0.3,4:0.4,5:0.5,0:0.5 }
      goldEarned = correctCount * (goldPerCorrect[level] || 0)
      goldEarned = Number(goldEarned.toFixed(2)) // 2 onlik raqam bilan yaxlitlash

      try {
        const userRef = doc(db, "users", user.uid)
        const userSnap = await getDoc(userRef)
        if (userSnap.exists()) {
          const currentGold = userSnap.data().gold || 0
          const newGold = Number((currentGold + goldEarned).toFixed(2))
          await updateDoc(userRef, { gold: newGold })
        }
      } catch(err){console.error(err)}
    } else {
      try {
        const userRef = doc(db, "users", user.uid)
        const userSnap = await getDoc(userRef)
        if (userSnap.exists()) {
          const currentGold = userSnap.data().gold || 0
          const newGold = currentGold >= 2 ? currentGold - 2 : 0
          await updateDoc(userRef, { gold: newGold })
        }
      } catch(err){console.error(err)}
      goldEarned = -2
    }

    // Natijalarni saqlash
    try {
      await addDoc(collection(db, "testResults"), {
        userId: user.uid,
        displayName: user.displayName || user.email,
        level,
        score: correctCount,
        totalQuestions: totalCount,
        scorePercentage,
        timestamp: new Date(),
        answers
      })
    } catch(err){console.error(err)}

    // Modalda ko'rsatish uchun statega saqlash
    setResult({ scorePercentage, correctCount, totalCount, goldEarned, exited: noGold })
    setShowModal(true)
  }

  const handleExit = () => {
    setModalMessage({
      type: "confirm",
      message: "Testdan chiqish bilan siz bu testdagi yechilgan savollar uchun tanga olmayapsiz va 2 tanga yo‘qotasiz. Tasdiqlaysizmi?",
      onConfirm: () => {
        closeAlertModal()
        handleSubmit(true)
      },
      onCancel: closeAlertModal
    })
  }

  const formatTime = sec => `${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`
  const current = questions[currentIndex]

  return (
    <div className="min-h-screen p-4 bg-white max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-blue-600">Daraja {level===0?"Maxsus":level} Testi</h1>
        <div className={`text-2xl font-bold ${timeLeft<60?"text-red-500":"text-indigo-600"}`}>
          {formatTime(timeLeft)}
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Savol {currentIndex+1} / {questions.length}</span>
          <span>{Math.round(((currentIndex+1)/questions.length)*100)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-blue-500 h-2 rounded-full transition-all" style={{width:`${((currentIndex+1)/questions.length)*100}%`}} />
        </div>
      </div>

      <div className="card mb-6">
        <div className="text-2xl font-bold mb-6"><BlockMath math={current.question} /></div>
        <div className="space-y-3">
          {current.options.map((option, idx)=>(
            <label key={idx} className={`block p-3 border rounded-lg cursor-pointer ${answers[current.id]===option?"bg-blue-100 border-blue-500":"bg-white border-gray-300"}`}>
              <input
                type="radio"
                name={`q-${current.id}`}
                value={option}
                checked={answers[current.id]===option}
                onChange={()=>setAnswers({...answers, [current.id]:option})}
                className="mr-3"
              />
              {typeof option==="number"?option.toFixed(2):option}
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-between">
        <button disabled={currentIndex===0} onClick={()=>setCurrentIndex(currentIndex-1)} className="px-6 py-3 bg-gray-200 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed">Oldingi</button>
        <div className="flex gap-4">
          {currentIndex<questions.length-1 ? (
            <button onClick={()=>setCurrentIndex(currentIndex+1)} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Keyingi</button>
          ) : (
            <button onClick={()=>handleSubmit(false)} className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700">Yakunlash</button>
          )}
          <button onClick={handleExit} className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700">Testdan Chiqish</button>
        </div>
      </div>

      {/* Natija Modal */}
      {showModal && result && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl max-w-md w-full space-y-4 text-center">
            <h2 className="text-2xl font-bold text-blue-600">{result.exited ? "Testdan chiqdingiz" : "Test yakunlandi"}</h2>
            {!result.exited && (
              <>
                <p>To‘g‘ri javoblar: {result.correctCount} / {result.totalCount}</p>
                <p>Foiz: {result.scorePercentage}%</p>
                <p>Tanga olindi: {result.goldEarned.toFixed(2)}</p>
              </>
            )}
            {result.exited && <p>2 tanga yechildi</p>}
            <button onClick={()=>{
              setShowModal(false)
              onComplete(result)
            }} className="mt-3 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 w-full">Bosh sahifa</button>
          </div>
        </div>
      )}

      {/* Alert/Confirm Modal */}
      {modalMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl max-w-md w-full space-y-4 text-center">
            <p className="text-lg">{modalMessage.message}</p>
            {modalMessage.type === "confirm" ? (
              <div className="flex justify-around mt-4">
                <button onClick={modalMessage.onConfirm} className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700">Ha</button>
                <button onClick={modalMessage.onCancel} className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700">Yo‘q</button>
              </div>
            ) : (
              <button onClick={closeAlertModal} className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">OK</button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}