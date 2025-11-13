import { db } from "../lib/firebase.js"; // firebase.js faylingizga to‘g‘ri path
import { collection, addDoc } from "firebase/firestore";

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateQuestion(i) {
  const operations = ["sqrt", "pow"]; // ildiz va daraja
  const op = operations[Math.floor(Math.random() * operations.length)];
  let question, answer;

  if (op === "sqrt") {
    const num = Math.pow(getRandomInt(2, 20), 2); // kvadrat ildiz
    question = `√${num}`;
    answer = Math.sqrt(num);
  } else if (op === "pow") {
    const base = getRandomInt(2, 10);
    const exp = getRandomInt(2, 3); // 2 yoki 3 darajalar
    question = `${base}^${exp}`;
    answer = Math.pow(base, exp);
  }

  // 4 ta variant yaratish
  const options = [answer];
  while (options.length < 4) {
    let variation = getRandomInt(-3, 3);
    if (variation === 0) variation = 1;
    const wrong = answer + variation;
    if (!options.includes(wrong)) options.push(wrong);
  }

  // Variantlarni aralashtirish
  options.sort(() => Math.random() - 0.5);

  return {
    question,
    correctAnswer: answer,
    options,
    level: 4,
    id: `q${i + 1}`,
  };
}

async function seedLevel4() {
  const totalQuestions = 500;
  for (let i = 0; i < totalQuestions; i++) {
    const q = generateQuestion(i);
    try {
      await addDoc(collection(db, "questions"), q);
      if ((i + 1) % 50 === 0) console.log(`${i + 1} questions added`);
    } catch (err) {
      console.error("Error adding question:", err);
    }
  }
  console.log("Level 4 seeding completed!");
}

seedLevel4();