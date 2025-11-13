import { db } from "../lib/firebase.js"; // firebase.js yo'lini to'g'ri ko'rsating
import { collection, addDoc } from "firebase/firestore";

function generateLevel5Questions() {
  const questions = [];

  for (let i = 0; i < 500; i++) {
    let question, correctAnswer;

    const type = Math.floor(Math.random() * 3); // 0: daraja, 1: ildiz, 2: aralash

    switch (type) {
      case 0: // daraja
        const base = Math.floor(Math.random() * 90) + 10; // 10–99
        const exp = 2; // kvadrat
        question = `${base}^${exp}`;
        correctAnswer = Math.pow(base, exp);
        break;
      case 1: // ildiz
        const root = Math.floor(Math.random() * 90) + 10; // 10–99
        question = `√${root * root}`;
        correctAnswer = root;
        break;
      case 2: // aralash
        const a = Math.floor(Math.random() * 90) + 10;
        const b = Math.floor(Math.random() * 90) + 10;
        const op = Math.random() > 0.5 ? "*" : "/";
        if (op === "*") {
          question = `${a} × ${b}`;
          correctAnswer = a * b;
        } else {
          // bo'lishda qoldiq yo'q qilish
          correctAnswer = a;
          question = `${a * b} ÷ ${b}`;
        }
        break;
    }

    // Variantlarni yaratish
    const options = [correctAnswer];
    while (options.length < 4) {
      let variation = Math.floor(Math.random() * 20) - 10;
      let wrong = correctAnswer + variation;
      if (wrong !== correctAnswer && !options.includes(wrong)) options.push(wrong);
    }

    // variantlarni aralashtirish
    options.sort(() => Math.random() - 0.5);

    questions.push({
      question,
      correctAnswer,
      options,
      level: 5,
    });
  }

  return questions;
}

async function seedLevel5() {
  const questions = generateLevel5Questions();
  const colRef = collection(db, "questions");

  for (let i = 0; i < questions.length; i++) {
    await addDoc(colRef, questions[i]);
    if ((i + 1) % 50 === 0) console.log(`${i + 1} questions added`);
  }

  console.log("Level 5 seeding completed!");
}

seedLevel5().catch((err) => console.error("Seeding error:", err));