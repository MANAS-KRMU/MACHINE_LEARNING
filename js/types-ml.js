/**
 * Interactive "Identify the ML Paradigm" Quick Check
 */
(function () {
  const QUESTIONS = [
    {
      prompt: "Predicting a house's sale price based on square footage, bedrooms, and neighborhood using past sales.",
      answer: "Supervised (Regression)",
      options: ["Supervised (Regression)", "Supervised (Classification)", "Unsupervised (Clustering)", "Reinforcement Learning"],
      explanation: "Past sales provide labeled numeric prices (continuous target), making this Supervised Regression (e.g., Linear Regression)."
    },
    {
      prompt: "Grouping 50,000 e-commerce shoppers into distinct behavioral segments without any pre-existing labels.",
      answer: "Unsupervised (Clustering)",
      options: ["Supervised (Regression)", "Supervised (Classification)", "Unsupervised (Clustering)", "Reinforcement Learning"],
      explanation: "There are no target labels—the algorithm discovers natural groupings in the data (e.g., K-Means Clustering)."
    },
    {
      prompt: "Flagging incoming emails as 'Spam' or 'Not Spam' after training on thousands of labeled examples.",
      answer: "Supervised (Classification)",
      options: ["Supervised (Regression)", "Supervised (Classification)", "Unsupervised (Clustering)", "Reinforcement Learning"],
      explanation: "The model learns from labeled discrete categories (e.g., Logistic Regression or K-NN)."
    },
    {
      prompt: "Teaching a robotic arm to stack blocks by giving +10 points for success and -1 for dropping a block.",
      answer: "Reinforcement Learning",
      options: ["Supervised (Regression)", "Supervised (Classification)", "Unsupervised (Clustering)", "Reinforcement Learning"],
      explanation: "An agent learns a policy through trial-and-error interactions and scalar rewards."
    },
    {
      prompt: "Estimating the probability (0% to 100%) that a customer will churn next month given their usage history.",
      answer: "Supervised (Classification)",
      options: ["Supervised (Regression)", "Supervised (Classification)", "Unsupervised (Clustering)", "Reinforcement Learning"],
      explanation: "Binary churn prediction outputs class probabilities using labeled historical churn data (e.g., Logistic Regression)."
    }
  ];

  let currentIndex = 0;
  let score = 0;
  let answered = 0;

  const qEl = document.getElementById("quiz-question");
  const optsEl = document.getElementById("quiz-options");
  const feedbackEl = document.getElementById("quiz-feedback");
  const scoreEl = document.getElementById("quiz-score");

  function renderQuestion() {
    const q = QUESTIONS[currentIndex];
    qEl.textContent = `Q${currentIndex + 1}. ${q.prompt}`;
    optsEl.innerHTML = "";
    feedbackEl.hidden = true;
    feedbackEl.innerHTML = "";

    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className = "quiz-opt";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleAnswer(btn, opt, q));
      optsEl.appendChild(btn);
    });
  }

  function handleAnswer(clickedBtn, selected, q) {
    const buttons = optsEl.querySelectorAll(".quiz-opt");
    buttons.forEach((b) => {
      b.disabled = true;
      if (b.textContent === q.answer) {
        b.classList.add("correct");
      }
    });

    answered++;
    const isCorrect = selected === q.answer;
    if (isCorrect) {
      score++;
    } else {
      clickedBtn.classList.add("wrong");
    }

    scoreEl.textContent = `Score: ${score} / ${answered}`;
    feedbackEl.hidden = false;

    const msg = document.createElement("span");
    msg.innerHTML = `<strong>${isCorrect ? "Correct!" : "Not quite."}</strong> ${q.explanation}`;

    const nextBtn = document.createElement("button");
    nextBtn.className = "btn btn-sm btn-primary";
    nextBtn.textContent = currentIndex < QUESTIONS.length - 1 ? "Next Question →" : "Restart Quiz";
    nextBtn.addEventListener("click", () => {
      if (currentIndex < QUESTIONS.length - 1) {
        currentIndex++;
      } else {
        currentIndex = 0;
        score = 0;
        answered = 0;
        scoreEl.textContent = "Score: 0 / 0";
      }
      renderQuestion();
    });

    feedbackEl.appendChild(msg);
    feedbackEl.appendChild(nextBtn);
  }

  if (qEl && optsEl) {
    renderQuestion();
  }
})();
