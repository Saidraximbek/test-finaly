import { log } from "console";
import { db } from "../lib/firebase.js";
import { collection, addDoc } from "firebase/firestore";

const generateLevel1Questions = async () => {
  const ops = ["+", "-"];
  const questionsRef = collection(db, "questions");

  for (let i = 1; i <= 500; i++) {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const op = ops[Math.floor(Math.random() * ops.length)];

    let correctAnswer;
    if (op === "+") correctAnswer = num1 + num2;
    if (op === "-") correctAnswer = num1 - num2;

    // Javob variantlarini yaratish
    const options = [correctAnswer];
    while (options.length < 4) {
      const variation = Math.floor(Math.random() * 5) + 1;
      const wrong = Math.random() > 0.5 ? correctAnswer + variation : correctAnswer - variation;
      if (!options.includes(wrong)) options.push(wrong);
    }

    options.sort(() => Math.random() - 0.5);

    const questionObj = {
      level: 1,
      type: "basic",
      question: `${num1} ${op} ${num2}`,
      options,
      correctAnswer,
    };

    await addDoc(questionsRef, questionObj);
    console.log(`Question ${i} added`);
  }

  console.log("All 500 questions added!");
};


generateLevel1Questions();