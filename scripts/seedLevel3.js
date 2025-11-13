import { db } from "../lib/firebase.js"; // mavjud fayl
import { collection, addDoc } from "firebase/firestore";

function getRandomFraction(maxDen = 10) {
  const denominator = Math.floor(Math.random() * (maxDen - 1)) + 2;
  const numerator = Math.floor(Math.random() * (denominator * 2)) + 1;
  return { numerator, denominator };
}

function fractionToNumber(fraction) {
  return fraction.numerator / fraction.denominator;
}

function fractionToString(fraction) {
  return `${fraction.numerator}/${fraction.denominator}`;
}

function generateOptions(correct, count = 4) {
  const options = [correct];
  while (options.length < count) {
    const variation = (Math.random() * 1.5 - 0.75).toFixed(2);
    const wrong = Number((correct + Number(variation)).toFixed(2));
    if (!options.includes(wrong)) options.push(wrong);
  }
  return options.sort(() => Math.random() - 0.5);
}

async function seedLevel3(totalQuestions = 500) {
  for (let i = 0; i < totalQuestions; i++) {
    const frac1 = getRandomFraction();
    const frac2 = getRandomFraction();

    const operations = ["+", "-", "*"];
    const op = operations[Math.floor(Math.random() * operations.length)];

    const num1 = fractionToNumber(frac1);
    const num2 = fractionToNumber(frac2);

    let answer;
    switch (op) {
      case "+":
        answer = num1 + num2;
        break;
      case "-":
        answer = num1 - num2;
        break;
      case "*":
        answer = num1 * num2;
        break;
    }

    answer = Number(answer.toFixed(2));
    const options = generateOptions(answer);
    const questionStr = `${fractionToString(frac1)} ${op} ${fractionToString(frac2)}`;

    try {
      await addDoc(collection(db, "questions"), {
        question: questionStr,
        correctAnswer: answer,
        options,
        level: 3
      });
      if ((i + 1) % 50 === 0) console.log(`${i + 1} questions added`);
    } catch (err) {
      console.error("Error adding question:", err);
    }
  }
  console.log("Level 3 seeding completed!");
}

seedLevel3();