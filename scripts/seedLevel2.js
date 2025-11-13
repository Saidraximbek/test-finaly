// scripts/seedLevel2.js
import { db } from "../lib/firebase.js"
import { collection, addDoc } from "firebase/firestore"

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function generateOptions(answer) {
  const options = [answer]
  while (options.length < 4) {
    const variation = getRandomInt(1, 10)
    const wrong = Math.random() > 0.5 ? answer + variation : answer - variation
    if (!options.includes(wrong)) options.push(wrong)
  }
  return options.sort(() => Math.random() - 0.5)
}

async function seedLevel2() {
  const collectionRef = collection(db, "questions")

  for (let i = 0; i < 500; i++) {
    // Tasodifiy amal tanlaymiz: ko'paytirish yoki bo'lish
    const op = Math.random() > 0.5 ? "*" : "/"
    let num1, num2, answer

    if (op === "*") {
      num1 = getRandomInt(1, 20)
      num2 = getRandomInt(1, 20)
      answer = num1 * num2
    } else {
      // Bo'lish qoldiqsiz bo'lishi uchun
      num2 = getRandomInt(1, 20)
      answer = getRandomInt(1, 20)
      num1 = answer * num2
    }

    const questionText = `${num1} ${op} ${num2}`
    const options = generateOptions(answer)

    try {
      await addDoc(collectionRef, {
        level: 2,
        question: questionText,
        correctAnswer: answer,
        options,
      })
      if ((i + 1) % 50 === 0) console.log(`${i + 1} questions added`)
    } catch (err) {
      console.error("Error adding question:", err)
    }
  }

  console.log("Level 2 seeding completed!")
}

seedLevel2()